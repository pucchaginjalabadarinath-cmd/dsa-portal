import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Check } from "lucide-react";
import {
  getQuestion,
  getAssignment,
  getMySubmission,
  getQuestionSubmissions,
  gradeSubmission,
  getStoredUser,
  runAnalysis,
  uploadSubmission,
} from "../api/client";
import FileUploader from "../components/FileUploader";

export default function QuestionDetail() {
  const { assignmentId, questionId } = useParams();
  const user = getStoredUser();
  const isStaff = user?.role === "professor" || user?.role === "ta";
  const queryClient = useQueryClient();

  const [file, setFile] = useState(null);
  const [codePreview, setCodePreview] = useState("");
  const [uploadError, setUploadError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [analysisMsg, setAnalysisMsg] = useState(null);

  // Staff grading state
  const [selectedSubId, setSelectedSubId] = useState(null);
  const [sectionDraft, setSectionDraft] = useState({});
  const [manualTotal, setManualTotal] = useState(0);
  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeSavedMsg, setGradeSavedMsg] = useState(null);

  const { data: question, isLoading, error } = useQuery({
    queryKey: ["question", assignmentId, questionId],
    queryFn: () => getQuestion(assignmentId, questionId),
  });

  const { data: assignment } = useQuery({
    queryKey: ["assignment", assignmentId],
    queryFn: () => getAssignment(assignmentId),
  });

  const { data: submission, refetch: refetchSubmission } = useQuery({
    queryKey: ["mySubmission", questionId, user?.id],
    queryFn: () => getMySubmission(questionId),
    enabled: !isStaff && Boolean(user?.id),
  });

  const { data: allSubmissions = [], refetch: refetchAllSubmissions } = useQuery({
    queryKey: ["questionSubmissions", questionId],
    queryFn: () => getQuestionSubmissions(questionId),
    enabled: isStaff,
  });

  // Load local file preview OR previously submitted code from server
  useEffect(() => {
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setCodePreview(String(reader.result || ""));
      reader.readAsText(file);
      return;
    }
    if (submission?.code_content) {
      setCodePreview(submission.code_content);
    } else {
      setCodePreview("");
    }
  }, [file, submission]);

  // Auto-select first submission for staff grading
  useEffect(() => {
    if (!isStaff || allSubmissions.length === 0) return;
    const current =
      allSubmissions.find((s) => s.id === selectedSubId) || allSubmissions[0];
    if (current && current.id !== selectedSubId) {
      selectSubmissionForGrading(current);
    }
  }, [isStaff, allSubmissions]);

  function selectSubmissionForGrading(sub) {
    setSelectedSubId(sub.id);
    setGradeSavedMsg(null);
    const hasSections = question?.sections && question.sections.length > 0;
    if (hasSections) {
      const initial = {};
      question.sections.forEach((sec) => {
        initial[sec.name] =
          sub.section_scores && sec.name in sub.section_scores
            ? sub.section_scores[sec.name]
            : sec.points;
      });
      setSectionDraft(initial);
      setManualTotal(Object.values(initial).reduce((a, b) => a + Number(b || 0), 0));
    } else {
      setSectionDraft({});
      setManualTotal(sub.awarded_points ?? question?.max_points ?? 100);
    }
  }

  function handleSectionChange(secName, maxSecPts, rawVal) {
    const val = Math.max(0, Math.min(maxSecPts, Number(rawVal) || 0));
    const updated = { ...sectionDraft, [secName]: val };
    setSectionDraft(updated);
    setManualTotal(Object.values(updated).reduce((a, b) => a + Number(b || 0), 0));
  }

  async function handleSaveGrade() {
    if (!selectedSubId) return;
    setSavingGrade(true);
    setGradeSavedMsg(null);
    try {
      await gradeSubmission(selectedSubId, {
        section_scores: sectionDraft,
        awarded_points: Number(manualTotal) || 0,
      });
      await refetchAllSubmissions();
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
      setGradeSavedMsg("Grade saved");
    } catch (err) {
      setGradeSavedMsg(err.message);
    } finally {
      setSavingGrade(false);
    }
  }

  async function handleSubmit() {
    if (!file) {
      setUploadError("Choose a .c or .cpp file first.");
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      await uploadSubmission(questionId, { file, language: "cpp" });
      setFile(null);
      await refetchSubmission();
      queryClient.invalidateQueries({ queryKey: ["rankings"] });
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleRunAnalysis() {
    setAnalysisMsg("Starting analysis…");
    try {
      const res = await runAnalysis(questionId);
      setAnalysisMsg(res.message + " — check Flagged Queue shortly.");
    } catch (err) {
      setAnalysisMsg(err.message);
    }
  }

  if (isLoading) return <p className="text-sm text-[#52525B]">Loading…</p>;
  if (error) return <p className="text-sm text-[#BE123C]">{error.message}</p>;
  if (!question) return <p className="text-sm text-[#52525B]">Question not found.</p>;

  const isPastDeadline = assignment?.deadline
    ? new Date(assignment.deadline) < new Date()
    : false;
  const pdfUrl = question.pdf_signed_url || assignment?.pdf_signed_url;
  const scorerStatus = question.scorer_status || "not_run";
  const selectedSub = allSubmissions.find((s) => s.id === selectedSubId);
  const hasSections = question.sections && question.sections.length > 0;

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left column: description, rubric, PDF */}
      <div className="space-y-4">
        <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-xs uppercase text-[#52525B]">
              QUESTION {question.number}
            </span>
            <span className="font-mono text-xs px-2 py-0.5 rounded-[4px] border border-[#D4D4D8] bg-[#FAFAF8]">
              {question.max_points ?? 100} pts
            </span>
          </div>
          <p className="text-sm text-[#09090B] whitespace-pre-wrap mb-4">
            {question.description}
          </p>

          {hasSections && (
            <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#D4D4D8]">
              {question.sections.map((s, i) => (
                <span
                  key={i}
                  className="font-mono text-[11px] px-2 py-0.5 rounded-[4px] border border-[#D4D4D8] bg-[#FAFAF8] text-[#52525B]"
                >
                  {s.name}: {s.points}
                </span>
              ))}
            </div>
          )}
        </div>

        {pdfUrl && (
          <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase text-[#52525B]">
                Assignment PDF
              </span>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#EA580C] hover:underline"
              >
                <span>Download / Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <iframe
              title="Assignment PDF"
              src={pdfUrl}
              className="w-full h-[460px] border border-[#D4D4D8] rounded-[4px]"
            />
          </div>
        )}
      </div>

      {/* Right column: student upload + preview OR professor analysis + grading */}
      <div className="space-y-4">
        {isStaff ? (
          <>
            <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-[#52525B]">
                  ANALYSIS CONTROLS
                </span>
                <span
                  className={`font-mono text-[11px] uppercase px-2 py-0.5 rounded-[4px] border ${
                    scorerStatus === "ok"
                      ? "border-[#0F766E] text-[#0F766E] bg-teal-50"
                      : scorerStatus === "offline"
                      ? "border-[#BE123C] text-[#BE123C] bg-rose-50"
                      : "border-[#D4D4D8] text-[#52525B] bg-[#FAFAF8]"
                  }`}
                >
                  SCORER: {scorerStatus}
                </span>
              </div>
              <p className="text-sm text-[#52525B]">
                Trigger similarity + PolyCoder perplexity analysis once submissions are in.
              </p>
              <button
                onClick={handleRunAnalysis}
                className="w-full bg-[#18181B] hover:bg-[#09090B] text-white text-sm font-medium px-4 py-2.5 rounded-[4px]"
              >
                Run Analysis
              </button>
              {analysisMsg && <p className="text-sm text-[#09090B]">{analysisMsg}</p>}
              <Link
                to={`/professor/flags?questionId=${questionId}`}
                className="block text-sm text-[#EA580C] font-medium hover:underline"
              >
                View Flagged Students for this question →
              </Link>
            </div>

            {/* Faculty Rubric & Submission Grading Panel */}
            <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-[#52525B]">
                  SUBMISSIONS & GRADING ({allSubmissions.length})
                </span>
              </div>

              {allSubmissions.length === 0 ? (
                <p className="text-xs text-[#52525B]">No student submissions yet.</p>
              ) : (
                <>
                  <div className="border border-[#D4D4D8] rounded-[4px] divide-y divide-[#D4D4D8] max-h-48 overflow-auto">
                    {allSubmissions.map((sub) => {
                      const active = sub.id === selectedSubId;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => selectSubmissionForGrading(sub)}
                          className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs ${
                            active ? "bg-[#18181B] text-white" : "hover:bg-[#FAFAF8]"
                          }`}
                        >
                          <div>
                            <div className="font-medium">{sub.student_name}</div>
                            <div
                              className={`font-mono text-[11px] ${
                                active ? "text-zinc-300" : "text-[#52525B]"
                              }`}
                            >
                              {sub.student_email}
                            </div>
                          </div>
                          <span className="font-mono font-semibold tabular-nums">
                            {sub.awarded_points ?? 0} / {question.max_points ?? 100} pts
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedSub && (
                    <div className="space-y-3 pt-3 border-t border-[#D4D4D8]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-[#09090B]">
                          GRADING: {selectedSub.student_name}
                        </span>
                        <span className="font-mono text-xs text-[#EA580C] font-bold">
                          Total: {manualTotal} / {question.max_points ?? 100} pts
                        </span>
                      </div>

                      {hasSections ? (
                        <div className="grid grid-cols-2 gap-2">
                          {question.sections.map((sec) => (
                            <label
                              key={sec.name}
                              className="flex items-center justify-between border border-[#D4D4D8] bg-[#FAFAF8] rounded-[4px] px-2.5 py-1.5 text-xs"
                            >
                              <span className="font-mono text-[#09090B] truncate mr-2">
                                {sec.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0 font-mono">
                                <input
                                  type="number"
                                  min={0}
                                  max={sec.points}
                                  value={sectionDraft[sec.name] ?? 0}
                                  onChange={(e) =>
                                    handleSectionChange(sec.name, sec.points, e.target.value)
                                  }
                                  className="w-12 px-1 py-0.5 border border-[#D4D4D8] bg-white rounded-[3px] text-right"
                                />
                                <span className="text-[#52525B]">/{sec.points}</span>
                              </div>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <label className="flex items-center justify-between border border-[#D4D4D8] bg-[#FAFAF8] rounded-[4px] px-3 py-2 text-xs">
                          <span className="font-mono">Points Awarded</span>
                          <input
                            type="number"
                            min={0}
                            max={question.max_points ?? 100}
                            value={manualTotal}
                            onChange={(e) => setManualTotal(Number(e.target.value) || 0)}
                            className="w-20 px-2 py-1 border border-[#D4D4D8] bg-white rounded-[3px] text-right font-mono"
                          />
                        </label>
                      )}

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleSaveGrade}
                          disabled={savingGrade}
                          className="inline-flex items-center gap-1.5 bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-medium px-3.5 py-2 rounded-[4px]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{savingGrade ? "Saving…" : "Save Grade"}</span>
                        </button>
                        {gradeSavedMsg && (
                          <span className="font-mono text-xs text-[#0F766E]">
                            {gradeSavedMsg}
                          </span>
                        )}
                      </div>

                      {selectedSub.code_content && (
                        <div>
                          <div className="font-mono text-[11px] uppercase text-[#52525B] mb-1.5">
                            Submitted C/C++ Code
                          </div>
                          <pre className="bg-[#18181B] text-zinc-100 text-xs rounded-[4px] p-3 overflow-auto max-h-72 font-mono">
                            {selectedSub.code_content.split("\n").map((ln, idx) => (
                              <div key={idx} className="flex">
                                <span className="w-8 shrink-0 text-zinc-500 select-none">
                                  {idx + 1}
                                </span>
                                <span className="whitespace-pre-wrap">{ln || " "}</span>
                              </div>
                            ))}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#D4D4D8] rounded-[4px] p-6 space-y-4">
            <div className="font-mono text-xs uppercase text-[#52525B]">SUBMISSION</div>
            {submission && (
              <div className="text-xs font-mono text-[#0F766E] bg-teal-50 border border-[#0F766E]/30 rounded-[4px] px-3 py-2">
                Submitted {new Date(submission.submitted_at).toLocaleString()}
                {submission.awarded_points != null &&
                  ` · Points: ${submission.awarded_points} / ${question.max_points ?? 100}`}
              </div>
            )}

            {isPastDeadline ? (
              <FileUploader
                label="Upload your solution (.c / .cpp)"
                disabled
                disabledReason={`deadline was ${new Date(assignment.deadline).toLocaleString()}`}
              />
            ) : (
              <>
                <FileUploader
                  label="Upload your solution (.c / .cpp)"
                  accept=".c,.cpp,.h,.hpp"
                  onFileSelected={setFile}
                />
                {uploadError && <p className="text-sm text-[#BE123C]">{uploadError}</p>}
                <button
                  onClick={handleSubmit}
                  disabled={uploading}
                  className="w-full bg-[#18181B] hover:bg-[#09090B] disabled:opacity-60 text-white text-sm font-medium px-4 py-2.5 rounded-[4px]"
                >
                  {uploading ? "Uploading…" : submission ? "Resubmit" : "Submit"}
                </button>
              </>
            )}

            {codePreview && (
              <div className="pt-3 border-t border-[#D4D4D8]">
                <div className="font-mono text-[11px] uppercase text-[#52525B] mb-2">
                  Read-only code preview
                </div>
                <pre className="bg-[#18181B] text-zinc-100 text-xs rounded-[4px] p-3 overflow-auto max-h-80 font-mono">
                  {codePreview.split("\n").map((ln, idx) => (
                    <div key={idx} className="flex">
                      <span className="w-8 shrink-0 text-zinc-500 select-none">{idx + 1}</span>
                      <span className="whitespace-pre-wrap">{ln || " "}</span>
                    </div>
                  ))}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}