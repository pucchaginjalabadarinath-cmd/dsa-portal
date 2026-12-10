import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { getFlags, updateFlagStatus } from "../api/client";
import ScoreBadge from "../components/ScoreBadge";

export default function FlaggedStudents() {
  const [searchParams] = useSearchParams();
  const questionId = searchParams.get("questionId");
  const [flags, setFlags] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!questionId) {
      setLoading(false);
      return;
    }
    getFlags(questionId)
      .then(setFlags)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [questionId]);

  async function handleStatus(flagId, status) {
    const updated = await updateFlagStatus(flagId, status);
    setFlags((prev) => prev.map((f) => (f.id === flagId ? updated : f)));
  }

  if (!questionId) {
    return (
      <div className="max-w-xl mx-auto mt-16 text-center text-slate-500">
        <p>Open a question from its assignment page, then click "View Flagged Students" to land here scoped to that question.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto mt-10 px-4">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Flagged Students</h1>
      {loading && <p className="text-slate-500">Loading…</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div className="space-y-3">
        {flags.map((f) => (
          <div key={f.id} className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-slate-800">{f.student_name}</h2>
                <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                  f.status === "pending" ? "bg-amber-50 text-amber-600"
                  : f.status === "reviewed" ? "bg-green-50 text-green-600"
                  : "bg-slate-100 text-slate-500"
                }`}>{f.status}</span>
              </div>
              {f.top_matched_peer_name && (
                <p className="text-sm text-slate-500">Top match: {f.top_matched_peer_name}</p>
              )}
            </div>
            <ScoreBadge
              peerPct={f.peer_weight_pct}
              aiRefPct={f.ai_ref_weight_pct}
              perplexityPct={f.perplexity_weight_pct}
              total={f.total_score}
            />
            <div className="flex flex-col gap-1">
              <button
                onClick={() => navigate(`/professor/flags/diff?flagId=${f.id}&against=${f.top_matched_peer_id ? "peer" : "reference"}`)}
                className="text-xs font-medium text-brand-600 hover:underline text-left"
              >
                View diff
              </button>
              <button onClick={() => handleStatus(f.id, "reviewed")} className="text-xs text-green-600 hover:underline text-left">
                Mark reviewed
              </button>
              <button onClick={() => handleStatus(f.id, "dismissed")} className="text-xs text-slate-400 hover:underline text-left">
                Dismiss
              </button>
            </div>
          </div>
        ))}
        {!loading && flags.length === 0 && (
          <p className="text-slate-400 text-sm">No flags yet — run analysis on this question first.</p>
        )}
      </div>
    </div>
  );
}
