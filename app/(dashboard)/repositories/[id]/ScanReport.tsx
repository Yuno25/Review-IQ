import Link from "next/link";
import type { RepositoryReview } from "@prisma/client";
import { effectiveScanStatus } from "@/lib/review-history";
import { savedReport } from "@/lib/review-output";
import { Finding, Score } from "../../WorkspaceUI";
import s from "@/app/workspace.module.css";

const categories = {
  security: "Security", performance: "Performance", maintainability: "Maintainability",
  testCoverage: "Test coverage", documentation: "Documentation",
} as const;


export function ScanReport({ scan, previous }: {
  scan: RepositoryReview;
  previous: RepositoryReview | null;
}) {
  const status = effectiveScanStatus(scan);
  const result = savedReport.safeParse(scan.result).data;
  const prior = savedReport.safeParse(previous?.result).data;
  const comparable = previous && previous.model === scan.model &&
    previous.promptVersion === scan.promptVersion &&
    JSON.stringify(previous.sampledFiles) === JSON.stringify(scan.sampledFiles);
  const info = <section className={s.panel}>
    <div className={s.row}>
      <h2>Scan details</h2>
      <small>{scan.createdAt.toISOString().slice(0, 19).replace("T", " ")} UTC</small>
    </div>
    <div className={s.tags}>
      <span>{status.replace("_", " ").toLowerCase()}</span>
      {scan.commitSha && <span title={scan.commitSha}>Commit {scan.commitSha.slice(0, 8)}</span>}
      <span>{scan.model}</span><span>Prompt {scan.promptVersion}</span>
      {scan.durationMs !== null && <span>{(scan.durationMs / 1000).toFixed(1)}s elapsed</span>}
      {scan.tokensUsed !== null && <span>{scan.tokensUsed.toLocaleString("en-US")} tokens</span>}
    </div>
    {!!scan.sampledFiles.length && <details className={s.caption}>
      <summary>Sampled files ({scan.sampledFiles.length})</summary>
      {scan.sampledFiles.map(path => <p key={path}><code>{path}</code></p>)}
    </details>}
  </section>;
  if (!result) return <>{info}<p className={s.notice}>
    {status === "FAILED" ? "This scan failed. Retry to create a new scan."
      : status === "COMPLETED" ? "This saved report could not be read."
      : "This scan has not finished. Refresh to check its status."}
  </p></>;
  const delta = prior ? result.overallScore - prior.overallScore : 0;
  return <>
    {info}
    <section className={s.panel}>
      <div className={s.reportTop}>
        <Score value={result.overallScore} />
        <div className={s.grow}><small>Grade {result.healthGrade}</small><h2>Review summary</h2><p>{result.summary}</p></div>
      </div>
      <div className={s.tags}>
        <span>{result.stats.totalFiles} eligible files</span><span>{result.stats.totalLines} sampled lines</span>
        {Object.entries(result.stats.languages).map(([name, count]) => <span key={name}>{name} · {count}</span>)}
      </div>
    </section>
    <section className={s.panel}>
      <div className={s.row}>
        <h2>Category scores</h2>
        {prior && previous && <Link href={`/repositories/${scan.repositoryId}?scan=${previous.id}`}>
          Previous scan · {prior.overallScore} → {result.overallScore} ({delta > 0 ? "+" : ""}{delta} points) ↗
        </Link>}
      </div>
      {prior && !comparable && <p className={s.caption}>Model, prompt or sampled paths changed. Compare these estimates with care.</p>}
      <p className={s.caption}>Scores are estimates from the sample. Test coverage has not been measured.</p>
      {Object.entries(categories).map(([key, label]) => {
        const item = result.categories[key as keyof typeof categories];
        return <div className={s.listItem} key={key}>
          <div className={s.grow}><strong>{label}</strong><p>{item.summary}</p></div>
          <div className={s.gauge}>{prior && <>{prior.categories[key as keyof typeof categories].score} → </>}{item.score}/100<progress aria-label={label} max={100} value={item.score} /></div>
        </div>;
      })}
    </section>
    <section className={s.panel}>
      <h2>Findings · {result.criticalIssues.length}</h2>
      {!result.criticalIssues.length && <p className={s.empty}>No issues flagged in the sample.</p>}
      {result.criticalIssues.map((issue, i) => <Finding key={i} issue={issue} />)}
    </section>
    <div className={s.columns}>
      {(["strengths", "recommendations"] as const).map(key => (
        <section className={s.panel} key={key}>
          <h2>{key === "strengths" ? "Strengths" : "Recommendations"}</h2>
          <ul className={s.points}>{result[key].map((text, i) => <li key={i}>{text}</li>)}</ul>
        </section>
      ))}
    </div>
  </>;
}
