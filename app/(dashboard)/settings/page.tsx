import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Github, LogOut } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Identity, PageHeader } from "../WorkspaceUI";
import s from "@/app/workspace.module.css";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const membership = user.memberships[0];
  if (!membership) redirect("/onboarding");
  const { workspace, role } = membership;
  return (
    <div className={s.dashboard}>
      <PageHeader title="Settings" context={workspace.name} />
      <div className={s.columns}>
        <section className={s.panel}>
          <div className={s.row}><h2>Profile</h2><Github size={18} /></div>
          <div className={s.listItem}><Identity user={user} /></div>
          <dl className={s.fields}>
            <div><dt>Display name</dt><dd>{user.name || user.username}</dd></div>
            <div><dt>Email</dt><dd>{user.email || "Not shared by GitHub"}</dd></div>
          </dl>
          <a className={s.back} href="https://github.com/settings/profile">Edit on GitHub <ArrowUpRight size={15} /></a>
        </section>
        <section className={s.panel}>
          <h2>Workspace</h2>
          <dl className={s.fields}>
            <div><dt>Name</dt><dd>{workspace.name}</dd></div>
            <div><dt>Slug</dt><dd><code>{workspace.slug}</code></dd></div>
            <div><dt>Your role</dt><dd>{role.toLowerCase()}</dd></div>
          </dl>
          <Link className={s.back} href="/team">View team <ArrowUpRight size={15} /></Link>
        </section>
      </div>
      <section className={s.panel}>
        <h2>Notifications</h2>
        <p className={s.caption}>Notification preferences aren’t available yet.</p>
        <div className={s.tags}>
          {["Review completed", "Critical issues", "Weekly digest", "Usage warnings"].map(label => <span key={label}>{label}</span>)}
        </div>
      </section>
      <section className={s.panel}>
        <div className={s.row}>
          <div><h2>GitHub session</h2><p className={s.caption}>Signed in as @{user.username}</p></div>
          <a className={s.inline} href="/api/auth/logout"><LogOut size={16} /> Sign out</a>
        </div>
      </section>
      <section className={s.panel}>
        <h2>Workspace management</h2>
        <p className={s.caption}>Renaming and deleting workspaces aren’t available yet.</p>
      </section>
    </div>
  );
}
