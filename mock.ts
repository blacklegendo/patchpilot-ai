import type { PatchRequest, PatchResult } from "./types";

function guessTestCommand(files: PatchRequest["files"]): string {
  const paths = files.map((f) => f.path.toLowerCase());
  if (paths.some((p) => p.endsWith("package.json"))) return "npm test";
  if (paths.some((p) => p.endsWith("pyproject.toml") || p.endsWith("requirements.txt") || p.endsWith(".py"))) return "pytest";
  if (paths.some((p) => p.endsWith("go.mod") || p.endsWith(".go"))) return "go test ./...";
  if (paths.some((p) => p.endsWith("cargo.toml") || p.endsWith(".rs"))) return "cargo test";
  return "Run the app locally and verify the changed path manually";
}

function createIllustrativeDiff(input: PatchRequest): string {
  const file = input.files[0];
  if (!file) {
    return `--- a/example.ts\n+++ b/example.ts\n@@ -1,3 +1,7 @@\n+// PatchPilot mock mode: add your real code or set LITELLM_API_KEY for AI patches.\n export function example() {\n-  return null;\n+  return { ok: true };\n }`;
  }

  const lines = file.content.split("\n");
  const firstMeaningful = Math.max(
    0,
    lines.findIndex((line) => line.trim().length > 0)
  );
  const oldLine = lines[firstMeaningful] || "// empty file";
  const safeComment = file.language === "python" ? "#" : "//";

  return `--- a/${file.path}\n+++ b/${file.path}\n@@ -1,5 +1,8 @@\n+${safeComment} PatchPilot suggestion: review the user request, add a focused test, and apply the minimal fix here.\n+${safeComment} Mock mode is enabled because no real LLM API key is configured.\n ${oldLine}\n`;
}

export function makeMockPatch(input: PatchRequest): PatchResult {
  return {
    summary:
      "Mock mode is running, so PatchPilot generated a safe placeholder analysis instead of calling a real coding model. Add a LiteLLM/OpenAI-compatible API key to generate real patches.",
    rootCause:
      "The exact root cause requires a real model call. The most likely next step is to inspect the files related to the error/request and add a focused regression test before changing behavior.",
    plan: [
      "Identify the smallest file/function connected to the request.",
      "Add or update a test that reproduces the problem.",
      "Apply a minimal patch and run the suggested verification command."
    ],
    diff: createIllustrativeDiff(input),
    tests: [guessTestCommand(input.files), "Manually verify the affected user flow"],
    risk: "low",
    notes: [
      "This is not a real AI patch until LITELLM_API_KEY and LITELLM_BASE_URL are configured.",
      "Keep secrets and .env files out of the code context.",
      "Use this MVP to validate the workflow before adding GitHub PR automation."
    ],
    modelUsed: "mock-provider",
    mock: true
  };
}
