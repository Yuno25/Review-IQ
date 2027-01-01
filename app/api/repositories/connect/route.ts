import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { readToken } from "@/lib/github-token";
import { z } from "zod";

const input = z.object({ githubRepoId: z.number().int().positive(), workspaceId: z.string() });
const metadata = z.object({
  id: z.number(), name: z.string(), full_name: z.string(), private: z.boolean(),
  default_branch: z.string(), language: z.string().nullable(),
});

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { workspaceId, githubRepoId } = parsed.data;
  const workspace = await db.workspace.findFirst({
    where: { id: workspaceId, ownerId: session.userId },
    select: { owner: { select: { githubId: true, githubToken: true } } },
  });
  if (!workspace) return NextResponse.json({ error: "Owner access required" }, { status: 403 });
  const token = readToken(workspace.owner.githubToken, workspace.owner.githubId);
  if (!token) return NextResponse.json({ error: "Reconnect GitHub" }, { status: 401 });

  // Use GitHub's metadata rather than trusting repository names supplied by the browser.
  const response = await fetch(`https://api.github.com/repositories/${githubRepoId}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  const result = response.ok && metadata.safeParse(await response.json());
  if (!result || !result.success || result.data.id !== githubRepoId) {
    return NextResponse.json({ error: "Repository unavailable" }, { status: 404 });
  }
  const data = result.data;
  const fields = { fullName: data.full_name, name: data.name, defaultBranch: data.default_branch,
    language: data.language, private: data.private };
  const repo = await db.repository.upsert({
    where: { githubRepoId }, create: { ...fields, githubRepoId, workspaceId }, update: {},
    select: { id: true, workspaceId: true },
  });
  if (repo.workspaceId !== workspaceId) {
    return NextResponse.json({ error: "Repository already connected" }, { status: 409 });
  }
  await db.repository.update({ where: { id: repo.id, workspaceId }, data: fields });
  return NextResponse.json({ ok: true, repoId: repo.id });
}
