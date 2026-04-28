export type RepoFile = {
  path: string;
  language: string;
  content: string;
};

export type PatchRequest = {
  projectName?: string;
  problem: string;
  files: RepoFile[];
};

export type PatchResult = {
  summary: string;
  rootCause: string;
  plan: string[];
  diff: string;
  tests: string[];
  risk: "low" | "medium" | "high";
  notes: string[];
  modelUsed: string;
  mock: boolean;
};

export type GithubImportResult = {
  owner: string;
  repo: string;
  branch: string;
  files: RepoFile[];
  skipped: number;
};
