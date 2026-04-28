import type { RepoFile } from "./types";

export function buildPatchPrompt(input: {
  projectName?: string;
  problem: string;
  files: RepoFile[];
}) {
  const fileContext = input.files
    .map((file, index) => {
      return `FILE ${index + 1}: ${file.path}\nLANGUAGE: ${file.language}\n\`\`\`\n${file.content.slice(0, 18000)}\n\`\`\``;
    })
    .join("\n\n---\n\n");

  return `You are PatchPilot AI, an expert coding agent that generates safe, minimal software patches.

Project name: ${input.projectName || "Untitled project"}

User problem/request:
${input.problem}

Repository/code context:
${fileContext}

Return ONLY valid JSON with this shape:
{
  "summary": "Plain-English summary of the issue and proposed fix.",
  "rootCause": "Likely root cause. State uncertainty if needed.",
  "plan": ["Step 1", "Step 2", "Step 3"],
  "diff": "A valid unified diff. Use --- a/path and +++ b/path headers. Keep the patch minimal.",
  "tests": ["Exact test or verification command", "Manual check"],
  "risk": "low | medium | high",
  "notes": ["Rollback note", "Assumption", "Security note"]
}

Rules:
- Do not invent files unless clearly necessary.
- Prefer small changes.
- Include tests when possible.
- Do not include markdown outside JSON.
- Escape newlines inside JSON strings correctly.
- If you cannot produce a real patch, still give a safe best-effort diff and explain assumptions in notes.`;
}

export const SYSTEM_PROMPT = `You are PatchPilot AI. You help developers fix bugs, refactor code, and generate safe patches. You are careful, practical, and concise. Your output must be valid JSON when requested.`;
