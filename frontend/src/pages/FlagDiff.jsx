import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { getDiff } from "../api/client";

export default function FlagDiff() {
  const [searchParams, setSearchParams] = useSearchParams();
  const flagId = searchParams.get("flagId");
  const against = searchParams.get("against") || "peer";
  const [diff, setDiff] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!flagId) return;
    setError(null);
    setDiff(null);
    getDiff(flagId, against)
      .then(setDiff)
      .catch((e) => setError(e.message));
  }, [flagId, against]);

  function isHighlighted(lineNumber, regions) {
    return regions.some((r) => lineNumber >= r.start_line && lineNumber <= r.end_line);
  }

  function renderCode(code, regions) {
    const lines = code.split("\n");
    return (
      <pre className="bg-[#18181B] text-zinc-100 text-xs rounded-[4px] border border-[#D4D4D8] p-4 overflow-auto max-h-[70vh] font-mono">
        {lines.map((line, idx) => {
          const lineNumber = idx + 1;
          const hit = isHighlighted(lineNumber, regions);
          return (
            <div key={lineNumber} className={`flex ${hit ? "bg-[#EA580C]/25" : ""}`}>
              <span className="w-8 shrink-0 text-zinc-500 select-none">{lineNumber}</span>
              <span className="whitespace-pre-wrap">{line || " "}</span>
            </div>
          );
        })}
      </pre>
    );
  }

  if (!flagId) {
    return (
      <p className="text-sm text-[#52525B]">Open a diff from Flagged Queue.</p>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-xs uppercase text-[#52525B]">CODE DIFF // AUDIT</div>
          <h1 className="text-xl font-bold text-[#09090B]">Matched code regions</h1>
          {diff && (
            <p className="font-mono text-xs text-[#52525B]">
              Similarity score: {(diff.score * 100).toFixed(1)}%
            </p>
          )}
        </div>
        <div className="flex gap-2 text-xs font-mono">
          <button
            onClick={() => setSearchParams({ flagId, against: "peer" })}
            className={`px-3 py-1.5 rounded-[4px] font-medium ${
              against === "peer"
                ? "bg-[#18181B] text-white"
                : "bg-white border border-[#D4D4D8] text-[#52525B]"
            }`}
          >
            vs Peer
          </button>
          <button
            onClick={() => setSearchParams({ flagId, against: "reference" })}
            className={`px-3 py-1.5 rounded-[4px] font-medium ${
              against === "reference"
                ? "bg-[#18181B] text-white"
                : "bg-white border border-[#D4D4D8] text-[#52525B]"
            }`}
          >
            vs AI Reference
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-[#BE123C]">{error}</p>}
      {!error && !diff && <p className="text-sm text-[#52525B]">Loading…</p>}

      {diff && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <h2 className="font-mono text-xs uppercase text-[#52525B] mb-2">
              {diff.file_a_label}
            </h2>
            {renderCode(diff.file_a_code, diff.regions_a)}
          </div>
          <div>
            <h2 className="font-mono text-xs uppercase text-[#52525B] mb-2">
              {diff.file_b_label}
            </h2>
            {renderCode(diff.file_b_code, diff.regions_b)}
          </div>
        </div>
      )}

      <button
        onClick={() => navigate(-1)}
        className="text-sm text-[#EA580C] font-medium hover:underline"
      >
        ← Back
      </button>
    </div>
  );
}
