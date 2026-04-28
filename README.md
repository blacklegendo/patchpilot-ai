# PatchPilot AI

PatchPilot AI is a beginner-friendly AI coding assistant MVP. It lets users paste code or import a public GitHub repository, describe a bug or feature request, and generate:

- A plain-English summary
- Likely root cause
- Step-by-step fix plan
- Unified diff patch
- Test checklist
- Risk level
- Notes and assumptions

The app works immediately in **mock mode** without API keys. Add a LiteLLM/OpenAI-compatible API key to get real AI-generated patches.

## What is included

- Next.js App Router app
- TypeScript
- Tailwind CSS
- Public GitHub repo importer
- AI patch-generation API route
- OpenAI-compatible / LiteLLM-compatible model adapter
- Mock adapter so the app runs with no API key
- Beginner deployment guide

## What is not included yet

This is a production-shaped MVP, not a full enterprise platform. These are planned next steps:

- Supabase login/database
- Private GitHub App OAuth
- Sandboxed test runner
- One-click pull request creation
- Stripe billing
- Team workspaces

Build those after validating that users want the core patch-generation workflow.

## Local setup

### 1. Install Node.js

Install Node.js 20 or newer.

Check your version:

```bash
node -v
npm -v
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create environment file

```bash
cp .env.example .env.local
```

The app runs without keys, but it will use mock mode. To enable real AI patches, set:

```bash
LITELLM_BASE_URL=https://your-litellm-or-openai-compatible-endpoint/v1
LITELLM_API_KEY=your_key_here
DEFAULT_CODING_MODEL=your_model_name_here
```

For OpenAI directly, you can use:

```bash
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o-mini
```

### 4. Run locally

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## How to use

### Option A: Pasted code

1. Keep the GitHub URL blank.
2. Paste code into the textarea.
3. Describe the bug or feature request.
4. Click **Generate AI patch**.

### Option B: Public GitHub repo

1. Paste a public GitHub repo URL, for example:

```text
https://github.com/vercel/next.js
```

2. Click **Import repo**.
3. Describe the bug or feature request.
4. Click **Generate AI patch**.

The importer only loads a small, safe subset of readable source files. It skips `.env`, secrets, lockfiles, build folders, `node_modules`, and large files.

## Deploy to Vercel

### 1. Push to GitHub

Create a GitHub repo and push this project:

```bash
git init
git add .
git commit -m "Initial PatchPilot AI MVP"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/patchpilot-ai.git
git push -u origin main
```

### 2. Import into Vercel

1. Go to Vercel.
2. Click **Add New Project**.
3. Import your GitHub repo.
4. Keep the framework as **Next.js**.
5. Add environment variables.
6. Click **Deploy**.

### 3. Add environment variables in Vercel

Minimum real-AI setup:

```bash
LITELLM_BASE_URL=https://your-litellm-or-openai-compatible-endpoint/v1
LITELLM_API_KEY=your_key_here
DEFAULT_CODING_MODEL=your_model_name_here
```

Optional:

```bash
GITHUB_TOKEN=your_github_token
MAX_GITHUB_FILES=14
MAX_GITHUB_CHARS=85000
```

Redeploy after changing environment variables.

## Recommended model setup

Use any provider that exposes an OpenAI-compatible `/chat/completions` endpoint. Good deployment options:

- LiteLLM proxy in front of your preferred provider
- OpenAI-compatible hosted models
- Open-source coding models hosted through a provider that supports OpenAI-compatible APIs

## Safety notes

- Do not send `.env` files or secrets to the model.
- Do not run untrusted user code on your web server.
- Add a sandbox provider before running tests automatically.
- Add user accounts before storing private repositories.
- Add billing and rate limits before public launch.

## Suggested next build steps

1. Add Supabase Auth.
2. Store projects and patch history in Supabase Postgres.
3. Add pgvector embeddings for repository search.
4. Add GitHub App OAuth for private repos.
5. Add sandboxed test execution with Modal or E2B.
6. Add GitHub PR creation.
7. Add Stripe subscriptions.

## File structure

```text
app/
  api/
    generate-patch/route.ts
    import-github/route.ts
  globals.css
  layout.tsx
  page.tsx
components/
  PatchPilotApp.tsx
lib/
  github.ts
  llm.ts
  mock.ts
  prompts.ts
  types.ts
```
