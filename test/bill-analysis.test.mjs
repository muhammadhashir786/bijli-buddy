import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeBillPayload, BillAnalysisError } from "../src/bill-analysis.mjs";
import handler from "../api/analyze-bill.js";

function mockResponse() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test("requires a Gemini API key", async () => {
  await assert.rejects(
    analyzeBillPayload({}, ""),
    (error) => error instanceof BillAnalysisError && error.status === 503
  );
});

test("rejects unsupported image types before contacting Gemini", async () => {
  await assert.rejects(
    analyzeBillPayload({ mimeType: "image/gif", imageBase64: "aGVsbG8=" }, "test-key"),
    (error) => error instanceof BillAnalysisError && error.status === 400
  );
});

test("rejects malformed and empty image data", async () => {
  await assert.rejects(
    analyzeBillPayload({ mimeType: "image/png", imageBase64: "not-base64!" }, "test-key"),
    (error) => error instanceof BillAnalysisError && error.status === 400
  );

  await assert.rejects(
    analyzeBillPayload({ mimeType: "image/png", imageBase64: "" }, "test-key"),
    (error) => error instanceof BillAnalysisError && error.status === 400
  );
});

test("rejects bill images larger than the serverless request limit", async () => {
  const imageBase64 = Buffer.alloc(3 * 1024 * 1024 + 1).toString("base64");
  await assert.rejects(
    analyzeBillPayload({ mimeType: "image/png", imageBase64 }, "test-key"),
    (error) => error instanceof BillAnalysisError && error.status === 413
  );
});

test("normalizes the bill summary returned by Gemini", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers["x-goog-api-key"], "test-key");
    const requestBody = JSON.parse(options.body);
    assert.equal(requestBody.contents[0].parts[0].text.includes("Roman Urdu"), true);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                total_bill: 1250,
                units: 42,
                billing_month: "November",
                due_date: "12 Dec",
                provider: "Example utility",
                breakdown: ["Energy charges"],
                explanation: ["Yeh aap ka bill hai."]
              })
            }]
          }
        }]
      })
    };
  };

  try {
    const result = await analyzeBillPayload({
      mimeType: "image/png",
      imageBase64: Buffer.from("bill").toString("base64"),
      language: "Roman Urdu"
    }, "test-key");
    assert.equal(result.total_bill, 1250);
    assert.equal(result.units, 42);
    assert.deepEqual(result.breakdown, ["Energy charges"]);
    assert.deepEqual(result.explanation, ["Yeh aap ka bill hai."]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Vercel function rejects methods other than POST", async () => {
  const response = mockResponse();
  await handler({ method: "GET" }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, "POST");
});

test("Vercel function reports a missing Gemini key", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const response = mockResponse();
    await handler({ method: "POST", body: {} }, response);
    assert.equal(response.statusCode, 503);
    assert.match(response.body.error, /GEMINI_API_KEY/);
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});

test("rejects non-object JSON returned by Gemini", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: "null" }] } }]
    })
  });

  try {
    await assert.rejects(
      analyzeBillPayload({
        mimeType: "image/png",
        imageBase64: Buffer.from("bill").toString("base64")
      }, "test-key"),
      (error) => error instanceof BillAnalysisError && error.status === 502
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("filters blank breakdown/explanation items and rejects negative numbers", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              total_bill: -50,
              units: 120,
              breakdown: ["Energy charges", "   ", null, "GST"],
              explanation: ["", "Line one", "  "]
            })
          }]
        }
      }]
    })
  });

  try {
    const result = await analyzeBillPayload({
      mimeType: "image/png",
      imageBase64: Buffer.from("bill").toString("base64")
    }, "test-key");
    assert.equal(result.total_bill, "");
    assert.equal(result.units, 120);
    assert.deepEqual(result.breakdown, ["Energy charges", "GST"]);
    assert.deepEqual(result.explanation, ["Line one"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
