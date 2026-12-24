const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const SUPPORTED_LANGUAGES = new Set(["simple English", "Roman Urdu", "Urdu"]);

export class BillAnalysisError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "BillAnalysisError";
    this.status = status;
  }
}

function cleanText(value, maxLength = 400) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function extractModelText(payload) {
  const candidate = payload?.candidates?.[0];
  if (candidate?.finishReason === "SAFETY") {
    throw new BillAnalysisError(422, "The AI provider could not analyze this image. Try a clear photo without unrelated content.");
  }
  const text = candidate?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!text) {
    throw new BillAnalysisError(502, "The AI provider returned no bill details. Try a clearer, well-lit photo.");
  }
  return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}

export async function analyzeBillPayload(body, apiKey = process.env.GEMINI_API_KEY) {
  if (!apiKey) {
    throw new BillAnalysisError(503, "Bill reading isn't configured yet. Add GEMINI_API_KEY to the deployment environment.");
  }

  const mimeType = cleanText(body?.mimeType, 32);
  const imageBase64 = body?.imageBase64;
  const requestedLanguage = cleanText(body?.language, 40);
  const language = SUPPORTED_LANGUAGES.has(requestedLanguage) ? requestedLanguage : "simple English";
  if (!SUPPORTED_IMAGE_TYPES.has(mimeType)) {
    throw new BillAnalysisError(400, "Choose a JPG, PNG, or WebP image.");
  }
  if (typeof imageBase64 !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
    throw new BillAnalysisError(400, "The uploaded image data is invalid.");
  }

  const image = Buffer.from(imageBase64, "base64");
  if (!image.length || image.length > MAX_IMAGE_BYTES) {
    throw new BillAnalysisError(413, "Image is empty or over the 3 MB limit.");
  }
  if (image.toString("base64") !== imageBase64) {
    throw new BillAnalysisError(400, "The uploaded image data is invalid.");
  }

  let apiResponse;
  try {
    apiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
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
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      throw new BillAnalysisError(504, "Bill analysis took too long. Please try again with a smaller, clearer image.");
    }
    console.error("Gemini bill analysis request failed.", error);
    throw new BillAnalysisError(502, "The bill could not be analyzed. Please try again with a clearer image.");
  }

  const payload = await apiResponse.json().catch(() => null);
  if (!apiResponse.ok) {
    const providerMessage = cleanText(payload?.error?.message, 300);
    console.error(`Gemini bill analysis failed with HTTP ${apiResponse.status}.`);
    throw new BillAnalysisError(
      apiResponse.status === 429 ? 503 : 502,
      apiResponse.status === 429
        ? "The AI service is busy or its usage limit was reached. Please try again later."
        : `The AI service could not analyze this bill${providerMessage ? `: ${providerMessage}` : "."}`
    );
  }

  let result;
  try {
    result = JSON.parse(extractModelText(payload));
  } catch (error) {
    if (error instanceof BillAnalysisError) throw error;
    console.error("Gemini returned an invalid bill summary.", error);
    throw new BillAnalysisError(502, "The AI returned an unreadable summary. Please try again.");
  }

  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new BillAnalysisError(502, "The AI returned an unreadable summary. Please try again.");
  }

  return {
    total_bill: typeof result.total_bill === "number" && Number.isFinite(result.total_bill) && result.total_bill >= 0
      ? result.total_bill
      : cleanText(result.total_bill, 80),
    units: typeof result.units === "number" && Number.isFinite(result.units) && result.units >= 0
      ? result.units
      : cleanText(result.units, 80),
    billing_month: cleanText(result.billing_month, 80),
    due_date: cleanText(result.due_date, 80),
    provider: cleanText(result.provider, 100),
    breakdown: Array.isArray(result.breakdown)
      ? result.breakdown.map((item) => cleanText(item, 180)).filter(Boolean).slice(0, 8)
      : [],
    explanation: Array.isArray(result.explanation)
      ? result.explanation.map((item) => cleanText(item, 300)).filter(Boolean).slice(0, 5)
      : cleanText(result.explanation, 1200)
  };
}
