import { rateLimit } from "@/lib/redis";
import { readToken } from "@/lib/github-token";
export const maxDuration = 120;
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { runRepoReview } from "@/lib/repo-review";
import { z } from "zod";

const Schema = z.object({ repositoryId: z.string() });

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: "AI engine unavailable" }, { status: 503 });
  const rl = await rateLimit(`review:${session.userId}`, 10, 60);
  if (!rl.success) return NextResponse.json({ error: "Review limit reached" }, { status: 429 });
  const body = Schema.safeParse(await req.json());
  if (!body.success)
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const repo = await db.repository.findFirst({
    where: {
      id: body.data.repositoryId,
      workspace: { members: { some: { userId: session.userId, role: { not: "VIEWER" } } } },
    },
    include: {
      workspace: { include: { owner: { select: { githubToken: true, githubId: true } } } },
    },
  });

  if (!repo)
    return NextResponse.json(
      { error: "Repository not found" },
      { status: 404 },
    );

  const owner = repo.workspace.owner;
  const token = readToken(owner.githubToken, owner.githubId);
  if (!token)
    return NextResponse.json({ error: "No GitHub token" }, { status: 400 });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        const result = await runRepoReview(
          repo.fullName,
          repo.defaultBranch,
          token,
          (msg) => send({ progress: msg }),
        );

        send({ done: true, result });
      } catch (err) {
        const message = "The review could not be completed. Please retry.";
        send({ error: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
      Connection: "keep-alive",
    },
  });
}
