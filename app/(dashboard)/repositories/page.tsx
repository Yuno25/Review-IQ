import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, FolderGit2, GitBranch, Lock, Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Repositories" };

export default async function RepositoriesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");
  const repos = await db.repository.findMany({
    where: { workspaceId: workspace.id }, orderBy: { updatedAt: "desc" },
    include: { _count: { select: { pullRequests: true } } },
  });
  return (
    <div className={s.dashboard}>
      <PageHeader context={workspace.name} title="Repositories">
        <Link className={s.primary} href="/repositories/connect"><Plus size={17} /> Connect repository</Link>
      </PageHeader>
      <section className={s.panel}>
        <div className={s.row}><h2>Connected projects</h2><small>{repos.length} connected</small></div>
        {!repos.length && <p className={s.empty}>Connect your first GitHub project to start a repository review.</p>}
        {repos.map(repo => (
          <Link key={repo.id} className={s.listItem} href={`/repositories/${repo.id}`}>
            <FolderGit2 size={21} />
            <div className={s.grow}>
              <strong>{repo.fullName}</strong>
              <div className={s.meta}>
                <span>{repo.private && <Lock size={13} />}{repo.private ? "Private" : "Public"}</span>
                <span><GitBranch size={13} />{repo.defaultBranch}</span>{repo.language}
                <span>{repo._count.pullRequests} pull requests</span>
              </div>
            </div>
            <ArrowUpRight size={18} />
          </Link>
        ))}
      </section>
    </div>
  );
}
