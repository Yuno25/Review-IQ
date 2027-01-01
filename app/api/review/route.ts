import { readToken } from "@/lib/github-token";
export const maxDuration = 120;
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/redis";
import { getSessionFromRequest } from "@/lib/auth";
import { runReview, fetchPRDiffs } from "@/lib/ai-engine";
import { z } from "zod";

const TriggerSchema = z.object({
  pullRequestId: z.string().cuid(),
});

export async function POST(req: NextRequest) {
  // Auth
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Rate limit: 10 reviews per minute per user
  const rl = await rateLimit(`review:${session.userId}`, 10, 60);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded", resetAt: rl.resetAt },
      { status: 429 }
    );
  }

  if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: "AI engine unavailable" }, { status: 503 });
  const body = TriggerSchema.safeParse(await req.json());
  if (!body.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { pullRequestId } = body.data;

  // Load PR + repo + user token
  const pr = await db.pullRequest.findFirst({
    where: {
      id: pullRequestId,
      repository: { workspace: { members: { some: { userId: session.userId, role: { not: "VIEWER" } } } } },
    },
    include: {
      repository: {
        include: {
          workspace: {
            include: {
              owner: { select: { githubToken: true, githubId: true } },
              usageRecords: {
                where: { month: new Date().toISOString().slice(0, 7) },
              },
            },
          },
        },
      },
    },
  });

  if (!pr) return NextResponse.json({ error: "PR not found" }, { status: 404 });

  // Check usage limits
  const usage = pr.repository.workspace.usageRecords[0];
  if (usage && usage.reviewsCount >= usage.reviewLimit) {
    return NextResponse.json(
      { error: "Monthly review limit reached. Please upgrade your plan." },
      { status: 402 }
    );
  }

  const owner = pr.repository.workspace.owner;
  const githubToken = readToken(owner.githubToken, owner.githubId);
  if (!githubToken) {
    return NextResponse.json({ error: "No GitHub token" }, { status: 400 });
  }

  // Create review record
  const review = await db.review.create({
    data: {
      pullRequestId,
      triggeredBy: session.userId,
    },
  });

  // Stream response back to client
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const diffs = await fetchPRDiffs(
          pr.repository.fullName,
          pr.number,
          githubToken
        );

        const result = await runReview(
          review.id,
          pr.title,
          pr.description,
          diffs,
          (chunk) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk })}\n\n`));
          }
        );

        // Update usage
        await db.usageRecord.upsert({
          where: {
            workspaceId_month: {
              workspaceId: pr.repository.workspaceId,
              month: new Date().toISOString().slice(0, 7),
            },
          },
          create: {
            workspaceId: pr.repository.workspaceId,
            month: new Date().toISOString().slice(0, 7),
            reviewsCount: 1,
            tokensUsed: result.tokensUsed,
          },
          update: {
            reviewsCount: { increment: 1 },
            tokensUsed: { increment: result.tokensUsed },
          },
        });

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true, reviewId: review.id })}\n\n`)
        );
      } catch (err) {
        const message = "The review could not be completed. Please retry.";
        await db.review.updateMany({
          where: { id: review.id, status: { in: ["PENDING", "IN_PROGRESS"] } },
          data: { status: "FAILED", errorMessage: message, completedAt: new Date() },
        });
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`)
        );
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
