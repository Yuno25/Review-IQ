"use client";

import { useState } from "react";
import { Play, RefreshCw, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import s from "@/app/workspace.module.css";

export function RepoReviewClient({ repositoryId, hasReport }: { repositoryId: string; hasReport: boolean }) {
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const router = useRouter();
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
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Could not start review (HTTP ${res.status}).`);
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
          if (event.done && event.scanId) {
            router.replace(`/repositories/${repositoryId}?scan=${event.scanId}`);
            router.refresh();
            return;
          }
        }
      }
    } catch (err) {
      router.refresh();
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
          <p>The AI engine samples up to eight source files. Excerpts go to an external AI service. Reports are saved in workspace Reviews.</p>
        </div>
        <button className={s.primary} onClick={startReview} disabled={running}>
          {running ? <ScanLine size={17} /> : hasReport || error ? <RefreshCw size={17} /> : <Play size={17} />}
          {running ? "Reviewing…" : error ? "Retry review" : hasReport ? "Run again" : "Run AI review"}
        </button>
      </section>
      {error && <p className={s.notice} role="alert">{error}{hasReport && " Showing the previous report."}</p>}
      {running && <section className={s.panel} role="log">
        <small>AI engine / Progress</small>
        <div className={s.logs}>{logs.map((line, i) => <p key={i}>{line}</p>)}</div>
      </section>}
    </>
  );
}
