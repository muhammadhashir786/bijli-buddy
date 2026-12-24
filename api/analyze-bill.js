import { analyzeBillPayload, BillAnalysisError } from "../src/bill-analysis.mjs";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.setHeader("Cache-Control", "no-store");
    response.status(405).json({ error: "Use POST to analyze a bill." });
    return;
  }

  try {
    const result = await analyzeBillPayload(request.body);
    response.setHeader("Cache-Control", "no-store");
    response.status(200).json(result);
  } catch (error) {
    if (error instanceof BillAnalysisError) {
      response.setHeader("Cache-Control", "no-store");
      response.status(error.status).json({ error: error.message });
      return;
    }
    console.error("Bill analysis function failed.", error);
    response.status(500).json({ error: "The bill could not be analyzed. Please try again." });
  }
}
