import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getStudentStats, getStoredUser } from "../api/client";

export default function StudentStats() {
  const [axis, setAxis] = useState("by_date");
  const user = getStoredUser();
  const { data, isLoading, error } = useQuery({
    queryKey: ["studentStats", user?.id],
    queryFn: getStudentStats,
    enabled: Boolean(user?.id),
  });

  if (isLoading) return <p className="text-sm text-[#52525B]">Loading statistics…</p>;
  if (error) return <p className="text-sm text-[#BE123C]">{error.message}</p>;

  const series = axis === "by_date" ? data?.by_date || [] : data?.by_assignment || [];
  const maxVal = Math.max(1, ...series.map((d) => d.solved));

  // SVG coordinate space
  const left = 48;
  const right = 572;
  const top = 28;
  const bottom = 172;
  const plotW = right - left;
  const plotH = bottom - top;

  const points = series.map((item, idx) => {
    const x =
      series.length === 1
        ? left + plotW / 2
        : left + (idx / (series.length - 1)) * plotW;
    const y = bottom - (item.solved / maxVal) * plotH;
    const label = axis === "by_date" ? item.date.slice(5) : item.title.slice(0, 12);
    return { x, y, solved: item.solved, label };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints =
    points.length > 1
      ? `${points[0].x},${bottom} ${polylinePoints} ${points[points.length - 1].x},${bottom}`
      : "";

  const yTicks = Array.from(new Set([0, Math.ceil(maxVal / 2), maxVal]));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <div className="font-mono text-xs uppercase text-[#52525B]">STUDENT // ANALYTICS</div>
        <h1 className="text-2xl font-bold text-[#09090B]">Statistics</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4">
          <div className="font-mono text-[11px] uppercase text-[#52525B]">Total Solved</div>
          <div className="text-2xl font-bold font-mono text-[#09090B] mt-1">
            {data.total_solved}
          </div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4">
          <div className="font-mono text-[11px] uppercase text-[#52525B]">Total Questions</div>
          <div className="text-2xl font-bold font-mono text-[#09090B] mt-1">
            {data.total_questions}
          </div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4">
          <div className="font-mono text-[11px] uppercase text-[#52525B]">On-Time Rate</div>
          <div className="text-2xl font-bold font-mono text-[#0F766E] mt-1">
            {data.on_time_rate}%
          </div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4">
          <div className="font-mono text-[11px] uppercase text-[#52525B]">Total Points</div>
          <div className="text-2xl font-bold font-mono text-[#EA580C] mt-1">
            {data.total_points}
          </div>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="font-mono text-xs uppercase text-[#52525B]">
            Questions Solved ({axis === "by_date" ? "By Date" : "By Assignment"})
          </div>
          <div className="flex gap-2 font-mono text-xs">
            <button
              onClick={() => setAxis("by_date")}
              className={`px-3 py-1 rounded-[4px] ${
                axis === "by_date"
                  ? "bg-[#18181B] text-white"
                  : "border border-[#D4D4D8] bg-[#FAFAF8] text-[#52525B]"
              }`}
            >
              By Date
            </button>
            <button
              onClick={() => setAxis("by_assignment")}
              className={`px-3 py-1 rounded-[4px] ${
                axis === "by_assignment"
                  ? "bg-[#18181B] text-white"
                  : "border border-[#D4D4D8] bg-[#FAFAF8] text-[#52525B]"
              }`}
            >
              By Assignment
            </button>
          </div>
        </div>

        {series.length === 0 ? (
          <p className="text-sm text-[#52525B]">No submissions recorded yet.</p>
        ) : (
          <svg viewBox="0 0 600 215" className="w-full h-56 overflow-visible">
            <defs>
              <linearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EA580C" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#EA580C" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal dashed gridlines & Y-axis labels */}
            {yTicks.map((val) => {
              const y = bottom - (val / maxVal) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={left - 8}
                    y1={y}
                    x2={right + 8}
                    y2={y}
                    stroke="#E4E4E7"
                    strokeDasharray={val === 0 ? undefined : "3 3"}
                    strokeWidth="1"
                  />
                  <text
                    x={left - 14}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="#71717A"
                    fontFamily="IBM Plex Mono"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Subtle area fill under line */}
            {points.length > 1 && <polygon points={areaPoints} fill="url(#lineAreaGrad)" />}

            {/* Connecting line */}
            {points.length > 1 && (
              <polyline
                fill="none"
                stroke="#EA580C"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylinePoints}
              />
            )}

            {/* Plotted points + value badges + X-axis labels */}
            {points.map((p, idx) => (
              <g key={idx}>
                <line
                  x1={p.x}
                  y1={p.y}
                  x2={p.x}
                  y2={bottom}
                  stroke="#E4E4E7"
                  strokeDasharray="2 2"
                  strokeWidth="1"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="5"
                  fill="#FFFFFF"
                  stroke="#EA580C"
                  strokeWidth="2.5"
                />
                <circle cx={p.x} cy={p.y} r="2" fill="#09090B" />
                <text
                  x={p.x}
                  y={p.y - 11}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#09090B"
                  fontFamily="IBM Plex Mono"
                >
                  {p.solved}
                </text>
                <text
                  x={p.x}
                  y={194}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#52525B"
                  fontFamily="IBM Plex Mono"
                >
                  {p.label}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}