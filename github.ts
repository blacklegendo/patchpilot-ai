import type { GithubImportResult, RepoFile } from "./types";

const ALLOWED_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".cs",
  ".php",
  ".rb",
  ".css",
  ".scss",
  ".html",
  ".md",
  ".json",
  ".yaml",
  ".yml",
  ".toml"
]);

const BLOCKED_PARTS = [
  ".git/",
  "node_modules/",
  "dist/",
  "build/",
  ".next/",
  "coverage/",
  "vendor/",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  ".env",
  "secret",
  "credentials",
  "private-key"
];

function extname(path: string) {
  const index = path.lastIndexOf(".");
  return index >= 0 ? path.slice(index).toLowerCase() : "";
}

function languageForPath(path: string) {
  const ext = extname(path);
  const map: Record<string, string> = {
    ".ts": "typescript",
    ".tsx": "typescriptreact",
    ".js": "javascript",
    ".jsx": "javascriptreact",
    ".mjs": "javascript",
    ".cjs": "javascript",
    ".py": "python",
    ".go": "go",
    ".rs": "rust",
    ".java": "java",
    ".cs": "csharp",
    ".php": "php",
    ".rb": "ruby",
    ".css": "css",
    ".scss": "scss",
    ".html": "html",
    ".md": "markdown",
    ".json": "json",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".toml": "toml"
  };
  return map[ext] || "text";
}

export function parseGithubUrl(input: string): { owner: string; repo: string } {
  const trimmed = input.trim();
  const httpsMatch = trimmed.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  const shorthandMatch = trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  const match = httpsMatch || shorthandMatch;
  if (!match) throw new Error("Use a GitHub URL like https://github.com/vercel/next.js or owner/repo.");
  return { owner: match[1], repo: match[2].replace(/\.git$/i, "") };
}

function safeToRead(path: string) {
  const lower = path.toLowerCase();
  if (BLOCKED_PARTS.some((part) => lower.includes(part))) return false;
  return ALLOWED_EXTENSIONS.has(extname(lower));
}

async function githubFetch(url: string) {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "PatchPilot-AI-MVP"
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(url, { headers, next: { revalidate: 60 } });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub request failed: ${response.status} ${text.slice(0, 300)}`);
  }
  return response.json();
}

export async function importPublicGithubRepo(inputUrl: string): Promise<GithubImportResult> {
  const { owner, repo } = parseGithubUrl(inputUrl);
  const repoInfo = await githubFetch(`https://api.github.com/repos/${owner}/${repo}`);
  const branch = repoInfo.default_branch || "main";
  const tree = await githubFetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`
  );

  const entries = Array.isArray(tree.tree) ? tree.tree : [];
  const candidates = entries
    .filter((entry: { type?: string; path?: string; size?: number }) => {
      return entry.type === "blob" && entry.path && safeToRead(entry.path) && (entry.size || 0) < 45000;
    })
    .slice(0, Number(process.env.MAX_GITHUB_FILES || 14));

  const files: RepoFile[] = [];
  let totalChars = 0;
  const maxChars = Number(process.env.MAX_GITHUB_CHARS || 85000);

  for (const entry of candidates) {
    const path = entry.path as string;
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${path
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
    const response = await fetch(rawUrl, { headers: { "User-Agent": "PatchPilot-AI-MVP" } });
    if (!response.ok) continue;
    const content = await response.text();
    if (totalChars + content.length > maxChars) break;
    totalChars += content.length;
    files.push({ path, language: languageForPath(path), content });
  }

  return {
    owner,
    repo,
    branch,
    files,
    skipped: Math.max(0, entries.length - files.length)
  };
}
