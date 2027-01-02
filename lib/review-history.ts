import { db } from "./db";

import type { ReviewStatus } from "@prisma/client";

// A terminated serverless function cannot run its catch block. Allow a minute
// of grace beyond the route's 120s limit before displaying it as failed.
export function effectiveScanStatus(scan: { status: ReviewStatus; createdAt: Date }): ReviewStatus {
  const active = scan.status === "IN_PROGRESS" || scan.status === "PENDING";
  return active && Date.now() - scan.createdAt.getTime() > 180_000 ? "FAILED" : scan.status;
}

export type HistoryType = "all" | "scans" | "prs";

// Fetch only the next page from each source. Both use the same stable time/id cursor.
export async function reviewHistory(workspaceId: string, take: number, type: HistoryType = "all",
  repositoryId?: string, before?: string) {
  const repository = { workspaceId, id: repositoryId };
  const [ms, id] = before?.split(".") ?? [];
  const date = new Date(Number(ms));
  const cursor = id && Number.isFinite(+date) ? {
    OR: [{ createdAt: { lt: date } }, { createdAt: date, id: { lt: id } }],
  } : {};
  const page = { take, orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }] };
  const fields = { id: true, createdAt: true, overallScore: true, status: true } as const;
  const [prs, scans] = await Promise.all([
    type === "scans" ? [] : db.review.findMany({
      ...page, where: { pullRequest: { repository }, ...cursor },
      select: { ...fields, _count: { select: { issues: true } }, pullRequest: {
        select: { title: true, number: true, repository: { select: { fullName: true } } },
      } },
    }),
    type === "prs" ? [] : db.repositoryReview.findMany({
      ...page, where: { repository, ...cursor },
      select: { ...fields, repositoryId: true, commitSha: true, repository: { select: { fullName: true } },
        criticalCount: true, highCount: true, mediumCount: true, lowCount: true },
    }),
  ]);
  return [
    ...prs.map(({ pullRequest: pr, _count, ...r }) => ({
      ...r, title: pr.title, label: `Pull request · ${pr.repository.fullName} #${pr.number}`,
      href: `/reviews/${r.id}`, findings: _count.issues,
    })),
    ...scans.map(r => ({
      ...r, status: effectiveScanStatus(r), title: r.repository.fullName, label: "Repository scan" + (r.commitSha ? " · " + r.commitSha.slice(0, 8) : ""),
      href: `/repositories/${r.repositoryId}?scan=${r.id}`,
      findings: r.criticalCount + r.highCount + r.mediumCount + r.lowCount,
    })),
  ].sort((a, b) => +b.createdAt - +a.createdAt || (a.id < b.id ? 1 : -1)).slice(0, take);
}
