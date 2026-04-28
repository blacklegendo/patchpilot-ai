import { NextResponse } from "next/server";
import { importPublicGithubRepo } from "@/lib/github";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const repoUrl = String(body.repoUrl || "").trim();

    if (!repoUrl) {
      return NextResponse.json({ error: "Enter a public GitHub repo URL or owner/repo." }, { status: 400 });
    }

    const result = await importPublicGithubRepo(repoUrl);

    if (result.files.length === 0) {
      return NextResponse.json(
        { error: "No readable code files were found. Try a smaller public repo or paste code manually." },
        { status: 422 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not import GitHub repository." },
      { status: 500 }
    );
  }
}
