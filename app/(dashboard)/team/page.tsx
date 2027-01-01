import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Identity, PageHeader } from "../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = user.memberships[0]?.workspace;
  if (!workspace) redirect("/onboarding");
  const members = await db.workspaceMember.findMany({
    where: { workspaceId: workspace.id },
    include: { user: { select: { name: true, username: true, avatarUrl: true } } },
    orderBy: { joinedAt: "asc" },
  });
  return (
    <div className={s.dashboard}>
      <PageHeader title="Team" context={workspace.name} />
      <section className={s.panel}>
        <div className={s.row}><h2>Workspace members</h2><small>{members.length} total</small></div>
        {members.map(member => (
          <div className={s.listItem} key={member.id}>
            <div className={s.grow}><Identity user={member.user} /></div>
            {member.userId === user.id && <small>You</small>}
            <span className={s.caption}>Joined {member.joinedAt.toLocaleDateString("en-US")}</span>
            <span className={s.status}>{member.role.toLowerCase()}</span>
          </div>
        ))}
      </section>
      <section className={s.panel}>
        <div className={s.row}><h2>Invite teammates</h2><UserPlus size={18} /></div>
        <p className={s.caption}>Invitations aren’t available yet. Only the members listed above have workspace access.</p>
      </section>
    </div>
  );
}
