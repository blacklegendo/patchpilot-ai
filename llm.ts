import { buildPatchPrompt, SYSTEM_PROMPT } from "./prompts";
import { makeMockPatch } from "./mock";
import type { PatchRequest, PatchResult } from "./types";

function stripJsonFences(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

function coercePatchResult(raw: unknown, modelUsed: string): PatchResult {
  const data = raw as Partial<PatchResult>;
  return {
    summary: String(data.summary || "Patch generated."),
    rootCause: String(data.rootCause || "The model did not provide a root cause."),
    plan: Array.isArray(data.plan) ? data.plan.map(String) : ["Review generated patch."],
    diff: String(data.diff || ""),
    tests: Array.isArray(data.tests) ? data.tests.map(String) : ["Run the relevant test suite."],
    risk: data.risk === "high" || data.risk === "medium" || data.risk === "low" ? data.risk : "medium",
    notes: Array.isArray(data.notes) ? data.notes.map(String) : [],
    modelUsed,
    mock: false
  };
}

export async function generatePatch(input: PatchRequest): Promise<PatchResult> {
  const baseUrl = process.env.LITELLM_BASE_URL || process.env.OPENAI_BASE_URL;
  const apiKey = process.env.LITELLM_API_KEY || process.env.OPENAI_API_KEY;
  const model = process.env.DEFAULT_CODING_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!baseUrl || !apiKey) {
    return makeMockPatch(input);
  }

  const prompt = buildPatchPrompt(input);
  const endpoint = `${baseUrl.replace(/\/$/, "")}/chat/completions`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      const mock = makeMockPatch(input);
      return {
        ...mock,
        summary: `The model API returned ${response.status}. PatchPilot fell back to mock mode so the app still works.`,
        notes: [errorText.slice(0, 500), ...mock.notes]
      };
    }

    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content;

    if (!content || typeof content !== "string") {
      const mock = makeMockPatch(input);
      return {
        ...mock,
        summary: "The model response was empty or invalid, so PatchPilot returned mock output."
      };
    }

    const parsed = JSON.parse(stripJsonFences(content));
    return coercePatchResult(parsed, model);
  } catch (error) {
    const mock = makeMockPatch(input);
    return {
      ...mock,
      summary: "PatchPilot could not reach or parse the model response, so it returned mock output.",
      notes: [error instanceof Error ? error.message : "Unknown model error", ...mock.notes]
    };
  }
}
