import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Finding, PageHeader, Score } from "../../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Review detail" };
const levels = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspaceId = user.memberships[0]?.workspaceId;
  if (!workspaceId) notFound();
  const review = await db.review.findFirst({
    where: { id: (await params).id, pullRequest: { repository: { workspaceId } } },
    include: { pullRequest: { include: { repository: true } }, issues: { orderBy: { category: "asc" } } },
  });
  if (!review) notFound();
  const pr = review.pullRequest;
  const complete = review.status === "COMPLETED";
  return (
    <div className={s.dashboard}>
      <PageHeader title={pr.title} context={`${pr.repository.fullName} / PR #${pr.number}`} back="/reviews">
        <span className={s.status} data-tone={review.status}>{review.status.replace("_", " ").toLowerCase()}</span>
      </PageHeader>
      <section className={s.panel}>
        <div className={s.reportTop}>
          {complete && <Score value={review.overallScore} />}
          <div className={s.grow}>
            <h2>Review summary</h2>
            {review.status === "FAILED" ? <p role="alert">{review.errorMessage || "The review failed."}</p>
              : <p>{review.summary || (complete ? "No summary supplied." : "The report is not ready yet. Refresh to check its status.")}</p>}
            <div className={s.meta}>
              <span>{review.completedAt ? "Finished" : "Requested"} {(review.completedAt ?? review.createdAt).toLocaleString("en-US")}</span>
              {complete && <span>{review.tokensUsed.toLocaleString("en-US")} estimated tokens</span>}
              {review.durationMs !== null && <span>{(review.durationMs / 1000).toFixed(1)}s</span>}
            </div>
          </div>
        </div>
      </section>
      {complete && <section className={s.panel}>
        <h2>Findings · {review.issues.length}</h2>
        <div className={s.tags}>
          {levels.map(level => <span key={level} data-tone={level} className={s.status}>
            {level.toLowerCase()} · {review.issues.filter(issue => issue.severity === level).length}
          </span>)}
        </div>
        {!review.issues.length && <p className={s.empty}>No findings in the reviewed changes.</p>}
        {levels.map(level => review.issues.filter(issue => issue.severity === level)
          .map(issue => <Finding key={issue.id} issue={issue} />))}
      </section>}
    </div>
  );
}
