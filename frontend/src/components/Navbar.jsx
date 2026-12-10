import { Link, useNavigate } from "react-router-dom";
import { getStoredUser, clearSession } from "../api/client";

export default function Navbar() {
  const user = getStoredUser();
  const navigate = useNavigate();
  const isStaff = user?.role === "professor" || user?.role === "ta";

  function handleLogout() {
    clearSession();
    navigate("/login");
  }

  return (
    <nav className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
      <Link to="/" className="font-bold text-brand-600 text-lg">
        DSA Portal
      </Link>
      <div className="flex items-center gap-5 text-sm font-medium text-slate-600">
        {user && isStaff && (
          <>
            <Link to="/professor/dashboard" className="hover:text-brand-600">Dashboard</Link>
            <Link to="/professor/flags" className="hover:text-brand-600">Flagged Students</Link>
          </>
        )}
        {user && !isStaff && (
          <Link to="/student/dashboard" className="hover:text-brand-600">My Assignments</Link>
        )}
        {user ? (
          <>
            <span className="text-slate-400">{user.name} ({user.role})</span>
            <button onClick={handleLogout} className="text-slate-500 hover:text-red-600">
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-brand-600">Login</Link>
            <Link to="/signup" className="hover:text-brand-600">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
