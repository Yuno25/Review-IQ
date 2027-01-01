"use client";

import { useState } from "react";
import { Play, RefreshCw, ScanLine } from "lucide-react";
import type { RepoReviewResult } from "@/lib/repo-review";
import { Finding, Score } from "../../WorkspaceUI";
import s from "@/app/workspace.module.css";

const categories = {
  security: "Security", performance: "Performance", maintainability: "Maintainability",
  testCoverage: "Test coverage", documentation: "Documentation",
} as const;

export function RepoReviewClient({ repositoryId }: { repositoryId: string }) {
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [result, setResult] = useState<RepoReviewResult | null>(null);
  const [error, setError] = useState("");

  async function startReview() {
    setRunning(true);
    setLogs([]);
    setError("");
    try {
      const res = await fetch("/api/repositories/review", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repositoryId }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Could not start the review.");
      if (!res.body) throw new Error("No response from the AI engine.");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) throw new Error("Connection closed before the report arrived. Try again.");
        buffer += value;
        const messages = buffer.split("\n\n");
        buffer = messages.pop() ?? "";
        for (const message of messages) {
          if (!message.startsWith("data: ")) continue;
          const event = JSON.parse(message.slice(6));
          if (event.error) throw new Error(event.error);
          if (event.progress) setLogs(prev => [...prev, event.progress]);
          if (event.done && event.result) {
            setResult(event.result);
            return;
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed. Please retry.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <section className={s.welcome}>
        <div className={s.grow}>
          <h2>{running ? "Analyzing source files…" : "Repository health"}</h2>
          <p>The AI engine samples up to eight source files. This report lasts until you leave the page.</p>
        </div>
        <button className={s.primary} onClick={startReview} disabled={running}>
          {running ? <ScanLine size={17} /> : result || error ? <RefreshCw size={17} /> : <Play size={17} />}
          {running ? "Reviewing…" : error ? "Retry review" : result ? "Run again" : "Run AI review"}
        </button>
      </section>
      {error && <p className={s.notice} role="alert">{error}{result && " Showing the previous report."}</p>}
      {running && <section className={s.panel} role="log">
        <small>AI engine / Progress</small>
        <div className={s.logs}>{logs.map((line, i) => <p key={i}>{line}</p>)}</div>
      </section>}
      {!result && !running && <section className={s.panel}>
        <h2>What the review covers</h2>
        <div className={s.tags}>{Object.values(categories).map(label => <span key={label}>{label}</span>)}</div>
        <p className={s.caption}>Selected code excerpts are sent to an external AI service. Check your project’s sharing policy before starting.</p>
      </section>}
      {result && !running && (
        <>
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
            <h2>Category scores</h2>
            <p className={s.caption}>Scores are estimates from the sample. Test coverage has not been measured.</p>
            {Object.entries(categories).map(([key, label]) => {
              const item = result.categories[key as keyof typeof categories];
              return <div className={s.listItem} key={key}>
                <div className={s.grow}><strong>{label}</strong><p>{item.summary}</p></div>
                <div className={s.gauge}>{item.score}/100<progress aria-label={label} max={100} value={item.score} /></div>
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
        </>
      )}
    </>
  );
}
