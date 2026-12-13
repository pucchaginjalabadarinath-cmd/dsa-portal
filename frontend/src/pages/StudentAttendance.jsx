import { useQuery } from "@tanstack/react-query";
import { getStudentAttendance } from "../api/client";

export default function StudentAttendance() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["studentAttendance"],
    queryFn: getStudentAttendance,
  });

  if (isLoading) return <p className="text-sm text-[#52525B]">Loading attendance…</p>;
  if (error) return <p className="text-sm text-[#BE123C]">{error.message}</p>;

  const pct = data?.attendance_percentage ?? 0;
  const pctColor = pct >= 75 ? "text-[#0F766E]" : "text-[#BE123C]";

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-end justify-between bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-6">
        <div>
          <div className="font-mono text-xs uppercase text-[#52525B]">STUDENT // LEDGER</div>
          <h1 className="text-2xl font-bold text-[#09090B]">Attendance</h1>
          <p className="text-xs font-mono text-[#52525B] mt-1">
            {data.present_count} of {data.total_assignments} assignments submitted on time
          </p>
        </div>
        <div className={`text-4xl font-bold font-mono ${pctColor}`}>{pct}%</div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D4D4D8] bg-[#FAFAF8] font-mono text-[11px] uppercase text-[#52525B]">
              <th className="py-3 px-4">Assignment</th>
              <th className="py-3 px-4">Deadline</th>
              <th className="py-3 px-4">Progress</th>
              <th className="py-3 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4D4D8] text-sm">
            {(data?.records || []).map((rec) => (
              <tr key={rec.assignment_id} className="hover:bg-[#FAFAF8]">
                <td className="py-3 px-4 font-semibold text-[#09090B]">{rec.title}</td>
                <td className="py-3 px-4 font-mono text-xs text-[#52525B]">
                  {new Date(rec.deadline).toLocaleString()}
                </td>
                <td className="py-3 px-4 font-mono text-xs text-[#52525B]">
                  {rec.submitted_count}/{rec.total_questions}
                </td>
                <td className="py-3 px-4 text-right">
                  <span
                    className={`font-mono text-[11px] uppercase px-2 py-0.5 rounded-[4px] border ${
                      rec.status === "PRESENT"
                        ? "border-[#0F766E] text-[#0F766E] bg-teal-50"
                        : rec.status === "LATE"
                        ? "border-[#B45309] text-[#B45309] bg-amber-50"
                        : "border-[#BE123C] text-[#BE123C] bg-rose-50"
                    }`}
                  >
                    {rec.status}
                  </span>
                </td>
              </tr>
            ))}
            {(data?.records || []).length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-sm text-[#52525B]">
                  No assignments yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
