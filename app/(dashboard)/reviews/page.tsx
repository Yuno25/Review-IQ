import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, GitPullRequest } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { reviewHistory, type HistoryType } from "@/lib/review-history";
import { PageHeader } from "../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage({ searchParams }: {
  searchParams: Promise<{ type?: string; repo?: string; before?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");
  const params = await searchParams;
  const type = params.type === "scans" || params.type === "prs" ? params.type : "all";
  const repo = typeof params.repo === "string" ? params.repo : undefined;
  const rows = await reviewHistory(workspace.id, 26, type, repo,
    typeof params.before === "string" ? params.before : undefined);
  const reviews = rows.slice(0, 25);
  const last = reviews.at(-1);
  function url(filter: HistoryType, before?: string) {
    const query = new URLSearchParams({ type: filter });
    if (repo) query.set("repo", repo);
    if (before) query.set("before", before);
    return "/reviews?" + query;
  }

  return (
    <div className={s.dashboard}>
      <PageHeader title="Reviews" context={workspace.name}>
        <Link className={s.primary} href="/dashboard"><GitPullRequest size={17} /> Review queue</Link>
      </PageHeader>
      <section className={s.panel}>
        <div className={s.row}><h2>Review history</h2>
          {repo && <Link href="/reviews">Show all repositories ↗</Link>}
        </div>
        <nav className={s.tabs} aria-label="Review type">
          {([["all", "All reviews"], ["scans", "Repository scans"], ["prs", "Pull requests"]] as const).map(([key, label]) =>
            <Link key={key} href={url(key)} aria-current={type === key ? "page" : undefined}>{label}</Link>)}
        </nav>
        {!reviews.length && <p className={s.empty}>No reviews match this selection.</p>}
        {reviews.map(({ href, title, label, status, overallScore, findings, createdAt }) => (
          <Link className={s.listItem} key={href} href={href}>
            <div className={s.grow}>
              <strong>{title}</strong>
              <div className={s.meta}>
                <span>{label}</span>
                <span>{createdAt.toISOString().slice(0, 19).replace("T", " ")} UTC</span>
                <span>{findings} findings</span>
              </div>
            </div>
            <span className={s.status} data-tone={status}>{status.replace("_", " ").toLowerCase()}</span>
            <span className={s.value}>{overallScore === null ? "—" : overallScore + "/100"}</span>
            <ArrowUpRight size={17} />
          </Link>
        ))}
        <div className={s.row}>
          {params.before && <Link href={url(type)}>Newest reviews ↑</Link>}
          {last && rows.length > 25 && <Link href={url(type, `${+last.createdAt}.${last.id}`)}>Older reviews →</Link>}
        </div>
      </section>
    </div>
  );
}
