"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, GitBranch, Plus, Search } from "lucide-react";
import { PageHeader } from "../../WorkspaceUI";
import s from "@/app/workspace.module.css";

export type Repo = {
  id: number; full_name: string; name: string; private: boolean;
  default_branch: string; language: string | null; description: string | null;
};

export function RepoConnectClient({ repos, connectedIds, workspaceId, loadError }: {
  repos: Repo[]; connectedIds: number[]; workspaceId: string; loadError: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [connected, setConnected] = useState(new Set(connectedIds));
  const [error, setError] = useState("");
  const filtered = repos.filter(repo => repo.full_name.toLowerCase().includes(search.trim().toLowerCase()));

  async function connect(repo: Repo) {
    setBusy(repo.id);
    setError("");
    try {
      const res = await fetch("/api/repositories/connect", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          githubRepoId: repo.id, fullName: repo.full_name, name: repo.name,
          private: repo.private, defaultBranch: repo.default_branch, language: repo.language, workspaceId,
        }),
      });
      if (!res.ok) throw new Error();
      setConnected(prev => new Set([...prev, repo.id]));
      router.refresh();
    } catch {
      setError(`Could not connect ${repo.full_name}. Please try again.`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={s.dashboard}>
      <PageHeader context="GitHub / Connection" title="Connect a repository" back="/repositories" />
      <section className={s.panel}>
        <div className={s.row}>
          <h2>GitHub repositories</h2>
          <label className={s.search}>
            <Search size={16} />
            <input type="search" aria-label="Search repositories" placeholder="Search by owner or name"
              value={search} onChange={e => setSearch(e.target.value)} />
          </label>
        </div>
        {loadError ? <p role="alert">Couldn’t load repositories from GitHub. Check your access and refresh.</p>
          : <p className={s.caption}>Showing {filtered.length} of {repos.length} recent repositories. GitHub returns up to 50 here.</p>}
        {error && <p role="alert">{error}</p>}
        {!filtered.length && !loadError && <p className={s.empty}>{search ? "No matches. Try another name." : "No repositories available."}</p>}
        {filtered.map(repo => (
          <div className={s.listItem} key={repo.id}>
            <div className={s.grow}>
              <strong>{repo.full_name}</strong>
              {repo.description && <p>{repo.description}</p>}
              <div className={s.meta}>
                {repo.private ? "Private" : "Public"}
                <span><GitBranch size={13} />{repo.default_branch}</span>{repo.language}
              </div>
            </div>
            {connected.has(repo.id) ? <span className={s.status}><Check size={14} />Connected</span> :
              <button disabled={busy !== null} className={s.primary} onClick={() => connect(repo)}>
                <Plus size={16} />{busy === repo.id ? "Connecting…" : "Connect"}
              </button>}
          </div>
        ))}
      </section>
    </div>
  );
}
