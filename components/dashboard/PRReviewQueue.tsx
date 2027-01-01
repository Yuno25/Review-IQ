"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GitPullRequest } from "lucide-react";
import s from "@/app/workspace.module.css";

type PR = { id: string; title: string; number: number; repository: { fullName: string } };

export function PRReviewQueue({ prs }: { prs: PR[] }) {
  const router = useRouter();
  const [running, setRunning] = useState("");
  const [error, setError] = useState("");

  async function review(id: string) {
    setRunning(id);
    setError("");
    try {
      const res = await fetch("/api/review", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pullRequestId: id }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Unable to start review.");
      if (!res.body) throw new Error("No review stream available.");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) throw new Error("The stream ended early. Check Recent reviews.");
        buffer += value;
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const event of events) {
          if (!event.startsWith("data: ")) continue;
          const result = JSON.parse(event.slice(6));
          if (result.error) throw new Error(result.error);
          if (result.done && result.reviewId) {
            router.push(`/reviews/${result.reviewId}`);
            return;
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed. Please retry.");
    } finally {
      setRunning("");
      router.refresh();
    }
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {!prs.length && <p className={s.empty}>No open pull requests waiting for a review.</p>}
      {prs.map(pr => (
        <div key={pr.id} className={s.reviewLink}>
          <GitPullRequest size={17} />
          <div><strong>{pr.title}</strong><p>{pr.repository.fullName} #{pr.number}</p></div>
          <button className={s.primary} disabled={!!running} onClick={() => review(pr.id)}>
            {running === pr.id ? "Reviewing…" : "Review"}
          </button>
        </div>
      ))}
    </>
  );
}
