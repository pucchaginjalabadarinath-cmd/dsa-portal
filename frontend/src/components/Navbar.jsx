import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  BarChart2,
  Trophy,
  CalendarCheck,
  Flag,
  LogOut,
  Plus,
} from "lucide-react";
import { getStoredUser, clearSession } from "../api/client";

const PUBLIC_PATHS = ["/", "/login", "/signup"];

export default function Navbar({ children }) {
  const user = getStoredUser();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isPublic = PUBLIC_PATHS.includes(location.pathname) || !user;

  function handleLogout() {
    queryClient.clear();
    clearSession();
    navigate("/login");
  }

  if (isPublic) {
    return <div className="min-h-screen bg-[#F4F4F0] text-[#09090B]">{children}</div>;
  }

  const isStaff = user.role === "professor" || user.role === "ta";
  const navItems = isStaff
    ? [
        { to: "/professor/dashboard", label: "Assignments", icon: FileText },
        { to: "/professor/flags", label: "Flagged Queue", icon: Flag },
        { to: "/rankings", label: "Rankings", icon: Trophy },
      ]
    : [
        { to: "/student/dashboard", label: "Assignments", icon: FileText },
        { to: "/student/stats", label: "Statistics", icon: BarChart2 },
        { to: "/rankings", label: "Rankings", icon: Trophy },
        { to: "/student/attendance", label: "Attendance", icon: CalendarCheck },
      ];

  const segments = location.pathname.split("/").filter(Boolean);

  return (
    <div className="min-h-screen flex bg-[#F4F4F0] text-[#09090B]">
      <aside className="w-[240px] shrink-0 bg-[#FFFFFF] border-r border-[#D4D4D8] flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-[#D4D4D8]">
            <Link to="/" className="block">
              <div className="font-mono text-[11px] uppercase tracking-widest text-[#52525B]">
                CODEFORENSICS
              </div>
              <div className="font-mono text-sm font-bold tracking-tight text-[#09090B]">
                DSA PORTAL
              </div>
            </Link>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                location.pathname === item.to || location.pathname.startsWith(item.to + "/");
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#18181B] text-white"
                      : "text-[#52525B] hover:bg-[#FAFAF8] hover:text-[#09090B]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {isStaff && (
              <Link
                to="/professor/assignments/new"
                className="mt-3 flex items-center gap-2 px-3 py-2 rounded-[4px] text-sm font-medium border border-[#D4D4D8] bg-[#FAFAF8] text-[#09090B] hover:border-[#EA580C] hover:text-[#EA580C]"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>New Assignment</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="p-4 border-t border-[#D4D4D8] bg-[#FAFAF8]">
          <div className="text-xs font-semibold text-[#09090B] truncate">{user.name}</div>
          <div className="font-mono text-[11px] uppercase text-[#52525B] mb-3">
            {user.role}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-[4px] border border-[#D4D4D8] bg-white text-xs font-medium text-[#09090B] hover:bg-[#F4F4F0]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-12 bg-[#FFFFFF] border-b border-[#D4D4D8] px-6 flex items-center justify-between">
          <div className="font-mono text-xs text-[#52525B] flex items-center gap-1.5 truncate">
            <span>PORTAL</span>
            {segments.map((seg, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span>/</span>
                <span
                  className={
                    i === segments.length - 1
                      ? "text-[#09090B] font-semibold uppercase"
                      : "uppercase"
                  }
                >
                  {seg}
                </span>
              </span>
            ))}
          </div>
          <div className="font-mono text-xs text-[#52525B]">{user.email}</div>
        </header>

        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}