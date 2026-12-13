import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getAssignments } from "../api/client";

export default function StudentDashboard() {
  const { data: assignments = [], isLoading, error } = useQuery({
    queryKey: ["assignments"],
    queryFn: getAssignments,
  });

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="font-mono text-xs uppercase text-[#52525B]">STUDENT // WORKSPACE</div>
          <h1 className="text-2xl font-bold text-[#09090B]">Assignments</h1>
        </div>
      </div>

      {isLoading && <p className="text-sm text-[#52525B]">Loading assignments…</p>}
      {error && <p className="text-sm text-[#BE123C]">{error.message}</p>}

      {!isLoading && !error && (
        <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D4D4D8] bg-[#FAFAF8] font-mono text-[11px] uppercase text-[#52525B]">
                <th className="py-3 px-4">Assignment</th>
                <th className="py-3 px-4">Questions</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D4D8] text-sm">
              {assignments.map((a) => (
                <tr key={a.id} className="hover:bg-[#FAFAF8]">
                  <td className="py-3 px-4 font-semibold text-[#09090B]">{a.title}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#52525B]">
                    {a.question_count}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#52525B]">
                    {new Date(a.deadline).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      to={`/assignments/${a.id}`}
                      className="inline-block px-3 py-1 rounded-[4px] bg-[#18181B] text-white text-xs font-medium hover:bg-[#09090B]"
                    >
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
              {assignments.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-[#52525B]">
                    No assignments published yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
