import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeBillPayload, BillAnalysisError } from "./src/bill-analysis.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = resolve(ROOT, "dist");

async function loadEnvironmentFile() {
  try {
    const contents = await readFile(resolve(ROOT, ".env"), "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.trim().match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (!match || process.env[match[1]] !== undefined) continue;
      const value = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
      process.env[match[1]] = value;
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

await loadEnvironmentFile();

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_BODY_BYTES = Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 32 * 1024;
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon"
};
function jsonResponse(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(body));
}

function readJson(request) {
  return new Promise((resolveBody, reject) => {
    let size = 0;
    let settled = false;
    const chunks = [];
    request.on("data", (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        chunks.length = 0;
        reject(Object.assign(new Error("Image is too large. Maximum upload size is 3 MB."), { status: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON."), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

async function analyzeBill(request, response) {
  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    if (!response.headersSent && !response.destroyed) jsonResponse(response, error.status || 400, { error: error.message || "The request could not be read." });
    return;
  }

  try {
    const result = await analyzeBillPayload(body);
    jsonResponse(response, 200, result);
  } catch (error) {
    if (error instanceof BillAnalysisError) {
      jsonResponse(response, error.status, { error: error.message });
      return;
    }
    console.error("Bill analysis failed.", error);
    jsonResponse(response, 502, { error: "The bill could not be analyzed. Please try again with a clearer image." });
  }
}

async function serveStatic(pathname, method, response) {
  let requested;
  try {
    requested = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    jsonResponse(response, 400, { error: "The requested path is invalid." });
    return;
  }
  const filePath = resolve(PUBLIC_DIR, requested);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + sep)) {
    jsonResponse(response, 403, { error: "Forbidden." });
    return;
  }
  try {
    const details = await stat(filePath);
    if (!details.isFile()) {
      jsonResponse(response, 404, { error: "Not found." });
      return;
    }
    const content = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": content.length,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    });
    response.end(method === "HEAD" ? undefined : content);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      jsonResponse(response, 404, { error: "Not found." });
      return;
    }
    console.error("Static file could not be served.", error);
    jsonResponse(response, 500, { error: "The requested page could not be served." });
  }
}

const server = createServer(async (request, response) => {
  let url;
  try {
    url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  } catch {
    jsonResponse(response, 400, { error: "The request URL or host header is invalid." });
    return;
  }
  if (url.pathname === "/api/analyze-bill") {
    if (request.method !== "POST") {
      response.setHeader("Allow", "POST");
      jsonResponse(response, 405, { error: "Use POST to analyze a bill." });
      return;
    }
    await analyzeBill(request, response);
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    jsonResponse(response, 405, { error: "Method not allowed." });
    return;
  }
  await serveStatic(url.pathname, request.method, response);
});

server.listen(PORT, () => {
  console.log(`Bijli Buddy is running at http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY) console.warn("Bill reader is disabled until GEMINI_API_KEY is configured.");
});
