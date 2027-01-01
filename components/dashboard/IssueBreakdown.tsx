import s from "@/app/workspace.module.css";

const levels = [
  ["Critical", "#fc908d"], ["High", "#edbb73"], ["Medium", "#c2b6f6"],
  ["Low", "#9ac7e7"], ["Info", "#b4f6ce"],
];

export function IssueBreakdown({ stats }: { stats: { severity: string; _count: number }[] }) {
  const total = stats.reduce((sum, item) => sum + item._count, 0);
  return (
    <div className={s.breakdown}>
      {levels.map(([label, color]) => {
        const count = stats.find(item => item.severity === label.toUpperCase())?._count ?? 0;
        return (
          <div key={label}>
            <span>{label}</span>
            <div><span style={{ background: color, width: total ? count / total * 100 + "%" : 0 }} /></div>
            <span>{count}</span>
          </div>
        );
      })}
      <p>{total ? "Share of all findings" : "No findings recorded"} · 30 days</p>
    </div>
  );
}
