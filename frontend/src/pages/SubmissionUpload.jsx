import { useState } from "react";
import { uploadSubmission } from "../api/client";
import FileUploader from "../components/FileUploader";

// Student-only upload widget, embedded inside QuestionDetail. Kept as its
// own component (not folded into QuestionDetail) since AssignmentCreate's
// AI-reference upload already proved FileUploader needs a reusable caller
// pattern — same idea here for the submission side.
export default function SubmissionUpload({ questionId, deadline, existingSubmission, onUploaded }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const isPastDeadline = deadline ? new Date(deadline) < new Date() : false;

  async function handleSubmit() {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const submission = await uploadSubmission(questionId, { file, language: "cpp" });
      onUploaded?.(submission);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (isPastDeadline) {
    return (
      <FileUploader
        label="Upload your solution"
        disabled
        disabledReason={`deadline was ${new Date(deadline).toLocaleString()}`}
      />
    );
  }

  return (
    <div className="space-y-3">
      {existingSubmission && (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
          Submitted {new Date(existingSubmission.submitted_at).toLocaleString()} — resubmitting will overwrite it.
        </p>
      )}
      <FileUploader label="Upload your solution (.c / .cpp)" accept=".c,.cpp,.h,.hpp" onFileSelected={setFile} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={handleSubmit}
        disabled={loading}
        className="bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-md"
      >
        {loading ? "Uploading…" : existingSubmission ? "Resubmit" : "Submit"}
      </button>
    </div>
  );
}
