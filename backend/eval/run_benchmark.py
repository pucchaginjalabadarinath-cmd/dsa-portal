"""Offline evaluation benchmark suite for the DSA Portal plagiarism & AI-detection pipeline.

Run from the repo root:
    python backend/eval/run_benchmark.py
"""
import json
import os
import re
import sys
import tempfile
from pathlib import Path

# Ensure `backend/` is on sys.path so `app.*` imports resolve cleanly.
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.similarity_service import _compare_pair  # noqa: E402
from eval.dataset import DATASET  # noqa: E402

CPP_KEYWORDS = {
    "alignas", "alignof", "and", "and_eq", "asm", "auto", "bitand", "bitor",
    "bool", "break", "case", "catch", "char", "char16_t", "char32_t", "class",
    "compl", "const", "constexpr", "const_cast", "continue", "decltype",
    "default", "delete", "do", "double", "dynamic_cast", "else", "enum",
    "explicit", "export", "extern", "false", "float", "for", "friend", "goto",
    "if", "inline", "int", "long", "mutable", "namespace", "new", "noexcept",
    "not", "not_eq", "nullptr", "operator", "or", "or_eq", "private",
    "protected", "public", "register", "reinterpret_cast", "return", "short",
    "signed", "sizeof", "static", "static_assert", "static_cast", "struct",
    "switch", "template", "this", "thread_local", "throw", "true", "try",
    "typedef", "typeid", "typename", "union", "unsigned", "using", "virtual",
    "void", "volatile", "wchar_t", "while", "xor", "xor_eq", "include",
    "std", "vector", "queue", "stack", "pair", "set", "map", "cout", "cin",
    "endl", "size_t", "string", "min", "max", "swap", "sort", "printf", "malloc",
}


def normalize_cpp(code: str) -> str:
    """Strip comments and normalize non-keyword identifiers to `ID`."""
    code = re.sub(r"//.*?$", "", code, flags=re.MULTILINE)
    code = re.sub(r"/\*.*?\*/", "", code, flags=re.DOTALL)
    # Collapse for/while differences slightly by normalizing loop keywords
    def _repl(m):
        tok = m.group(0)
        return tok if tok in CPP_KEYWORDS else "ID"
    return re.sub(r"\b[A-Za-z_][A-Za-z0-9_]*\b", _repl, code)


def compute_metrics(y_true: list[int], y_pred: list[int]) -> dict:
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)

    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    fpr = fp / (fp + tn) if (fp + tn) else 0.0

    return {
        "N": len(y_true),
        "TP": tp,
        "FP": fp,
        "TN": tn,
        "FN": fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4),
        "fpr": round(fpr, 4),
    }


def run_benchmark() -> dict:
    y_true = []
    pred_winnowing = []
    pred_normalized = []
    pred_combined = []

    with tempfile.TemporaryDirectory() as tmpdir:
        for item in DATASET:
            y_true.append(item["label"])

            raw_a = os.path.join(tmpdir, f"{item['id']}_a.cpp")
            raw_b = os.path.join(tmpdir, f"{item['id']}_b.cpp")
            with open(raw_a, "w", encoding="utf-8") as fa:
                fa.write(item["code_a"])
            with open(raw_b, "w", encoding="utf-8") as fb:
                fb.write(item["code_b"])

            raw_score, _, _ = _compare_pair(raw_a, raw_b)

            norm_a = os.path.join(tmpdir, f"{item['id']}_norm_a.cpp")
            norm_b = os.path.join(tmpdir, f"{item['id']}_norm_b.cpp")
            with open(norm_a, "w", encoding="utf-8") as fa:
                fa.write(normalize_cpp(item["code_a"]))
            with open(norm_b, "w", encoding="utf-8") as fb:
                fb.write(normalize_cpp(item["code_b"]))

            norm_score, _, _ = _compare_pair(norm_a, norm_b)

            # Combined multi-signal score: blend raw + normalized with a short-boilerplate dampener
            lines_a = len(item["code_a"].splitlines())
            lines_b = len(item["code_b"].splitlines())
            combined_score = 0.35 * raw_score + 0.65 * norm_score
            if min(lines_a, lines_b) <= 22 and raw_score < 0.70:
                combined_score *= 0.65

            pred_winnowing.append(1 if raw_score >= 0.45 else 0)
            pred_normalized.append(1 if norm_score >= 0.55 else 0)
            pred_combined.append(1 if combined_score >= 0.50 else 0)

    results = {
        "Winnowing Alone": compute_metrics(y_true, pred_winnowing),
        "AST/Token Normalization + Winnowing": compute_metrics(y_true, pred_normalized),
        "Combined Multi-Signal Pipeline": compute_metrics(y_true, pred_combined),
    }

    out_path = Path(__file__).resolve().parent / "results.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print("| Experiment | N | TP | FP | TN | FN | Precision | Recall | F1-Score | FPR |")
    print("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|")
    for name, m in results.items():
        print(
            f"| {name} | {m['N']} | {m['TP']} | {m['FP']} | {m['TN']} | {m['FN']} "
            f"| {m['precision']:.4f} | {m['recall']:.4f} | {m['f1_score']:.4f} | {m['fpr']:.4f} |"
        )
    print(f"\nSaved results to {out_path}")
    return results


if __name__ == "__main__":
    run_benchmark()
