import { Navigate } from "react-router-dom";
import { getToken, getStoredUser } from "../api/client";

// Wraps a route: redirects to /login if unauthenticated, shows a 403 page
// if the logged-in role isn't in `allow`. Guards the route itself (not just
// the nav link) so a student typing /professor/flags directly still gets
// bounced (ISSUES.md #15 acceptance criteria).
export default function RoleGuard({ allow, children }) {
  const token = getToken();
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allow && !allow.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto mt-24 text-center">
        <h1 className="text-2xl font-bold text-slate-800">403 — Not allowed</h1>
        <p className="mt-2 text-slate-500">
          Your role ({user.role}) doesn't have access to this page.
        </p>
      </div>
    );
  }

  return children;
}
