import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getQuestions, getAssignment, getStoredUser } from "../api/client";

export default function AssignmentDetail() {
  const { assignmentId } = useParams();
  const user = getStoredUser();
  const isStaff = user?.role === "professor" || user?.role === "ta";

  const { data: assignment } = useQuery({
    queryKey: ["assignment", assignmentId],
    queryFn: () => getAssignment(assignmentId),
  });

  const { data: questions = [], isLoading, error } = useQuery({
    queryKey: ["questions", assignmentId],
    queryFn: () => getQuestions(assignmentId),
  });

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <div className="font-mono text-xs uppercase text-[#52525B]">
            ASSIGNMENT #{assignmentId}
          </div>
          <h1 className="text-2xl font-bold text-[#09090B]">
            {assignment?.title || "Questions"}
          </h1>
        </div>
        {isStaff && (
          <Link
            to="/professor/assignments/new"
            className="px-3.5 py-2 rounded-[4px] bg-[#18181B] text-white text-xs font-medium hover:bg-[#09090B]"
          >
            + Add question
          </Link>
        )}
      </div>

      {isLoading && <p className="text-sm text-[#52525B]">Loading…</p>}
      {error && <p className="text-sm text-[#BE123C]">{error.message}</p>}

      <div className="space-y-3">
        {questions.map((q) => (
          <Link
            key={q.id}
            to={`/assignments/${assignmentId}/questions/${q.id}`}
            className="block bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4 hover:border-[#EA580C] transition"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-bold text-[#09090B]">Q{q.number}</h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded-[4px] border border-[#D4D4D8] bg-[#FAFAF8] text-[#09090B]">
                {q.max_points ?? 100} pts
              </span>
            </div>
            <p className="text-sm text-[#52525B] line-clamp-2 mb-2">{q.description}</p>
            {q.sections && q.sections.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {q.sections.map((s, idx) => (
                  <span
                    key={idx}
                    className="font-mono text-[11px] px-2 py-0.5 rounded-[4px] border border-[#D4D4D8] bg-[#FAFAF8] text-[#52525B]"
                  >
                    {s.name}: {s.points}
                  </span>
                ))}
              </div>
            )}
          </Link>
        ))}
        {!isLoading && questions.length === 0 && (
          <p className="text-sm text-[#52525B]">No questions on this assignment yet.</p>
        )}
      </div>
    </div>
  );
}
