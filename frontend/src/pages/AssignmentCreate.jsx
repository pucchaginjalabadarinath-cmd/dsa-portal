import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createAssignment, addQuestion } from "../api/client";
import FileUploader from "../components/FileUploader";

export default function AssignmentCreate() {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [pdf, setPdf] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [qNumber, setQNumber] = useState(1);
  const [qDescription, setQDescription] = useState("");
  const [qRef, setQRef] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleCreateAssignment(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const created = await createAssignment({ title, deadline: new Date(deadline).toISOString(), pdf });
      setAssignment(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddQuestion(e) {
    e.preventDefault();
    setError(null);
    if (!qRef) {
      setError("An AI-reference solution upload is required for every question.");
      return;
    }
    setLoading(true);
    try {
      const q = await addQuestion(assignment.id, {
        number: qNumber,
        description: qDescription,
        aiReference: qRef,
      });
      setQuestions((prev) => [...prev, q]);
      setQNumber((n) => n + 1);
      setQDescription("");
      setQRef(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDone() {
    setError(null);
    const hasPending = qDescription.trim().length > 0 || qRef !== null;
    if (!hasPending) {
      navigate("/professor/dashboard");
      return;
    }
    if (!qDescription.trim() || !qRef) {
      setError("Finish adding this question (description + AI-reference file) or clear it before clicking Done.");
      return;
    }
    setLoading(true);
    try {
      await addQuestion(assignment.id, {
        number: qNumber,
        description: qDescription,
        aiReference: qRef,
      });
      navigate("/professor/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!assignment) {
    return (
      <div className="max-w-lg mx-auto mt-10 bg-white p-8 rounded-xl border border-slate-200">
        <h1 className="text-xl font-bold text-slate-800 mb-6">New assignment</h1>
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Title</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Deadline</label>
            <input type="datetime-local" required value={deadline} onChange={(e) => setDeadline(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm" />
          </div>
          <FileUploader label="Assignment PDF (optional)" accept=".pdf" onFileSelected={setPdf} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium py-2 rounded-md text-sm">
            {loading ? "Creating…" : "Create assignment & add questions"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto mt-10 bg-white p-8 rounded-xl border border-slate-200">
      <h1 className="text-xl font-bold text-slate-800 mb-1">{assignment.title}</h1>
      <p className="text-sm text-slate-500 mb-6">Add questions below. Each needs its own AI-reference solution.</p>

      {questions.length > 0 && (
        <ul className="mb-6 space-y-1">
          {questions.map((q) => (
            <li key={q.id} className="text-sm text-slate-600 bg-slate-50 rounded px-3 py-2">
              Q{q.number}: {q.description}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAddQuestion} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Question number</label>
          <input type="number" min="1" required value={qNumber} onChange={(e) => setQNumber(Number(e.target.value))}
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Description</label>
          <textarea required value={qDescription} onChange={(e) => setQDescription(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm" rows={3} />
        </div>
        <div>
          <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mb-2">
            Professor only — this file is never shown to students.
          </p>
          <FileUploader key={questions.length} label="AI-generated reference solution" accept=".c,.cpp,.h,.hpp,.txt" onFileSelected={setQRef} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={loading}
            className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium py-2 rounded-md text-sm">
            {loading ? "Adding…" : "+ Add question"}
          </button>
          <button type="button" onClick={handleDone} disabled={loading}
            className="flex-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 font-medium py-2 rounded-md text-sm">
            Done
          </button>
        </div>
      </form>
    </div>
  );
}
