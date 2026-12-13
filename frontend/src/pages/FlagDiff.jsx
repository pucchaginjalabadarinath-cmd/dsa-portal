import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { getDiff, investigateFlag } from "../api/client";

export default function FlagDiff() {
  const [searchParams, setSearchParams] = useSearchParams();
  const flagId = searchParams.get("flagId");
  const against = searchParams.get("against") || "peer";
  const [diff, setDiff] = useState(null);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [investigating, setInvestigating] = useState(false);
  const [investigateError, setInvestigateError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!flagId) return;
    setError(null);
    setDiff(null);
    setReport(null);
    setInvestigateError(null);
    getDiff(flagId, against)
      .then((data) => {
        setDiff(data);
        if (data?.ai_investigation_report) {
          try {
            setReport(JSON.parse(data.ai_investigation_report));
          } catch {
            // ignore malformed cached JSON
          }
        }
      })
      .catch((e) => setError(e.message));
  }, [flagId, against]);

  async function handleInvestigate() {
    if (!flagId) return;
    setInvestigating(true);
    setInvestigateError(null);
    try {
      const res = await investigateFlag(flagId);
      setReport(res);
    } catch (e) {
      setInvestigateError(e.message);
    } finally {
      setInvestigating(false);
    }
  }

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-xs uppercase text-[#52525B]">CODE DIFF // AUDIT</div>
          <h1 className="text-xl font-bold text-[#09090B]">Matched code regions</h1>
          {diff && (
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <p className="font-mono text-xs text-[#52525B]">
                Similarity score: {(diff.score * 100).toFixed(1)}%
              </p>
              {diff.flag_reason === "SHARED_DEVICE" && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#EA580C] text-white font-mono text-[10px] font-semibold uppercase tracking-wider">
                  SHARED_DEVICE
                </span>
              )}
              {diff.forensic_metadata && (
                <span className="font-mono text-xs text-[#09090B] bg-[#F4F4F0] border border-[#D4D4D8] px-2 py-0.5 rounded-[4px]">
                  {diff.forensic_metadata}
                </span>
              )}
            </div>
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

      {diff && (
        <div className="bg-[#F4F4F0] border border-[#D4D4D8] rounded-[4px] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
                GEMINI 3.5 FLASH-LITE // FORENSIC BRIEF
              </div>
              <h2 className="text-base font-bold text-[#09090B]">
                AI Investigation Assistant
              </h2>
            </div>
            {!report && (
              <button
                onClick={handleInvestigate}
                disabled={investigating}
                className="px-3 py-1.5 rounded-[4px] bg-[#EA580C] text-white font-mono text-xs font-medium hover:bg-[#C2410C] disabled:opacity-50"
              >
                {investigating ? "Generating Brief..." : "Generate Forensic Brief"}
              </button>
            )}
          </div>

          {investigateError && (
            <p className="text-xs font-mono text-[#BE123C]">{investigateError}</p>
          )}

          {report && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-white border border-[#D4D4D8] rounded-[4px] p-3 md:col-span-2">
                <div className="font-mono text-[10px] uppercase text-[#52525B] mb-1">
                  01 // Evidence Summary
                </div>
                <p className="text-xs text-[#09090B] leading-relaxed">
                  {report.evidence_summary}
                </p>
              </div>
              <div className="bg-white border border-[#D4D4D8] rounded-[4px] p-3">
                <div className="font-mono text-[10px] uppercase text-[#52525B] mb-1">
                  02 // Matching Patterns
                </div>
                <ul className="list-disc list-inside text-xs text-[#09090B] space-y-1">
                  {(report.matching_patterns || []).map((pat, i) => (
                    <li key={i} className="font-mono text-[11px]">{pat}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-[#D4D4D8] rounded-[4px] p-3">
                <div className="font-mono text-[10px] uppercase text-[#52525B] mb-1">
                  03 // Renaming vs Logic
                </div>
                <p className="text-xs text-[#09090B] leading-relaxed">
                  {report.renaming_vs_logic}
                </p>
              </div>
              <div className="bg-white border border-[#D4D4D8] rounded-[4px] p-3">
                <div className="font-mono text-[10px] uppercase text-[#52525B] mb-1">
                  04 // Boilerplate Caveat
                </div>
                <p className="text-xs text-[#09090B] leading-relaxed">
                  {report.boilerplate_caveat}
                </p>
              </div>
              <div className="bg-white border border-[#EA580C] rounded-[4px] p-3">
                <div className="font-mono text-[10px] uppercase text-[#EA580C] mb-1">
                  05 // Suggested 10s Viva Question
                </div>
                <p className="text-xs font-medium text-[#09090B] leading-relaxed">
                  {report.suggested_viva_question}
                </p>
              </div>
            </div>
          )}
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