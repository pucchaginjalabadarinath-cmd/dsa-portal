import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  getAssignments,
  getQuestions,
  getFlags,
  updateFlagStatus,
} from "../api/client";

const TABS = ["all", "pending", "reviewed", "dismissed"];

export default function Flags() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQid = searchParams.get("questionId") || "";
  const [assignmentId, setAssignmentId] = useState("");
  const [questionId, setQuestionId] = useState(initialQid);
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();

  const { data: assignments = [] } = useQuery({
    queryKey: ["assignments"],
    queryFn: getAssignments,
  });

  useEffect(() => {
    if (!assignmentId && assignments.length > 0) {
      setAssignmentId(String(assignments[assignments.length - 1].id));
    }
  }, [assignments, assignmentId]);

  const { data: questions = [] } = useQuery({
    queryKey: ["questions", assignmentId],
    queryFn: () => getQuestions(assignmentId),
    enabled: Boolean(assignmentId),
  });

  useEffect(() => {
    if (!questionId && questions.length > 0) {
      const latestQ = String(questions[questions.length - 1].id);
      setQuestionId(latestQ);
      setSearchParams({ questionId: latestQ }, { replace: true });
    }
  }, [questions, questionId, setSearchParams]);

  const {
    data: flags = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["flags", questionId],
    queryFn: () => getFlags(questionId),
    enabled: Boolean(questionId),
  });

  const selectedQuestion = questions.find((q) => String(q.id) === String(questionId));

  async function handleStatus(flagId, status) {
    await updateFlagStatus(flagId, status);
    await refetch();
  }

  const visibleFlags =
    filter === "all" ? flags : flags.filter((f) => f.status === filter);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-xs uppercase text-[#52525B]">FACULTY // AUDIT</div>
          <h1 className="text-2xl font-bold text-[#09090B]">Flagged Queue</h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#52525B] mb-1">
              Assignment
            </label>
            <select
              value={assignmentId}
              onChange={(e) => {
                setAssignmentId(e.target.value);
                setQuestionId("");
              }}
              className="border border-[#D4D4D8] rounded-[4px] px-3 py-1.5 text-sm bg-white"
            >
              {assignments.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#52525B] mb-1">
              Question
            </label>
            <select
              value={questionId}
              onChange={(e) => {
                setQuestionId(e.target.value);
                setSearchParams({ questionId: e.target.value });
              }}
              className="border border-[#D4D4D8] rounded-[4px] px-3 py-1.5 text-sm bg-white"
            >
              {questions.map((q) => (
                <option key={q.id} value={String(q.id)}>
                  Q{q.number}: {q.description.slice(0, 36)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {selectedQuestion?.scorer_status === "offline" && (
        <div className="border border-[#B45309] bg-amber-50 text-[#B45309] rounded-[4px] px-4 py-2.5 text-xs font-mono">
          SCORER_OFFLINE: Perplexity service was unreachable during the last analysis run (perplexity weight = 0%).
        </div>
      )}

      <div className="flex gap-2 border-b border-[#D4D4D8] pb-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-3 py-1 rounded-[4px] font-mono text-xs uppercase ${
              filter === t
                ? "bg-[#18181B] text-white"
                : "bg-white border border-[#D4D4D8] text-[#52525B] hover:text-[#09090B]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-[#52525B]">Loading flags…</p>}
      {error && <p className="text-sm text-[#BE123C]">{error.message}</p>}

      <div className="space-y-3">
        {visibleFlags.map((f) => (
          <div
            key={f.id}
            className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="min-w-[200px] flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-bold text-[#09090B]">{f.student_name}</h2>
                <span
                  className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-[4px] border ${
                    f.status === "pending"
                      ? "border-[#B45309] text-[#B45309] bg-amber-50"
                      : f.status === "reviewed"
                      ? "border-[#0F766E] text-[#0F766E] bg-teal-50"
                      : "border-[#D4D4D8] text-[#52525B] bg-[#FAFAF8]"
                  }`}
                >
                  {f.status}
                </span>
              </div>
              {f.top_matched_peer_name && (
                <p className="text-xs text-[#52525B] font-mono">
                  Top peer: {f.top_matched_peer_name}
                </p>
              )}
            </div>

            {/* Segmented score bar */}
            <div className="w-60">
              <div className="flex justify-between font-mono text-[11px] mb-1">
                <span className="font-bold text-[#09090B]">
                  Score: {(f.total_score * 100).toFixed(1)}%
                </span>
                <span className="text-[#52525B]">
                  P:{f.peer_weight_pct.toFixed(0)} / AI:{f.ai_ref_weight_pct.toFixed(0)} / PPL:{f.perplexity_weight_pct.toFixed(0)}
                </span>
              </div>
              <div className="h-2 w-full bg-[#F4F4F0] border border-[#D4D4D8] rounded-[4px] overflow-hidden flex">
                <div style={{ width: `${f.peer_weight_pct}%` }} className="bg-[#EA580C]" />
                <div style={{ width: `${f.ai_ref_weight_pct}%` }} className="bg-[#18181B]" />
                <div style={{ width: `${f.perplexity_weight_pct}%` }} className="bg-[#0F766E]" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  navigate(
                    `/professor/flags/diff?flagId=${f.id}&against=${
                      f.top_matched_peer_id ? "peer" : "reference"
                    }`
                  )
                }
                className="px-2.5 py-1 rounded-[4px] bg-[#18181B] text-white text-xs font-medium hover:bg-[#09090B]"
              >
                View Diff
              </button>
              <button
                onClick={() => handleStatus(f.id, "reviewed")}
                className="px-2.5 py-1 rounded-[4px] border border-[#0F766E] text-[#0F766E] text-xs font-medium hover:bg-teal-50"
              >
                Mark Reviewed
              </button>
              <button
                onClick={() => handleStatus(f.id, "dismissed")}
                className="px-2.5 py-1 rounded-[4px] border border-[#D4D4D8] text-[#52525B] text-xs font-medium hover:bg-[#FAFAF8]"
              >
                Dismiss
              </button>
            </div>
          </div>
        ))}
        {!isLoading && visibleFlags.length === 0 && (
          <p className="text-sm text-[#52525B]">
            No flags match this filter — run analysis on this question first.
          </p>
        )}
      </div>
    </div>
  );
}
