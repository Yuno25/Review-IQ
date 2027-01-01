import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, GitPullRequest } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");
  const reviews = await db.review.findMany({
    where: { pullRequest: { repository: { workspaceId: workspace.id } } },
    include: {
      pullRequest: { include: { repository: true } },
      _count: { select: { issues: true } },
    },
    orderBy: { createdAt: "desc" }, take: 50,
  });

  return (
    <div className={s.dashboard}>
      <PageHeader title="Reviews" context={workspace.name}>
        <Link className={s.primary} href="/dashboard"><GitPullRequest size={17} /> Review queue</Link>
      </PageHeader>
      <section className={s.panel}>
        <div className={s.row}><h2>Pull request history</h2><small>Latest {reviews.length} reviews</small></div>
        {!reviews.length && <p className={s.empty}>Run a pull request review from the dashboard to see its report here.</p>}
        {reviews.map(({ id, pullRequest: pr, status, overallScore, _count, createdAt }) => (
          <Link className={s.listItem} key={id} href={`/reviews/${id}`}>
            <div className={s.grow}>
              <strong>{pr.title}</strong>
              <div className={s.meta}>
                <span>{pr.repository.fullName} #{pr.number}</span>
                <span>{createdAt.toISOString().slice(0, 10)}</span>
                <span>{_count.issues} findings</span>
              </div>
            </div>
            <span className={s.status} data-tone={status}>{status.replace("_", " ").toLowerCase()}</span>
            <span className={s.value}>{overallScore === null ? "—" : overallScore + "/100"}</span>
            <ArrowUpRight size={17} />
          </Link>
        ))}
      </section>
    </div>
  );
}
