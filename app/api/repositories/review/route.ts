import { rateLimit } from "@/lib/redis";
import { readToken } from "@/lib/github-token";
export const maxDuration = 120;
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";
import { reviewModel } from "@/lib/review-model";
import { repoPromptVersion, runRepoReview } from "@/lib/repo-review";
import { z } from "zod";

const Schema = z.object({ repositoryId: z.string() });

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: "AI engine unavailable" }, { status: 503 });
  const rl = await rateLimit(`review:${session.userId}`, 10, 60).catch(() => null);
  if (!rl) return NextResponse.json({ error: "Review rate limiter unavailable. Try again later." }, { status: 503 });
  if (!rl.success) return NextResponse.json({ error: "Review limit reached" }, { status: 429 });
  const body = Schema.safeParse(await req.json().catch(() => null));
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

  const run = await db.repositoryReview.create({
    data: { repositoryId: repo.id, model: reviewModel.model, promptVersion: repoPromptVersion },
    select: { id: true },
  });
  const where = { id: run.id };
  const started = Date.now();
  const timing = () => ({ durationMs: Date.now() - started, completedAt: new Date() });
  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    cancel() { closed = true; },
    async start(controller) {
      const send = (data: object) => {
        if (!closed) controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        await db.repositoryReview.update({ where, data: { status: "IN_PROGRESS" } });
        const { report, tokensUsed } = await runRepoReview(
          repo.fullName,
          repo.defaultBranch,
          token,
          (msg) => send({ progress: msg }),
          async (commitSha, sampledFiles) => {
            await db.repositoryReview.update({ where, data: { commitSha, sampledFiles } });
          },
        );

        const count = (severity: string) => report.criticalIssues.filter(i => i.severity === severity).length;
        await db.repositoryReview.update({
          where,
          data: {
            ...timing(), status: "COMPLETED", result: report, tokensUsed,
            overallScore: report.overallScore, grade: report.healthGrade,
            criticalCount: count("CRITICAL"), highCount: count("HIGH"),
            mediumCount: count("MEDIUM"), lowCount: count("LOW"),
          },
        });
        send({ done: true, scanId: run.id });
      } catch (err) {
        console.error("Repository scan failed", run.id, err instanceof Error ? err.name : "Unknown");
        await db.repositoryReview.updateMany({
          where: { ...where, status: { in: ["PENDING", "IN_PROGRESS"] } },
          data: { ...timing(), status: "FAILED" },
        }).catch(() => console.error("Cannot record scan failure", run.id));
        send({ error: "The review could not be completed. Please retry." });
      } finally {
        if (!closed) controller.close();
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
