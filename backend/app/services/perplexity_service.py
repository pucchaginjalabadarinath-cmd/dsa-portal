"""Perplexity signal via NinedayWang/PolyCoder-160M (GPT-NeoX architecture,
trained on 249GB / 12 languages including C and C++ — matches this course's
submissions exactly, no per-language branching needed since submissions are
confirmed C/C++ only).

Two modes, picked by PERPLEXITY_MODE env var:
  - "remote" (default, production): POSTs to the HF Space from ISSUES.md #22
    over HTTP. Keeps the ~700MB model OUT of the main API process — Render's
    free tier (~512MB RAM) cannot hold it in-process.
  - "local": loads the model directly with transformers, for local testing
    only. Loaded once at first use (not per-call) via a module-level cache,
    not at import time, so the app doesn't eagerly pull ~700MB of weights
    just from `import app.main` when nobody asked for local mode.

Both modes share the same file_stats() interface either way.
"""
import os
import math
from typing import Optional, List, Dict

import requests

PERPLEXITY_MODE = os.environ.get("PERPLEXITY_MODE", "remote")  # "remote" | "local"
HF_SPACE_URL = os.environ.get("HF_SPACE_URL", "")  # e.g. https://<user>-<space>.hf.space/score
HF_SPACE_TIMEOUT = int(os.environ.get("HF_SPACE_TIMEOUT_SECONDS", "30"))  # HF free Spaces cold-start

_MODEL_NAME = "NinedayWang/PolyCoder-160M"
_model = None
_tokenizer = None


def _load_local_model():
    global _model, _tokenizer
    if _model is None:
        # Deferred import: transformers/torch are heavy and only needed in
        # local mode — don't force every deploy to install them.
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        _tokenizer = AutoTokenizer.from_pretrained(_MODEL_NAME)
        _model = AutoModelForCausalLM.from_pretrained(_MODEL_NAME)
        _model.eval()
    return _model, _tokenizer


def line_perplexity(line: str) -> Optional[float]:
    """Perplexity of a single line under the model. Returns None for
    blank/whitespace-only lines (caller should already have filtered these,
    but this is a defensive second check)."""
    if not line or not line.strip():
        return None
    if PERPLEXITY_MODE == "local":
        import torch

        model, tokenizer = _load_local_model()
        inputs = tokenizer(line, return_tensors="pt")
        if inputs["input_ids"].shape[1] < 2:
            return None
        with torch.no_grad():
            out = model(**inputs, labels=inputs["input_ids"])
        return float(math.exp(out.loss.item()))
    # Remote mode scores whole files at once (file_stats), not line-by-line,
    # to avoid one HTTP round trip per line against a cold-starting Space.
    raise RuntimeError("line_perplexity() only supported in PERPLEXITY_MODE=local; use file_stats() otherwise")


def _non_blank_lines(code: str) -> List[str]:
    return [ln for ln in code.splitlines() if ln.strip()]


def file_stats(filepath: str) -> Dict[str, float]:
    """avg + variance of per-line perplexity for a file, blank lines
    excluded. Shape: {avg, variance, n_lines}."""
    with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
        code = f.read()
    return _file_stats_from_code(code)


def _file_stats_from_code(code: str) -> Dict[str, float]:
    lines = _non_blank_lines(code)
    if not lines:
        return {"avg": 0.0, "variance": 0.0, "n_lines": 0}

    if PERPLEXITY_MODE == "remote":
        if not HF_SPACE_URL:
            # Degrade instead of crashing the whole batch job: the perplexity
            # signal just contributes 0 (W_PERPLEXITY worth of nothing) until
            # the HF Space (issue #22) is actually deployed and wired up.
            # This is what happens on a fresh local clone before deploy —
            # similarity_service still runs and flags on peer/AI-ref alone.
            print("[perplexity_service] HF_SPACE_URL not set — skipping perplexity signal (score=0)")
            return {"avg": 0.0, "variance": 0.0, "n_lines": len(lines), "ok": False}
        try:
            headers = {}
            scorer_secret = os.getenv("SCORER_SECRET", "")
            if scorer_secret:
                headers["X-Scorer-Secret"] = scorer_secret
            resp = requests.post(HF_SPACE_URL, json={"code": code}, headers=headers, timeout=HF_SPACE_TIMEOUT)
            resp.raise_for_status()
            data = resp.json()
            return {"avg": data["avg"], "variance": data["variance"], "n_lines": data["n_lines"], "ok": True}
        except requests.RequestException as e:
            print(f"[perplexity_service] HF Space call failed ({e}) — skipping perplexity signal (score=0)")
            return {"avg": 0.0, "variance": 0.0, "n_lines": len(lines), "ok": False}

    scores = [line_perplexity(ln) for ln in lines]
    scores = [s for s in scores if s is not None]
    if not scores:
        return {"avg": 0.0, "variance": 0.0, "n_lines": 0, "ok": True}
    avg = sum(scores) / len(scores)
    variance = sum((s - avg) ** 2 for s in scores) / len(scores)
    return {"avg": avg, "variance": variance, "n_lines": len(scores), "ok": True}


def zscore_against_class(student_stats: Dict[str, float], all_class_stats: List[Dict[str, float]]) -> Dict[str, float]:
    """Z-scores one student's (avg, variance) against the class distribution
    for a question. No absolute thresholds — always relative to the class,
    per HANDOFF.md."""
    avgs = [s["avg"] for s in all_class_stats]
    variances = [s["variance"] for s in all_class_stats]

    def _z(value, population):
        n = len(population)
        if n < 2:
            return 0.0
        mean = sum(population) / n
        sd = math.sqrt(sum((x - mean) ** 2 for x in population) / n)
        if sd == 0:
            return 0.0
        return (value - mean) / sd

    return {
        "zscore_avg": _z(student_stats["avg"], avgs),
        "zscore_variance": _z(student_stats["variance"], variances),
    }
