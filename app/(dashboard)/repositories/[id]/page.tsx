import { notFound, redirect } from "next/navigation";
import { GitBranch, Github } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PageHeader } from "../../WorkspaceUI";
import { RepoReviewClient } from "./RepoReviewClient";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Repository review" };

export default async function RepoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspaceId = user.memberships[0]?.workspaceId;
  if (!workspaceId) notFound();
  const repo = await db.repository.findFirst({
    where: { id: (await params).id, workspaceId },
    include: { _count: { select: { pullRequests: true } } },
  });
  if (!repo) notFound();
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
      <RepoReviewClient repositoryId={repo.id} />
    </div>
  );
}
