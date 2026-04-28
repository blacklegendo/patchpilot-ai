# Beginner Deployment Guide for PatchPilot AI

This guide assumes you have never deployed a web app before.

## Part 1: Install the tools

Install these on your computer:

1. Node.js 20+
2. Git
3. A GitHub account
4. A Vercel account

## Part 2: Run the app on your computer

Open a terminal inside the project folder.

Install packages:

```bash
npm install
```

Start the app:

```bash
npm run dev
```

Open your browser and go to:

```text
http://localhost:3000
```

The app should work immediately in mock mode.

## Part 3: Add a real AI model

The app supports any OpenAI-compatible chat completions endpoint.

Create `.env.local`:

```bash
cp .env.example .env.local
```

Add your model provider values:

```bash
LITELLM_BASE_URL=https://your-provider.com/v1
LITELLM_API_KEY=your_api_key
DEFAULT_CODING_MODEL=your_model_name
```

Restart the local server:

```bash
npm run dev
```

Now the app should generate real model responses instead of mock responses.

## Part 4: Upload the project to GitHub

Create a new empty GitHub repository called `patchpilot-ai`.

Then run:

```bash
git init
git add .
git commit -m "Launch PatchPilot AI MVP"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/patchpilot-ai.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

## Part 5: Deploy on Vercel

1. Go to Vercel.
2. Click **Add New**.
3. Click **Project**.
4. Choose your `patchpilot-ai` GitHub repo.
5. Vercel should detect Next.js automatically.
6. Add the same environment variables from `.env.local`.
7. Click **Deploy**.

## Part 6: Test the live app

After deployment, Vercel gives you a live URL.

Open it and test:

1. Paste code.
2. Describe a bug.
3. Click **Generate AI patch**.
4. Confirm it returns a patch.

## Part 7: Custom domain

In Vercel:

1. Open the project.
2. Go to **Settings**.
3. Go to **Domains**.
4. Add your domain.
5. Follow the DNS instructions from Vercel.

## Common beginner errors

### Error: command not found: npm

Node.js is not installed correctly. Install Node.js 20+ and restart your terminal.

### Error: model API returned 401

Your API key is missing or wrong.

### Error: mock mode is active

You did not set `LITELLM_BASE_URL`, `LITELLM_API_KEY`, and `DEFAULT_CODING_MODEL`, or your deployed Vercel project was not redeployed after adding them.

### GitHub import fails

Try a smaller public repo. Add `GITHUB_TOKEN` if you hit GitHub rate limits.

## How to turn this into a paid product

Do not add payments first. Validate the workflow first.

Recommended roadmap:

1. MVP: pasted code and public repo patch generation.
2. Beta: accounts, saved patch history, private repos.
3. Pro: GitHub PR creation and test runner.
4. Team: billing, usage limits, workspace management.
5. Enterprise: SSO, audit logs, private deployment.
