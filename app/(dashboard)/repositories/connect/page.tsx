import { readToken } from "@/lib/github-token";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { RepoConnectClient, type Repo } from "./RepoConnectClient";

export const metadata = { title: "Connect Repository" };

export default async function ConnectRepoPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const workspaceId = user.memberships[0]?.workspaceId;
  if (!workspaceId) redirect("/onboarding");

  // Fetch user's GitHub repos
  let githubRepos: Repo[] = [];
  let loadError = true;
  const token = readToken(user.githubToken, user.githubId);
  if (token) {
    try {
      const res = await fetch(
        "https://api.github.com/user/repos?sort=updated&per_page=50&type=all",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github.v3+json",
          },
          cache: "no-store",
        },
      );
      if (res.ok) {
        const data: Repo[] = await res.json();
        githubRepos = data.map(({ id, name, full_name, private: isPrivate, default_branch, description, language }) =>
          ({ id, name, full_name, private: isPrivate, default_branch, description, language }));
        loadError = false;
      }
    } catch (e) {
      console.error("GitHub fetch error:", e);
    }
  }

  // Already connected repo IDs
  const connected = await db.repository.findMany({
    where: { workspaceId },
    select: { githubRepoId: true },
  });
  const connectedIds = new Set(connected.map((r) => r.githubRepoId));

  return (
    <RepoConnectClient
      repos={githubRepos}
      loadError={loadError}
      connectedIds={[...connectedIds]}
      workspaceId={workspaceId}
    />
  );
}
