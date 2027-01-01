import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Plus, GitPullRequest, Clock, Activity, Flag } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { PRReviewQueue } from "@/components/dashboard/PRReviewQueue";
import { IssueBreakdown } from "@/components/dashboard/IssueBreakdown";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");

  const workspaceId = workspace.id;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const day = 86400000;
  const since = new Date(today.getTime() - 29 * day);
  const scope = { pullRequest: { repository: { workspaceId } } };
  const [repos, reviews, stats, queue, recent] = await Promise.all([
    db.repository.count({ where: { workspaceId } }),
    db.review.findMany({
      where: { ...scope, createdAt: { gte: since } },
      select: { createdAt: true, status: true, overallScore: true, durationMs: true, tokensUsed: true },
    }),
    db.reviewIssue.groupBy({
      by: ["severity"],
      where: { review: { ...scope, status: "COMPLETED", createdAt: { gte: since } } },
      _count: true,
    }),
    db.pullRequest.findMany({
      where: {
        repository: { workspaceId }, closedAt: null, mergedAt: null, isDraft: false,
        reviews: { none: { status: { not: "FAILED" } } },
      },
      select: { id: true, number: true, title: true, repository: { select: { fullName: true } } },
      orderBy: { openedAt: "desc" }, take: 8,
    }),
    db.review.findMany({
      where: scope, orderBy: { createdAt: "desc" }, take: 4,
      select: { id: true, status: true, overallScore: true, pullRequest: {
        select: { title: true, number: true, repository: { select: { name: true } } },
      } },
    }),
  ]);

  const done = reviews.filter(r => r.status === "COMPLETED");
  const average = (values: (number | null)[]) => {
    const valid = values.filter((v): v is number => v !== null);
    return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  };
  const score = average(done.map(r => r.overallScore));
  const duration = average(done.map(r => r.durationMs));
  const issues = stats.reduce((n, item) => n + item._count, 0);
  const tokens = done.reduce((n, item) => n + item.tokensUsed, 0);
  const daily = Array.from({ length: 30 }, (_, i) => {
    const start = since.getTime() + i * day;
    const batch = done.filter(r => +r.createdAt >= start && +r.createdAt < start + day);
    return { date: new Date(start).toISOString().slice(0, 10), reviews: batch.length,
      score: average(batch.map(r => r.overallScore)) };
  });
  const metrics = [
    ["Completed reviews", done.length, GitPullRequest],
    ["Average score", score === null ? "—" : score.toFixed(0) + "/100", Activity],
    ["Issues found", issues, Flag],
    ["AI review time", duration === null ? "—" : (duration / 1000).toFixed(1) + "s", Clock],
  ] as const;

  return (
    <div className={s.dashboard}>
      <header className={s.heading}>
        <div>
          <small>{workspace.name} / Last 30 days</small>
          <h1>Review overview</h1>
        </div>
        <Link className={s.primary} href="/repositories/connect"><Plus size={17} /> Connect repository</Link>
      </header>
      {!repos && (
        <section className={s.welcome}>
          <div><h2>Start with a GitHub repository</h2>
            <p>Connect a project to scan its code. Pull request reviews will populate these charts.</p>
          </div>
          <Link className={s.inline} href="/#demo">See a sample <ArrowUpRight size={16} /></Link>
        </section>
      )}
      <dl className={s.metrics}>
        {metrics.map(([label, value, Icon]) => (
          <div key={label}><dt><Icon size={16} /> {label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <div className={s.panels}>
        <section className={s.panel}><DashboardCharts data={daily} /></section>
        <section className={s.panel}>
          <h2>Issues by severity</h2>
          <IssueBreakdown stats={stats} />
        </section>
        <section className={s.panel}>
          <div className={s.row}><h2>Recent reviews</h2><Link href="/reviews">View all ↗</Link></div>
          {recent.length ? recent.map(({ id, pullRequest: pr, status, overallScore }) => (
            <Link key={id} href={`/reviews/${id}`} className={s.reviewLink}>
              <div><strong>{pr.title}</strong><p>{pr.repository.name} #{pr.number}</p></div>
              <span>{status === "COMPLETED" && overallScore !== null ? overallScore + "/100" : status.replace("_", " ").toLowerCase()}</span>
              <ArrowUpRight size={15} />
            </Link>
          )) : <p className={s.empty}>Your first pull request report will appear here.</p>}
        </section>
        <section className={s.panel}>
          <h2>AI engine</h2>
          <dl className={s.engine}>
            <div><dt>Estimated tokens</dt><dd>{tokens.toLocaleString("en-US")}</dd></div>
            <div><dt>In progress</dt><dd>{reviews.filter(r => r.status === "IN_PROGRESS").length}</dd></div>
            <div><dt>Pending</dt><dd>{reviews.filter(r => r.status === "PENDING").length}</dd></div>
            <div><dt>Failed</dt><dd>{reviews.filter(r => r.status === "FAILED").length}</dd></div>
          </dl>
        </section>
      </div>
      <section className={s.panel}>
        <div className={s.row}><h2>Ready for review</h2><Link href="/repositories">Repositories ↗</Link></div>
        <PRReviewQueue prs={queue} />
      </section>
    </div>
  );
}
