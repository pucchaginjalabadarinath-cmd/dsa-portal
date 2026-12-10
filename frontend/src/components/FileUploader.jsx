import { useRef, useState } from "react";

// Generic, reusable upload widget — used both for student code submissions
// and the professor's AI-reference-solution upload. Don't fork this into
// two separate components (FILE_WORKING_GUIDE.md).
export default function FileUploader({ label, accept, onFileSelected, disabled, disabledReason }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState(null);

  function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    onFileSelected(file);
  }

  if (disabled) {
    return (
      <div className="border border-dashed border-slate-300 rounded-lg p-4 bg-slate-100 text-slate-400 text-sm">
        <p className="font-medium">{label}</p>
        <p>Upload disabled — {disabledReason}</p>
      </div>
    );
  }

  return (
    <div className="border border-dashed border-slate-300 rounded-lg p-4">
      <p className="text-sm font-medium text-slate-700 mb-2">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-brand-50 file:text-brand-700 file:font-medium hover:file:bg-brand-100"
      />
      {fileName && <p className="text-xs text-slate-500 mt-1">Selected: {fileName}</p>}
    </div>
  );
}
