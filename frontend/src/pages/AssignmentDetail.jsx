import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getQuestions, getStoredUser } from "../api/client";

// Glue page not explicitly named in ISSUES.md, added because HANDOFF.md's
// page list has nowhere for "click an assignment -> see its questions" to
// live. Kept intentionally thin: it just lists questions and links onward
// to QuestionDetail, which does the real work (submission / analysis).
export default function AssignmentDetail() {
  const { assignmentId } = useParams();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const user = getStoredUser();
  const isStaff = user?.role === "professor" || user?.role === "ta";

  useEffect(() => {
    getQuestions(assignmentId)
      .then(setQuestions)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [assignmentId]);

  return (
    <div className="max-w-2xl mx-auto mt-10 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Questions</h1>
        {isStaff && (
          <Link to="/professor/assignments/new" className="text-sm text-brand-600 font-medium">
            + Add another assignment
          </Link>
        )}
      </div>
      {loading && <p className="text-slate-500">Loading…</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div className="space-y-3">
        {questions.map((q) => (
          <Link
            key={q.id}
            to={`/assignments/${assignmentId}/questions/${q.id}`}
            className="block bg-white border border-slate-200 rounded-lg p-4 hover:border-brand-400 transition"
          >
            <h2 className="font-semibold text-slate-800">Q{q.number}</h2>
            <p className="text-sm text-slate-500 line-clamp-2">{q.description}</p>
          </Link>
        ))}
        {!loading && questions.length === 0 && (
          <p className="text-slate-400 text-sm">No questions on this assignment yet.</p>
        )}
      </div>
    </div>
  );
}
