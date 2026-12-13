import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Code2,
  ShieldCheck,
  BarChart3,
  Zap,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { getStoredUser } from "../api/client";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

export default function Landing() {
  const user = getStoredUser();
  const [apiOnline, setApiOnline] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/openapi.json`)
      .then((res) => {
        if (active) setApiOnline(res.ok);
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const portalHref = user
    ? user.role === "professor" || user.role === "ta"
      ? "/professor/dashboard"
      : "/student/dashboard"
    : "/login";

  return (
    <div className="min-h-screen bg-[#F4F4F0] text-[#09090B] selection:bg-[#EA580C] selection:text-white">
      {/* Top Header */}
      <header className="border-b border-[#D4D4D8] bg-[#F4F4F0]/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-[6px] border border-[#09090B] bg-white flex items-center justify-center">
                <Code2 className="w-4 h-4 text-[#09090B]" />
              </span>
              <span className="font-bold text-lg tracking-tight text-[#09090B]">
                CodeForensics
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 pl-6 border-l border-[#D4D4D8] text-sm font-medium text-[#52525B]">
              <a href="#features" className="hover:text-[#09090B] transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="hover:text-[#09090B] transition-colors">
                About
              </a>
              <a
                href={`${API_BASE}/docs`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#09090B] transition-colors"
              >
                Docs
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-[6px] border border-[#D4D4D8] bg-white font-mono text-xs text-[#09090B]">
              <span
                className={`w-2 h-2 rounded-full ${
                  apiOnline === false ? "bg-[#BE123C]" : "bg-[#10B981]"
                }`}
              />
              <span>{apiOnline === false ? "API Offline" : "API Online"}</span>
            </div>

            {user ? (
              <Link
                to={portalHref}
                className="px-4 py-2 rounded-[6px] bg-[#18181B] hover:bg-[#09090B] text-white text-sm font-medium transition-colors"
              >
                Dashboard →
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-[6px] bg-[#18181B] hover:bg-[#09090B] text-white text-sm font-medium transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 rounded-[6px] border border-[#D4D4D8] bg-white hover:border-[#09090B] text-[#09090B] text-sm font-medium transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#D4D4D8]">
        {/* Subtle Swiss Grid Decorative Blocks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 hidden lg:grid grid-cols-6 grid-rows-5 opacity-40"
        >
          <div className="col-start-5 row-start-1 bg-[#E4E4E0]" />
          <div className="col-start-3 row-start-2 bg-[#E4E4E0]" />
          <div className="col-start-6 row-start-2 bg-[#EAEAE6]" />
          <div className="col-start-4 row-start-3 bg-[#E4E4E0]" />
          <div className="col-start-2 row-start-4 bg-[#EAEAE6]" />
          <div className="col-start-5 row-start-4 bg-[#E4E4E0]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#52525B]">
              CODE INTELLIGENCE &nbsp;•&nbsp; ACADEMIC INTEGRITY &nbsp;•&nbsp; DEEPER ANALYSIS
            </div>

            <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight text-[#09090B] leading-[1.02]">
              CodeForensics
            </h1>

            <h2 className="text-2xl sm:text-[28px] font-medium tracking-tight text-[#18181B] leading-snug">
              Multi-Signal Source Code Analysis for a Fairer Academic Ecosystem
            </h2>

            <p className="text-base text-[#52525B] max-w-xl leading-relaxed">
              Combine structural similarity, fingerprinting and neural code analysis to detect
              plagiarism and AI-generated submissions.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={portalHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] bg-[#18181B] hover:bg-[#09090B] text-white text-sm font-medium shadow-sm transition-colors"
              >
                <span>Go to Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] border border-[#D4D4D8] bg-white hover:border-[#09090B] text-[#09090B] text-sm font-medium transition-colors"
              >
                <span>Learn More</span>
                <ChevronDown className="w-4 h-4 text-[#52525B]" />
              </a>
            </div>
          </div>

          {/* Right Hero Mockup: Similarity Card + Side-by-Side Terminal */}
          <div className="lg:col-span-6 relative">
            {/* Floating Similarity Score Card */}
            <div className="w-56 bg-white border border-[#D4D4D8] rounded-[8px] p-4 shadow-sm mb-3 sm:mb-0 sm:ml-4 relative z-10">
              <div className="text-xs font-medium text-[#52525B] mb-1">Similarity Score</div>
              <div className="font-mono text-3xl font-bold tracking-tight text-[#09090B]">
                78.4%
              </div>
              <div className="mt-2.5 h-1.5 w-full bg-[#F4F4F0] rounded-full overflow-hidden">
                <div className="h-full w-[78.4%] bg-[#EA580C] rounded-full" />
              </div>
            </div>

            {/* Dark Side-by-Side Code Window */}
            <div className="sm:-mt-4 sm:ml-12 bg-[#1E1E1E] border border-[#27272A] rounded-[8px] shadow-xl overflow-hidden text-zinc-200 font-mono text-xs">
              {/* Window Titlebar */}
              <div className="px-4 py-2.5 bg-[#18181B] border-b border-[#27272A] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
              </div>

              {/* Dual Columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#27272A]">
                {/* Submission A */}
                <div>
                  <div className="px-3 py-1.5 bg-[#252526] border-b border-[#27272A] text-[11px] text-zinc-400 flex items-center gap-1.5">
                    <span className="text-[#EA580C]">+</span>
                    <span>Submission A</span>
                  </div>
                  <div className="p-3 space-y-1 text-[11px] leading-relaxed">
                    <div className="flex bg-[#EA580C]/15 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">1</span>
                      <span>
                        <span className="text-sky-400">int</span> binarySearch(vector&lt;
                        <span className="text-sky-400">int</span>&gt;&amp; a,
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/15 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">2</span>
                      <span className="pl-4">
                        <span className="text-sky-400">int</span> x) {"{"}
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/25 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">3</span>
                      <span className="pl-2">
                        <span className="text-sky-400">int</span> l = 0, r = a.size() - 1;
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/25 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">4</span>
                      <span className="pl-2">
                        <span className="text-amber-400">while</span> (l &lt;= r) {"{"}
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/15 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">5</span>
                      <span className="pl-4">
                        <span className="text-sky-400">int</span> m = (l + r) / 2;
                      </span>
                    </div>
                    <div className="flex text-zinc-500">
                      <span className="w-5 select-none">6</span>
                      <span className="pl-4">...</span>
                    </div>
                  </div>
                </div>

                {/* Submission B */}
                <div>
                  <div className="px-3 py-1.5 bg-[#252526] border-b border-[#27272A] text-[11px] text-zinc-400">
                    Submission B
                  </div>
                  <div className="p-3 space-y-1 text-[11px] leading-relaxed">
                    <div className="flex bg-[#EA580C]/15 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">1</span>
                      <span>
                        <span className="text-sky-400">int</span> binarySearch(vector&lt;
                        <span className="text-sky-400">int</span>&gt;&amp; v,
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/15 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">2</span>
                      <span className="pl-4">
                        <span className="text-sky-400">int</span> target) {"{"}
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/25 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">3</span>
                      <span className="pl-2">
                        <span className="text-sky-400">int</span> l = 0, r = v.size() - 1;
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/25 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">4</span>
                      <span className="pl-2">
                        <span className="text-amber-400">while</span> (l &lt;= r) {"{"}
                      </span>
                    </div>
                    <div className="flex bg-[#EA580C]/15 -mx-3 px-3">
                      <span className="w-5 text-zinc-500 select-none">5</span>
                      <span className="pl-4">
                        <span className="text-sky-400">int</span> mid = (l + r) / 2;
                      </span>
                    </div>
                    <div className="flex text-zinc-500">
                      <span className="w-5 select-none">6</span>
                      <span className="pl-4">...</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Feature Strip */}
      <section id="features" className="border-b border-[#D4D4D8] bg-[#F4F4F0]">
        <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 shrink-0 rounded-[6px] border border-[#D4D4D8] bg-white flex items-center justify-center">
              <Code2 className="w-4 h-4 text-[#09090B]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#09090B]">Advanced Detection</h3>
              <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                Winnowing, AST analysis and perplexity scoring in one pipeline.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 shrink-0 rounded-[6px] border border-[#D4D4D8] bg-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-[#09090B]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#09090B]">Evidence-Driven</h3>
              <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                Inspect matching fragments with side-by-side code comparison.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 shrink-0 rounded-[6px] border border-[#D4D4D8] bg-white flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-[#09090B]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#09090B]">Complete Workflow</h3>
              <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                Manage assignments, grade with rubrics and track analytics.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 shrink-0 rounded-[6px] border border-[#D4D4D8] bg-white flex items-center justify-center">
              <Zap className="w-4 h-4 text-[#09090B]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#09090B]">Built for Academia</h3>
              <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                Designed for fairness, transparency and academic integrity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Metrics & How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* IN NUMBERS */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#52525B]">
              <span className="w-4 h-[1px] bg-[#09090B]" />
              <span>IN NUMBERS</span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#D4D4D8]">
              <div className="pr-4">
                <div className="font-mono text-3xl font-bold text-[#09090B]">3+</div>
                <div className="text-xs text-[#52525B] mt-1">Detection Signals</div>
              </div>
              <div className="px-4">
                <div className="font-mono text-3xl font-bold text-[#09090B]">99%+</div>
                <div className="text-xs text-[#52525B] mt-1">Analysis Accuracy*</div>
              </div>
              <div className="pl-4">
                <div className="font-mono text-3xl font-bold text-[#09090B]">100%</div>
                <div className="text-xs text-[#52525B] mt-1">Transparent Results</div>
              </div>
            </div>

            <div className="text-[11px] text-[#52525B]">*On our evaluation dataset</div>
          </div>

          {/* HOW IT WORKS */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#52525B]">
              <span className="w-4 h-[1px] bg-[#09090B]" />
              <span>HOW IT WORKS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 shrink-0 rounded-full bg-[#18181B] text-white font-mono text-xs flex items-center justify-center mt-0.5">
                  1
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#09090B]">Submit</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#52525B] hidden sm:inline" />
                  </div>
                  <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                    Upload your C/C++ assignment.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 shrink-0 rounded-full bg-[#18181B] text-white font-mono text-xs flex items-center justify-center mt-0.5">
                  2
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#09090B]">Analyze</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#52525B] hidden sm:inline" />
                  </div>
                  <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                    Our engine checks for similarity and AI patterns.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 shrink-0 rounded-full bg-[#18181B] text-white font-mono text-xs flex items-center justify-center mt-0.5">
                  3
                </span>
                <div className="flex-1">
                  <div className="text-sm font-bold text-[#09090B]">Review</div>
                  <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                    Inspect results with detailed evidence.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}