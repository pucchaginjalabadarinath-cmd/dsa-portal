import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { signup, setSession, ApiError } from "../api/client";

const COLLEGE_EMAIL_DOMAIN = import.meta.env.VITE_COLLEGE_EMAIL_DOMAIN || "";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function clientSideEmailError(value) {
    if (!COLLEGE_EMAIL_DOMAIN) return null;
    return value.toLowerCase().endsWith("@" + COLLEGE_EMAIL_DOMAIN.toLowerCase())
      ? null
      : `Signup is restricted to @${COLLEGE_EMAIL_DOMAIN} email addresses`;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    // Client-side domain check before hitting the network at all
    // (ISSUES.md #14 acceptance criteria).
    const domainError = clientSideEmailError(email);
    if (domainError) {
      setError(domainError);
      return;
    }

    setLoading(true);
    try {
      const res = await signup({ name, email, password });
      setSession(res.access_token, res.user);
      const isStaff = res.user.role === "professor" || res.user.role === "ta";
      navigate(isStaff ? "/professor/dashboard" : "/student/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-16 bg-white p-8 rounded-xl shadow-sm border border-slate-200">
      <h1 className="text-xl font-bold text-slate-800 mb-6">Create an account</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">College email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium py-2 rounded-md text-sm">
          {loading ? "Creating account…" : "Sign up"}
        </button>
      </form>
      <p className="text-sm text-slate-500 mt-4">
        Already have an account? <Link to="/login" className="text-brand-600 font-medium">Log in</Link>
      </p>
    </div>
  );
}
