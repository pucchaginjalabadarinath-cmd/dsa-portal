import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getQuestions, getAssignments, getMySubmission, getStoredUser, runAnalysis } from "../api/client";
import SubmissionUpload from "./SubmissionUpload";

export default function QuestionDetail() {
  const { assignmentId, questionId } = useParams();
  const [question, setQuestion] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [error, setError] = useState(null);
  const [analysisMsg, setAnalysisMsg] = useState(null);
  const user = getStoredUser();
  const isStaff = user?.role === "professor" || user?.role === "ta";

  useEffect(() => {
    // No single-question GET endpoint on the backend — the question list
    // response already carries everything QuestionDetail needs, so reuse it.
    getQuestions(assignmentId)
      .then((qs) => {
        const q = qs.find((x) => String(x.id) === String(questionId));
        setQuestion(q);
      })
      .catch((e) => setError(e.message));
    // Question schema has no deadline of its own — pull it from the parent
    // assignment so SubmissionUpload can correctly disable past-deadline.
    getAssignments()
      .then((all) => setAssignment(all.find((a) => String(a.id) === String(assignmentId))))
      .catch(() => setAssignment(null));
  }, [assignmentId, questionId]);

  useEffect(() => {
    if (!isStaff) {
      getMySubmission(questionId).then(setSubmission).catch(() => setSubmission(null));
    }
  }, [questionId, isStaff]);

  async function handleRunAnalysis() {
    setAnalysisMsg("Starting…");
    try {
      const res = await runAnalysis(questionId);
      setAnalysisMsg(res.message + " — check Flagged Students shortly.");
    } catch (err) {
      setAnalysisMsg(err.message);
    }
  }

  if (error) return <p className="text-red-600 text-sm max-w-xl mx-auto mt-10">{error}</p>;
  if (!question) return <p className="text-slate-500 max-w-xl mx-auto mt-10">Loading…</p>;

  return (
    <div className="max-w-xl mx-auto mt-10 px-4">
      <h1 className="text-xl font-bold text-slate-800 mb-1">Question {question.number}</h1>
      <p className="text-slate-600 mb-6 whitespace-pre-wrap">{question.description}</p>

      {isStaff ? (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <p className="text-sm text-slate-500">
            Trigger plagiarism/AI-use analysis once the deadline has passed and submissions are in.
          </p>
          <button
            onClick={handleRunAnalysis}
            className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-md"
          >
            Run Analysis
          </button>
          {analysisMsg && <p className="text-sm text-slate-600">{analysisMsg}</p>}
          <Link to={`/professor/flags?questionId=${questionId}`} className="block text-sm text-brand-600 font-medium">
            View Flagged Students for this question →
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <SubmissionUpload
            questionId={questionId}
            deadline={assignment?.deadline}
            existingSubmission={submission}
            onUploaded={setSubmission}
          />
        </div>
      )}
    </div>
  );
}
