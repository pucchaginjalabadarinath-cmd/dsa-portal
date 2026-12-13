import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { login, setSession, ApiError } from "../api/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await login({ email, password });
      setSession(res.access_token, res.user);
      const isStaff = res.user.role === "professor" || res.user.role === "ta";
      navigate(isStaff ? "/professor/dashboard" : "/student/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F4F4F0]">
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-8">
          <div className="font-mono text-xs uppercase tracking-widest text-[#52525B] mb-1">
            IIITDMJ // CS-DSA PORTAL
          </div>
          <h1 className="text-2xl font-bold text-[#09090B] mb-6">Log in</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#09090B]"
              />
            </div>
            {error && <p className="text-sm text-[#BE123C]">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#18181B] hover:bg-[#09090B] disabled:opacity-60 text-white font-medium py-2.5 rounded-[4px] text-sm"
            >
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="text-sm text-[#52525B] mt-5">
            No account?{" "}
            <Link to="/signup" className="text-[#EA580C] font-medium hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:flex flex-col justify-between bg-[#18181B] text-white p-12 border-l border-[#D4D4D8]">
        <div className="font-mono text-xs uppercase tracking-widest text-[#EA580C]">
          SYSTEM SPECIFICATION
        </div>
        <div className="space-y-6 max-w-md">
          <h2 className="text-3xl font-bold tracking-tight">
            Deterministic &amp; LM-Assisted Code Integrity
          </h2>
          <div className="space-y-3 font-mono text-xs text-zinc-300 border-t border-zinc-700 pt-6">
            <div>SIMILARITY_ENGINE : copydetect (k-gram winnowing)</div>
            <div>PERPLEXITY_MODEL  : NinedayWang/PolyCoder-160M</div>
            <div>LANGUAGES         : C / C++</div>
            <div>ROLE_ASSIGNMENT   : Server-side email allowlist</div>
          </div>
        </div>
        <div className="font-mono text-xs text-zinc-500">
          <Link to="/" className="hover:text-white">
            ← Back to overview
          </Link>
        </div>
      </div>
    </div>
  );
}
