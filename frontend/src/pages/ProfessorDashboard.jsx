import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAssignments } from "../api/client";

export default function ProfessorDashboard() {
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
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Assignments</h1>
        <Link to="/professor/assignments/new" className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-md">
          + New assignment
        </Link>
      </div>
      {loading && <p className="text-slate-500">Loading…</p>}
      {error && <p className="text-red-600 text-sm">{error}</p>}
      <div className="space-y-3">
        {assignments.map((a) => (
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
              <span className="text-xs font-medium text-slate-500">
                Due {new Date(a.deadline).toLocaleString()}
              </span>
            </div>
          </Link>
        ))}
        {!loading && assignments.length === 0 && (
          <p className="text-slate-400 text-sm">No assignments yet — create one to get started.</p>
        )}
      </div>
    </div>
  );
}
