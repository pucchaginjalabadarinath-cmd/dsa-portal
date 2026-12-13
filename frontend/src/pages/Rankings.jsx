import { useQuery } from "@tanstack/react-query";
import { getRankings } from "../api/client";

export default function Rankings() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["rankings"],
    queryFn: getRankings,
  });

  if (isLoading) return <p className="text-sm text-[#52525B]">Loading rankings…</p>;
  if (error) return <p className="text-sm text-[#BE123C]">{error.message}</p>;

  const leaderboard = data?.leaderboard || [];
  const me = leaderboard.find((r) => r.user_id === data?.current_user_id);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div>
        <div className="font-mono text-xs uppercase text-[#52525B]">COURSE // LEADERBOARD</div>
        <h1 className="text-2xl font-bold text-[#09090B]">Rankings</h1>
      </div>

      {me && (
        <div className="bg-[#18181B] text-white rounded-[4px] p-4 flex items-center justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase text-[#EA580C]">Your Position</div>
            <div className="text-lg font-bold">
              Rank #{me.rank} — {me.name}
            </div>
          </div>
          <div className="font-mono text-sm">
            {me.total_points} pts · {me.questions_solved} solved
          </div>
        </div>
      )}

      <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D4D4D8] bg-[#FAFAF8] font-mono text-[11px] uppercase text-[#52525B]">
              <th className="py-3 px-4">Rank</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4 text-right">Solved</th>
              <th className="py-3 px-4 text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4D4D8] text-sm">
            {leaderboard.map((row) => {
              const isMe = row.user_id === data?.current_user_id;
              return (
                <tr key={row.user_id} className={isMe ? "bg-orange-50/60" : "hover:bg-[#FAFAF8]"}>
                  <td className="py-3 px-4 font-mono font-bold text-[#09090B]">#{row.rank}</td>
                  <td className="py-3 px-4 font-semibold text-[#09090B]">{row.name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#52525B]">{row.email}</td>
                  <td className="py-3 px-4 font-mono text-xs text-right">{row.questions_solved}</td>
                  <td className="py-3 px-4 font-mono font-bold text-right text-[#EA580C]">
                    {row.total_points}
                  </td>
                </tr>
              );
            })}
            {leaderboard.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-[#52525B]">
                  No student rankings yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
