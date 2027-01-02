import { notFound, redirect } from "next/navigation";
import { GitBranch, Github } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PageHeader } from "../../WorkspaceUI";
import Link from "next/link";
import { ScanReport } from "./ScanReport";
import { RepoReviewClient } from "./RepoReviewClient";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Repository review" };

export default async function RepoDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ scan?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspaceId = user.memberships[0]?.workspaceId;
  if (!workspaceId) notFound();
  const repo = await db.repository.findFirst({
    where: { id: (await params).id, workspaceId },
    include: { _count: { select: { pullRequests: true } } },
  });
  if (!repo) notFound();
  const { scan: scanId } = await searchParams;
  if (scanId !== undefined && typeof scanId !== "string") notFound();
  const orderBy = [{ createdAt: "desc" }, { id: "desc" }] as const;
  const scan = await db.repositoryReview.findFirst({
    where: { repositoryId: repo.id, ...(scanId !== undefined ? { id: scanId } : { status: "COMPLETED" as const }) },
    orderBy: [...orderBy],
  });
  if (scanId !== undefined && !scan) notFound();
  const previous = scan?.status === "COMPLETED" ? await db.repositoryReview.findFirst({
    where: {
      repositoryId: repo.id, status: "COMPLETED",
      OR: [{ createdAt: { lt: scan.createdAt } }, { createdAt: scan.createdAt, id: { lt: scan.id } }],
    },
    orderBy: [...orderBy],
  }) : null;
  return (
    <div className={s.dashboard}>
      <PageHeader context="Repository review" title={repo.fullName} back="/repositories">
        <a className={s.inline} href={`https://github.com/${repo.fullName}`}><Github size={17} /> Open on GitHub ↗</a>
      </PageHeader>
      <div className={s.meta}>
        <span><GitBranch size={15} />{repo.defaultBranch}</span>
        {repo.private ? "Private" : "Public"}<span>{repo.language}</span>
        <span>{repo._count.pullRequests} pull requests</span>
      </div>
      <RepoReviewClient repositoryId={repo.id} hasReport={!!scan} />
      <div className={s.row}>
        <Link className={s.inline} href={`/reviews?type=scans&repo=${repo.id}`}>Scan history ↗</Link>
        {scanId && <Link href={`/repositories/${repo.id}`}>Latest completed report ↗</Link>}
      </div>
      {scan ? <ScanReport scan={scan} previous={previous} /> : (
        <section className={s.panel}>
          <h2>What the review covers</h2>
          <div className={s.tags}>{["Security", "Performance", "Maintainability", "Test coverage", "Documentation"].map(label => <span key={label}>{label}</span>)}</div>
          <p className={s.caption}>Check your project’s sharing policy before starting.</p>
        </section>
      )}
    </div>
  );
}
