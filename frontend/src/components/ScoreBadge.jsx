// Dumb/stateless presentational component — all data fetching happens in
// the page that uses it (ISSUES.md #18).
export default function ScoreBadge({ peerPct, aiRefPct, perplexityPct, total }) {
  const bars = [
    { label: "Peer similarity", pct: peerPct, color: "bg-rose-500" },
    { label: "AI reference match", pct: aiRefPct, color: "bg-amber-500" },
    { label: "Perplexity signal", pct: perplexityPct, color: "bg-indigo-500" },
  ];

  return (
    <div className="w-56">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-slate-500">Flag score</span>
        <span className="text-sm font-bold text-slate-800">{(total * 100).toFixed(1)}%</span>
      </div>
      <div className="flex h-2 w-full rounded-full overflow-hidden bg-slate-100">
        {bars.map((b) => (
          <div key={b.label} className={b.color} style={{ width: `${Math.max(b.pct, 0)}%` }} title={`${b.label}: ${b.pct.toFixed(1)}%`} />
        ))}
      </div>
      <div className="flex gap-3 mt-1 text-[10px] text-slate-400">
        {bars.map((b) => (
          <span key={b.label}>{b.label.split(" ")[0]} {b.pct.toFixed(0)}%</span>
        ))}
      </div>
    </div>
  );
}
