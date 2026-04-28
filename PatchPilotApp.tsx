"use client";

import { useMemo, useState } from "react";
import type { GithubImportResult, PatchResult, RepoFile } from "@/lib/types";

type Step = {
  label: string;
  done: boolean;
};

const EXAMPLE_CODE = `// app/api/users/route.ts
export async function GET() {
  const users = await db.user.findMany();
  return Response.json(users);
}

// Problem: this crashes when db is undefined during local development.`;

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function inferLanguage(path: string) {
  if (path.endsWith(".tsx")) return "typescriptreact";
  if (path.endsWith(".ts")) return "typescript";
  if (path.endsWith(".jsx")) return "javascriptreact";
  if (path.endsWith(".js")) return "javascript";
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".go")) return "go";
  if (path.endsWith(".rs")) return "rust";
  return "text";
}

function makePastedFile(content: string): RepoFile[] {
  if (!content.trim()) return [];
  return [
    {
      path: "pasted-code.ts",
      language: inferLanguage("pasted-code.ts"),
      content
    }
  ];
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function PatchPilotApp() {
  const [repoUrl, setRepoUrl] = useState("");
  const [projectName, setProjectName] = useState("My App");
  const [problem, setProblem] = useState(
    "Find the likely bug, make the smallest safe patch, and tell me how to test it."
  );
  const [pastedCode, setPastedCode] = useState(EXAMPLE_CODE);
  const [repoFiles, setRepoFiles] = useState<RepoFile[]>([]);
  const [importInfo, setImportInfo] = useState<GithubImportResult | null>(null);
  const [result, setResult] = useState<PatchResult | null>(null);
  const [status, setStatus] = useState<"idle" | "importing" | "analyzing" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const activeFiles = useMemo(() => {
    return repoFiles.length > 0 ? repoFiles : makePastedFile(pastedCode);
  }, [pastedCode, repoFiles]);

  const steps: Step[] = [
    { label: "Load code", done: activeFiles.length > 0 },
    { label: "Analyze issue", done: status === "analyzing" || status === "done" },
    { label: "Generate patch", done: Boolean(result) },
    { label: "Review tests", done: Boolean(result?.tests?.length) }
  ];

  async function importRepo() {
    setError(null);
    setResult(null);
    setStatus("importing");
    try {
      const response = await fetch("/api/import-github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not import repo");
      setImportInfo(data);
      setRepoFiles(data.files);
      setProjectName(`${data.owner}/${data.repo}`);
      setStatus("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import GitHub repo.");
      setStatus("error");
    }
  }

  async function generatePatch() {
    setError(null);
    setResult(null);
    setStatus("analyzing");
    try {
      const response = await fetch("/api/generate-patch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectName, problem, files: activeFiles })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate patch");
      setResult(data);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate patch.");
      setStatus("error");
    }
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-7xl">
        <nav className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-indigo-500 font-black text-white shadow-glow">P</div>
            <div>
              <p className="font-semibold text-white">PatchPilot AI</p>
              <p className="text-xs text-slate-400">AI code fixer MVP</p>
            </div>
          </div>
          <a
            href="#deploy"
            className="rounded-full border border-indigo-400/30 bg-indigo-400/10 px-4 py-2 text-sm text-indigo-100 transition hover:bg-indigo-400/20"
          >
            Deploy guide
          </a>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div>
            <div className="mb-8 rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur">
              <p className="mb-4 inline-flex rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-sm text-emerald-200">
                Cloud AI coding assistant starter
              </p>
              <h1 className="mb-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
                Turn bugs into <span className="gradient-text">safe patches</span>.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-300">
                Paste code or import a public GitHub repository, describe the problem, and PatchPilot generates a plan,
                unified diff, risk level, and test checklist. It runs in mock mode until you add a LiteLLM/OpenAI-compatible key.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-5">
              <h2 className="mb-4 text-lg font-semibold text-white">Workflow</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {steps.map((step, index) => (
                  <div key={step.label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm text-slate-400">Step {index + 1}</span>
                      <span
                        className={classNames(
                          "rounded-full px-2 py-1 text-xs",
                          step.done ? "bg-emerald-400/10 text-emerald-200" : "bg-slate-800 text-slate-400"
                        )}
                      >
                        {step.done ? "Ready" : "Waiting"}
                      </span>
                    </div>
                    <p className="font-medium text-slate-100">{step.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl backdrop-blur">
            <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-300">Public GitHub repo URL</span>
                <input
                  value={repoUrl}
                  onChange={(event) => setRepoUrl(event.target.value)}
                  placeholder="https://github.com/owner/repo"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none ring-indigo-400 transition focus:ring-2"
                />
              </label>
              <button
                type="button"
                onClick={importRepo}
                disabled={status === "importing" || !repoUrl.trim()}
                className="self-end rounded-2xl bg-indigo-500 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-950/40 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "importing" ? "Importing..." : "Import repo"}
              </button>
            </div>

            {importInfo ? (
              <div className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-100">
                Imported {importInfo.files.length} files from {importInfo.owner}/{importInfo.repo} on branch {importInfo.branch}.
              </div>
            ) : null}

            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-300">Project name</span>
                <input
                  value={projectName}
                  onChange={(event) => setProjectName(event.target.value)}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none ring-indigo-400 transition focus:ring-2"
                />
              </label>
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-sm text-slate-400">Files in context</p>
                <p className="mt-1 text-2xl font-bold text-white">{activeFiles.length}</p>
              </div>
            </div>

            <label className="mb-5 block">
              <span className="mb-2 block text-sm font-medium text-slate-300">Bug, error, or feature request</span>
              <textarea
                value={problem}
                onChange={(event) => setProblem(event.target.value)}
                rows={4}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none ring-indigo-400 transition focus:ring-2"
              />
            </label>

            <label className="mb-5 block">
              <span className="mb-2 flex items-center justify-between text-sm font-medium text-slate-300">
                <span>Paste code fallback</span>
                {repoFiles.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRepoFiles([]);
                      setImportInfo(null);
                    }}
                    className="text-xs text-indigo-300 hover:text-indigo-200"
                  >
                    Use pasted code instead
                  </button>
                ) : null}
              </span>
              <textarea
                value={pastedCode}
                onChange={(event) => setPastedCode(event.target.value)}
                rows={11}
                disabled={repoFiles.length > 0}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-sm text-slate-100 outline-none ring-indigo-400 transition focus:ring-2 disabled:opacity-50"
              />
            </label>

            {error ? <div className="mb-5 rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4 text-rose-100">{error}</div> : null}

            <button
              type="button"
              onClick={generatePatch}
              disabled={status === "analyzing" || activeFiles.length === 0}
              className="w-full rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-4 text-lg font-bold text-white shadow-lg shadow-indigo-950/40 transition hover:from-indigo-400 hover:to-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "analyzing" ? "Analyzing code..." : "Generate AI patch"}
            </button>
          </div>
        </div>

        {result ? (
          <section className="mt-8 grid gap-6 lg:grid-cols-[0.82fr_1.18fr]">
            <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-2xl font-bold text-white">Analysis</h2>
                <span
                  className={classNames(
                    "rounded-full px-3 py-1 text-sm",
                    result.risk === "low" && "bg-emerald-400/10 text-emerald-200",
                    result.risk === "medium" && "bg-amber-400/10 text-amber-200",
                    result.risk === "high" && "bg-rose-400/10 text-rose-200"
                  )}
                >
                  {result.risk} risk
                </span>
              </div>
              {result.mock ? (
                <div className="mb-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100">
                  Mock mode is active. Add model environment variables before charging users.
                </div>
              ) : null}
              <div className="space-y-5 text-slate-300">
                <div>
                  <h3 className="mb-2 font-semibold text-white">Summary</h3>
                  <p>{result.summary}</p>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-white">Likely root cause</h3>
                  <p>{result.rootCause}</p>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-white">Plan</h3>
                  <ol className="list-decimal space-y-2 pl-5">
                    {result.plan.map((item) => <li key={item}>{item}</li>)}
                  </ol>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-white">Tests</h3>
                  <ul className="list-disc space-y-2 pl-5">
                    {result.tests.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-white">Notes</h3>
                  <ul className="list-disc space-y-2 pl-5">
                    {result.notes.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-white">Unified diff</h2>
                  <p className="text-sm text-slate-400">Model: {result.modelUsed}</p>
                </div>
                <CopyButton value={result.diff} />
              </div>
              <pre className="max-h-[760px] overflow-auto rounded-2xl border border-slate-800 bg-black/70 p-4 text-sm leading-6 text-slate-100">
                {result.diff || "No diff returned."}
              </pre>
            </div>
          </section>
        ) : null}

        <section id="deploy" className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <h2 className="mb-4 text-2xl font-bold text-white">Beginner deployment checklist</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
              <p className="mb-2 font-semibold text-white">1. Run locally</p>
              <code className="text-sm text-slate-300">npm install<br />npm run dev</code>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
              <p className="mb-2 font-semibold text-white">2. Add AI key</p>
              <code className="text-sm text-slate-300">LITELLM_BASE_URL<br />LITELLM_API_KEY<br />DEFAULT_CODING_MODEL</code>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
              <p className="mb-2 font-semibold text-white">3. Deploy</p>
              <code className="text-sm text-slate-300">Push to GitHub<br />Import into Vercel<br />Add env vars</code>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
