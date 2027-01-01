import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import s from "@/app/workspace.module.css";

export function PageHeader({ title, context, back, children }: {
  title: string; context: string; back?: string; children?: React.ReactNode;
}) {
  return (
    <header className={s.heading}>
      <div className={s.title}>
        {back && <Link href={back} className={s.back}><ArrowLeft size={15} />{back.slice(1)}</Link>}
        <small>{context}</small>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function Identity({ user }: {
  user: { name: string | null; username: string; avatarUrl: string | null };
}) {
  return (
    <div className={s.person}>
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatarUrl} width={40} height={40} alt="" />
      ) : <b>{user.username.charAt(0).toUpperCase()}</b>}
      <div><strong>{user.name || user.username}</strong><p>@{user.username}</p></div>
    </div>
  );
}

export function Finding({ issue }: { issue: {
  title: string; severity: string; category: string; description: string;
  filePath?: string | null; lineStart?: number | null; lineEnd?: number | null;
  suggestion?: string | null; codeSnippet?: string | null;
} }) {
  return (
    <article className={s.finding}>
      <div className={s.meta}>
        <span className={s.status} data-tone={issue.severity}>{issue.severity.toLowerCase()}</span>
        {issue.category.replaceAll("_", " ").toLowerCase()}
        {issue.filePath && <code>{issue.filePath}{issue.lineStart && `:${issue.lineStart}`}
          {issue.lineEnd && issue.lineEnd !== issue.lineStart && `–${issue.lineEnd}`}</code>}
      </div>
      <h3>{issue.title}</h3>
      <p>{issue.description}</p>
      {issue.codeSnippet && <pre>{issue.codeSnippet}</pre>}
      {issue.suggestion && <div className={s.suggestion}><small>Suggested fix</small>{issue.suggestion}</div>}
    </article>
  );
}

export function Score({ value }: { value: number | null }) {
  return <div className={s.score}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" />
      <circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={`${value ?? 0} 100`} />
    </svg>
    <strong>{value ?? "—"}</strong><span>out of 100</span>
  </div>;
}
