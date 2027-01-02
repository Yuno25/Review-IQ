"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import s from "@/app/workspace.module.css";

type Day = { date: string; reviews: number; score: number | null; health: number | null };

export function DashboardCharts({ data }: { data: Day[] }) {
  const [metric, setMetric] = useState<"reviews" | "score" | "health">("reviews");
  const [days, setDays] = useState(14);
  const rows = data.slice(-days).map(d => ({
    ...d,
    health: d.health === null ? null : Math.round(d.health),
    score: d.score === null ? null : Math.round(d.score),
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
  }));
  const isScore = metric !== "reviews";
  return (
    <>
      <div className={s.row}>
        <h2>Review activity</h2>
        <select aria-label="Activity period" value={days} onChange={e => setDays(Number(e.target.value))}>
          {[7, 14, 30].map(n => <option key={n} value={n}>Last {n} days</option>)}
        </select>
      </div>
      <div className={s.tabs}>
        <button aria-pressed={!isScore} onClick={() => setMetric("reviews")}>Completed</button>
        <button aria-pressed={metric === "health"} onClick={() => setMetric("health")}>Repository health</button>
        <button aria-pressed={metric === "score"} onClick={() => setMetric("score")}>PR score</button>
      </div>
      {rows.some(d => isScore ? d[metric] !== null : d.reviews > 0) ? (
        <ResponsiveContainer width="100%" height={188}>
          <AreaChart data={rows} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
            <CartesianGrid stroke="#303433" strokeDasharray="3 5" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: "#a7aeab", fontSize: 11 }} tickLine={false} minTickGap={18} />
            <YAxis domain={isScore ? [0, 100] : [0, "auto"]} allowDecimals={false}
              tick={{ fill: "#a7aeab", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ backgroundColor: "#151716", borderColor: "#414644" }} />
            <Area connectNulls={isScore} type="linear" dataKey={metric} name={metric === "health" ? "Avg. scan score" : isScore ? "Avg. PR score" : "Reviews"}
              stroke="#aff3cc" strokeWidth={2} fill="#aff3cc" fillOpacity={0.08}
              dot={{ r: 2, fill: "#aff3cc" }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <p className={s.chartEmpty}>No {isScore ? "scores" : "completed reviews"} in the last {days} days.</p>
      )}
    </>
  );
}
