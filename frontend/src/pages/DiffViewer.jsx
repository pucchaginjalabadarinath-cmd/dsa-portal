import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { getDiff } from "../api/client";

// Most fiddly frontend file per FILE_WORKING_GUIDE.md. Uses the exact
// match_regions_json shape similarity_service.py emits (1-indexed
// {start_line, end_line} objects) — the backend's /flags/{id}/diff
// endpoint already reshapes it into regions_a/regions_b for us.
// A basic <pre> + highlighted <span> ranges, no heavy diff library.
export default function DiffViewer() {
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
      <pre className="bg-slate-900 text-slate-100 text-xs rounded-lg p-4 overflow-auto max-h-[70vh]">
        {lines.map((line, idx) => {
          const lineNumber = idx + 1;
          const hit = isHighlighted(lineNumber, regions);
          return (
            <div key={lineNumber} className={`flex ${hit ? "bg-amber-500/20" : ""}`}>
              <span className="w-8 shrink-0 text-slate-500 select-none">{lineNumber}</span>
              <span className="whitespace-pre-wrap">{line || " "}</span>
            </div>
          );
        })}
      </pre>
    );
  }

  if (!flagId) {
    return <p className="max-w-xl mx-auto mt-16 text-center text-slate-500">Open a diff from Flagged Students.</p>;
  }

  return (
    <div className="max-w-6xl mx-auto mt-10 px-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Matched code regions</h1>
          {diff && (
            <p className="text-sm text-slate-500">Similarity score: {(diff.score * 100).toFixed(1)}%</p>
          )}
        </div>
        <div className="flex gap-2 text-sm">
          <button
            onClick={() => setSearchParams({ flagId, against: "peer" })}
            className={`px-3 py-1 rounded-md font-medium ${against === "peer" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}
          >
            vs. Top peer
          </button>
          <button
            onClick={() => setSearchParams({ flagId, against: "reference" })}
            className={`px-3 py-1 rounded-md font-medium ${against === "reference" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}
          >
            vs. AI reference
          </button>
        </div>
      </div>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
      {!error && !diff && <p className="text-slate-500">Loading…</p>}
      {diff && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-600 mb-2">{diff.file_a_label}</h2>
            {renderCode(diff.file_a_code, diff.regions_a)}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-600 mb-2">{diff.file_b_label}</h2>
            {renderCode(diff.file_b_code, diff.regions_b)}
          </div>
        </div>
      )}
      <button onClick={() => navigate(-1)} className="inline-block mt-4 text-sm text-brand-600 font-medium">← Back</button>
    </div>
  );
}
