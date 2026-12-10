import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAssignments } from "../api/client";

export default function StudentDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAssignments()
      .then(setAssignments)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto mt-10 px-4">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">My Assignments</h1>
      {loading && <p className="text-slate-500">Loading…</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div className="space-y-3">
        {assignments.map((a) => {
          const overdue = new Date(a.deadline) < new Date();
          return (
            <Link
              key={a.id}
              to={`/assignments/${a.id}`}
              className="block bg-white border border-slate-200 rounded-lg p-4 hover:border-brand-400 transition"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-semibold text-slate-800">{a.title}</h2>
                  <p className="text-sm text-slate-500">{a.question_count} question(s)</p>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${overdue ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}>
                  {overdue ? "Deadline passed" : `Due ${new Date(a.deadline).toLocaleString()}`}
                </span>
              </div>
            </Link>
          );
        })}
        {!loading && assignments.length === 0 && (
          <p className="text-slate-400 text-sm">No assignments yet.</p>
        )}
      </div>
    </div>
  );
}
