"""Hugging Face Space app (issue #22). Hosts NinedayWang/PolyCoder-160M
behind one endpoint so the main backend never loads the ~700MB model
in-process (Render free tier is ~512MB RAM — that alone would crash it).

Deploy: create a new HF Space, SDK = "Docker", CPU Basic (free tier, no
card). Push this folder's app.py + Dockerfile + requirements.txt as the
Space's repo root.
"""
import hmac
import math
import os
from typing import List

import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_NAME = "NinedayWang/PolyCoder-160M"
SCORER_SECRET = os.getenv("SCORER_SECRET", "")

app = FastAPI(title="PolyCoder Perplexity Scorer")

# Loaded once at module import, not per-request.
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModelForCausalLM.from_pretrained(MODEL_NAME)
model.eval()


class ScoreRequest(BaseModel):
    code: str


class ScoreResponse(BaseModel):
    avg: float
    variance: float
    n_lines: int


def _line_perplexity(line: str) -> float | None:
    if not line.strip():
        return None
    inputs = tokenizer(line, return_tensors="pt")
    if inputs["input_ids"].shape[1] < 2:
        return None
    with torch.no_grad():
        out = model(**inputs, labels=inputs["input_ids"])
    return float(math.exp(out.loss.item()))


@app.post("/score", response_model=ScoreResponse)
def score(
    req: ScoreRequest,
    x_scorer_secret: str | None = Header(default=None, alias="X-Scorer-Secret"),
):
    if SCORER_SECRET and not hmac.compare_digest(x_scorer_secret or "", SCORER_SECRET):
        raise HTTPException(status_code=401, detail="Invalid scorer secret")
    lines: List[str] = [ln for ln in req.code.splitlines() if ln.strip()]
    scores = [s for s in (_line_perplexity(ln) for ln in lines) if s is not None]
    if not scores:
        return ScoreResponse(avg=0.0, variance=0.0, n_lines=0)
    avg = sum(scores) / len(scores)
    variance = sum((s - avg) ** 2 for s in scores) / len(scores)
    return ScoreResponse(avg=avg, variance=variance, n_lines=len(scores))


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_NAME}
