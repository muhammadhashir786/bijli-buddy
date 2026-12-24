import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = resolve(ROOT, "public");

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
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_BODY_BYTES = MAX_IMAGE_BYTES + 32 * 1024;
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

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
        reject(Object.assign(new Error("Image is too large. Maximum upload size is 8 MB."), { status: 413 }));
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

function cleanText(value, maxLength = 400) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function extractModelText(payload) {
  const candidate = payload?.candidates?.[0];
  if (candidate?.finishReason === "SAFETY") {
    throw Object.assign(new Error("The AI provider could not analyze this image. Try a clear photo without unrelated content."), { status: 422 });
  }
  const text = candidate?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!text) {
    throw Object.assign(new Error("The AI provider returned no bill details. Try a clearer, well-lit photo."), { status: 502 });
  }
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}

async function analyzeBill(request, response) {
  if (!process.env.GEMINI_API_KEY) {
    jsonResponse(response, 503, {
      error: "Bill reading isn't configured yet. Add GEMINI_API_KEY to your .env file and restart the app."
    });
    return;
  }

  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    if (!response.headersSent && !response.destroyed) jsonResponse(response, error.status || 400, { error: error.message || "The request could not be read." });
    return;
  }

  const mimeType = cleanText(body?.mimeType, 32);
  const imageBase64 = body?.imageBase64;
  const requestedLanguage = cleanText(body?.language, 40);
  const language = new Set(["simple English", "Roman Urdu", "Urdu"]).has(requestedLanguage)
    ? requestedLanguage
    : "simple English";
  if (!SUPPORTED_IMAGE_TYPES.has(mimeType)) {
    jsonResponse(response, 400, { error: "Choose a JPG, PNG, or WebP image." });
    return;
  }
  if (typeof imageBase64 !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
    jsonResponse(response, 400, { error: "The uploaded image data is invalid." });
    return;
  }
  const image = Buffer.from(imageBase64, "base64");
  if (!image.length || image.length > MAX_IMAGE_BYTES) {
    jsonResponse(response, 413, { error: "Image is empty or over the 8 MB limit." });
    return;
  }
  if (image.toString("base64") !== imageBase64) {
    jsonResponse(response, 400, { error: "The uploaded image data is invalid." });
    return;
  }

  try {
    const apiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: `Read this electricity bill and explain it in ${language}. Return only valid JSON with these fields: total_bill (number or null), units (number or null), billing_month (string or null), due_date (string or null), provider (string or null), breakdown (array of short strings), explanation (array of 2-5 simple sentences). Do not guess missing values; use null. Keep personal account and address details out of the explanation.` },
              { inline_data: { mime_type: mimeType, data: image.toString("base64") } }
            ]
          }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
        }),
        signal: AbortSignal.timeout(45_000)
      }
    );
    const payload = await apiResponse.json().catch(() => null);
    if (!apiResponse.ok) {
      const providerMessage = cleanText(payload?.error?.message, 300);
      console.error(`Gemini bill analysis failed with HTTP ${apiResponse.status}.`);
      const status = apiResponse.status === 429 ? 503 : 502;
      jsonResponse(response, status, {
        error: apiResponse.status === 429
          ? "The AI service is busy or its usage limit was reached. Please try again later."
          : `The AI service could not analyze this bill${providerMessage ? `: ${providerMessage}` : "."}`
      });
      return;
    }
    const result = JSON.parse(extractModelText(payload));
    jsonResponse(response, 200, {
      total_bill: typeof result.total_bill === "number" ? result.total_bill : cleanText(result.total_bill, 80),
      units: typeof result.units === "number" ? result.units : cleanText(result.units, 80),
      billing_month: cleanText(result.billing_month, 80),
      due_date: cleanText(result.due_date, 80),
      provider: cleanText(result.provider, 100),
      breakdown: Array.isArray(result.breakdown) ? result.breakdown.slice(0, 8).map((item) => cleanText(item, 180)) : [],
      explanation: Array.isArray(result.explanation)
        ? result.explanation.slice(0, 5).map((item) => cleanText(item, 300))
        : cleanText(result.explanation, 1200)
    });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      jsonResponse(response, 504, { error: "Bill analysis took too long. Please try again with a smaller, clearer image." });
      return;
    }
    if (error.status) {
      jsonResponse(response, error.status, { error: error.message });
      return;
    }
    console.error("Gemini bill analysis failed.", error);
    jsonResponse(response, 502, { error: "The bill could not be analyzed. Please try again with a clearer image." });
  }
}

async function serveStatic(pathname, response) {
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
    response.end(content);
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
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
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
  await serveStatic(url.pathname, response);
});

server.listen(PORT, () => {
  console.log(`Bijli Buddy is running at http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY) console.warn("Bill reader is disabled until GEMINI_API_KEY is configured.");
});
