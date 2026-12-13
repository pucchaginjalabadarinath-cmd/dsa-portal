import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { createAssignment, addQuestion } from "../api/client";
import FileUploader from "../components/FileUploader";

export default function NewAssignment() {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [pdf, setPdf] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [questions, setQuestions] = useState([]);

  const [qNumber, setQNumber] = useState(1);
  const [qDescription, setQDescription] = useState("");
  const [maxPoints, setMaxPoints] = useState(100);
  const [sections, setSections] = useState([]);
  const [qRef, setQRef] = useState(null);

  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleCreateAssignment(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const created = await createAssignment({
        title,
        deadline: new Date(deadline).toISOString(),
        pdf,
      });
      setAssignment(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function addSectionRow() {
    setSections((prev) => [...prev, { name: "", points: 25 }]);
  }

  function updateSection(idx, field, value) {
    setSections((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, [field]: field === "points" ? Number(value) : value } : s))
    );
  }

  function removeSection(idx) {
    setSections((prev) => prev.filter((_, i) => i !== idx));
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
      const cleanSections = sections.filter((s) => s.name.trim());
      const q = await addQuestion(assignment.id, {
        number: qNumber,
        description: qDescription,
        maxPoints: Number(maxPoints) || 100,
        sections: cleanSections,
        aiReference: qRef,
      });
      setQuestions((prev) => [...prev, q]);
      setQNumber((n) => n + 1);
      setQDescription("");
      setMaxPoints(100);
      setSections([]);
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
      const cleanSections = sections.filter((s) => s.name.trim());
      await addQuestion(assignment.id, {
        number: qNumber,
        description: qDescription,
        maxPoints: Number(maxPoints) || 100,
        sections: cleanSections,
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
      <div className="max-w-xl mx-auto bg-[#FFFFFF] p-8 rounded-[4px] border border-[#D4D4D8]">
        <div className="font-mono text-xs uppercase text-[#52525B] mb-1">STEP 01 // METADATA</div>
        <h1 className="text-xl font-bold text-[#09090B] mb-6">New Assignment</h1>
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">Deadline</label>
            <input
              type="datetime-local"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white"
            />
          </div>
          <FileUploader label="Assignment PDF (optional)" accept=".pdf" onFileSelected={setPdf} />
          {error && <p className="text-sm text-[#BE123C]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#18181B] hover:bg-[#09090B] disabled:opacity-60 text-white font-medium py-2.5 rounded-[4px] text-sm"
          >
            {loading ? "Creating…" : "Create assignment & add questions"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto bg-[#FFFFFF] p-8 rounded-[4px] border border-[#D4D4D8]">
      <div className="font-mono text-xs uppercase text-[#52525B] mb-1">STEP 02 // QUESTIONS</div>
      <h1 className="text-xl font-bold text-[#09090B] mb-1">{assignment.title}</h1>
      <p className="text-sm text-[#52525B] mb-6">
        Add questions below. Each needs its own AI-reference solution.
      </p>

      {questions.length > 0 && (
        <ul className="mb-6 space-y-1.5">
          {questions.map((q) => (
            <li
              key={q.id}
              className="text-sm text-[#09090B] bg-[#FAFAF8] border border-[#D4D4D8] rounded-[4px] px-3 py-2 flex justify-between"
            >
              <span>Q{q.number}: {q.description}</span>
              <span className="font-mono text-xs text-[#52525B]">{q.max_points} pts</span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAddQuestion} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">
              Question number
            </label>
            <input
              type="number"
              min="1"
              required
              value={qNumber}
              onChange={(e) => setQNumber(Number(e.target.value))}
              className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">
              Max points
            </label>
            <input
              type="number"
              min="1"
              required
              value={maxPoints}
              onChange={(e) => setMaxPoints(Number(e.target.value))}
              className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-[#52525B] mb-1">
            Description
          </label>
          <textarea
            required
            value={qDescription}
            onChange={(e) => setQDescription(e.target.value)}
            className="w-full border border-[#D4D4D8] rounded-[4px] px-3 py-2 text-sm bg-white"
            rows={3}
          />
        </div>

        <div className="border border-[#D4D4D8] rounded-[4px] p-3 bg-[#FAFAF8]">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-xs uppercase text-[#52525B]">Rubric Sections</span>
            <button
              type="button"
              onClick={addSectionRow}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#EA580C] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Section</span>
            </button>
          </div>
          {sections.length === 0 && (
            <p className="text-xs text-[#52525B]">Optional: break max points into graded sections.</p>
          )}
          <div className="space-y-2">
            {sections.map((sec, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  placeholder="Section name (e.g. Correctness)"
                  value={sec.name}
                  onChange={(e) => updateSection(idx, "name", e.target.value)}
                  className="flex-1 border border-[#D4D4D8] rounded-[4px] px-2.5 py-1.5 text-xs bg-white"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Pts"
                  value={sec.points}
                  onChange={(e) => updateSection(idx, "points", e.target.value)}
                  className="w-20 border border-[#D4D4D8] rounded-[4px] px-2.5 py-1.5 text-xs bg-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeSection(idx)}
                  className="p-1.5 text-[#52525B] hover:text-[#BE123C]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#B45309] bg-amber-50 border border-amber-200 rounded-[4px] px-2.5 py-1.5 mb-2">
            Professor only — this file is never shown to students.
          </p>
          <FileUploader
            key={questions.length}
            label="AI-generated reference solution"
            accept=".c,.cpp,.h,.hpp,.txt"
            onFileSelected={setQRef}
          />
        </div>

        {error && <p className="text-sm text-[#BE123C]">{error}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-[#18181B] hover:bg-[#09090B] disabled:opacity-60 text-white font-medium py-2.5 rounded-[4px] text-sm"
          >
            {loading ? "Adding…" : "+ Add question"}
          </button>
          <button
            type="button"
            onClick={handleDone}
            disabled={loading}
            className="flex-1 border border-[#D4D4D8] bg-[#FAFAF8] hover:bg-[#F4F4F0] disabled:opacity-60 text-[#09090B] font-medium py-2.5 rounded-[4px] text-sm"
          >
            Done
          </button>
        </div>
      </form>
    </div>
  );
}
