"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, GitPullRequest, FolderGit2, Users, CreditCard, Settings, LogOut, Menu, X } from "lucide-react";
import s from "@/app/workspace.module.css";

const groups = [
  ["Overview", [
    ["Dashboard", "/dashboard", LayoutDashboard],
    ["Repositories", "/repositories", FolderGit2],
    ["Reviews", "/reviews", GitPullRequest],
  ]],
  ["Workspace", [
    ["Team", "/team", Users],
    ["Billing", "/billing", CreditCard],
    ["Settings", "/settings", Settings],
  ]],
] as const;

interface Props {
  user: { name: string | null; username: string; avatarUrl: string | null };
  usage: { reviewsCount: number; reviewLimit: number };
}

export function Sidebar({ user, usage }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { reviewsCount, reviewLimit } = usage;
  return (
    <aside className={s.sidebar} onKeyDown={event => {
      if (event.key === "Escape") setOpen(false);
    }}>
      <div className={s.sideTop}>
        <Link href="/" className={s.logo}>ReviewIQ</Link>
        <button className={s.menu} aria-label="Workspace menu" aria-controls="workspace-nav"
          aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <div id="workspace-nav" className={s.navigation} data-open={open}>
        <nav aria-label="Workspace">
          {groups.map(([name, links]) => (
            <div key={name}>
              <small>{name}</small>
              {links.map(([label, href, Icon]) => (
                <Link key={href} href={href} onClick={() => setOpen(false)}
                  aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}>
                  <Icon size={17} />{label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className={s.quota}>
          <div>Monthly reviews <span>{reviewsCount} / {reviewLimit}</span></div>
          <progress aria-label="Monthly reviews used" value={reviewsCount} max={Math.max(1, reviewLimit)} />
          {reviewLimit > 0 && reviewsCount >= reviewLimit * .8 &&
            <p>{reviewsCount >= reviewLimit ? "Monthly limit reached" : "Approaching monthly limit"}</p>}
        </div>
        <div className={s.account}>
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatarUrl} alt="" width={34} height={34} />
          ) : <b>{user.username[0]?.toUpperCase()}</b>}
          <span>{user.name || user.username}<br /><span>@{user.username}</span></span>
          <a href="/api/auth/logout" aria-label="Sign out" title="Sign out"><LogOut size={17} /></a>
        </div>
      </div>
    </aside>
  );
}
