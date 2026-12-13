import json
import sys
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.db import get_db, SessionLocal
from app.models import FlagSummary, FlagStatusEnum, User, Submission, Question, SimilarityPair, AiSimilarity
from app.schemas import FlagSummaryOut, FlagStatusUpdate, RunAnalysisResponse, DiffPairOut
from app.auth import require_role
from app.storage import download_file

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from scripts.run_analysis import run_analysis  # noqa: E402

router = APIRouter(tags=["flags"])


def _run_analysis_background(question_id: int):
    db = SessionLocal()
    try:
        run_analysis(question_id, db)
    finally:
        db.close()


@router.post("/questions/{question_id}/run-analysis", response_model=RunAnalysisResponse, status_code=202)
def trigger_run_analysis(
    question_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    # Runs in the background so this returns immediately — the pairwise
    # similarity job is O(n^2) and must never block the request (HANDOFF.md).
    background_tasks.add_task(_run_analysis_background, question_id)
    return RunAnalysisResponse(message="Analysis started", question_id=question_id)


@router.get("/questions/{question_id}/flags", response_model=list[FlagSummaryOut])
def list_flags(
    question_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    flags = (
        db.query(FlagSummary)
        .filter(FlagSummary.question_id == question_id)
        .order_by(FlagSummary.total_score.desc())
        .all()
    )
    results = []
    for f in flags:
        student = db.query(User).filter(User.id == f.student_id).first()
        peer = db.query(User).filter(User.id == f.top_matched_peer_id).first() if f.top_matched_peer_id else None
        out = FlagSummaryOut.model_validate(f)
        out.student_name = student.name if student else None
        out.top_matched_peer_name = peer.name if peer else None
        results.append(out)
    return results


@router.patch("/flags/{flag_id}", response_model=FlagSummaryOut)
def update_flag_status(
    flag_id: int,
    payload: FlagStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    flag = db.query(FlagSummary).filter(FlagSummary.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found")
    flag.status = payload.status
    if payload.status == FlagStatusEnum.reviewed:
        submission = (
            db.query(Submission)
            .filter(Submission.question_id == flag.question_id, Submission.student_id == flag.student_id)
            .first()
        )
        if submission:
            submission.awarded_points = 0
            submission.section_scores = {}
    db.commit()
    db.refresh(flag)
    out = FlagSummaryOut.model_validate(flag)
    student = db.query(User).filter(User.id == flag.student_id).first()
    out.student_name = student.name if student else None
    return out


@router.get("/flags/{flag_id}/diff", response_model=DiffPairOut)
def get_diff(
    flag_id: int,
    against: str = "peer",  # "peer" | "reference"
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    """Side-by-side diff data for the DiffViewer, using the exact
    match_regions_json shape similarity_service.py emits."""
    flag = db.query(FlagSummary).filter(FlagSummary.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Flag not found")

    student_submission = (
        db.query(Submission)
        .filter(Submission.question_id == flag.question_id, Submission.student_id == flag.student_id)
        .first()
    )
    if not student_submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    student_code = download_file(student_submission.file_url).decode("utf-8", errors="ignore")

    if against == "reference":
        row = (
            db.query(AiSimilarity)
            .filter(AiSimilarity.question_id == flag.question_id, AiSimilarity.student_id == flag.student_id)
            .first()
        )
        if not row:
            raise HTTPException(status_code=404, detail="No AI-reference comparison on record")
        question = db.query(Question).filter(Question.id == flag.question_id).first()
        other_code = download_file(question.ai_reference_url).decode("utf-8", errors="ignore")
        regions = json.loads(row.match_regions_json)
        return DiffPairOut(
            file_a_label="Student submission",
            file_b_label="AI reference solution",
            file_a_code=student_code,
            file_b_code=other_code,
            regions_a=regions.get("student", []),
            regions_b=regions.get("reference", []),
            score=row.score,
        )

    if not flag.top_matched_peer_id:
        raise HTTPException(status_code=404, detail="No matched peer on record")
    peer_submission = (
        db.query(Submission)
        .filter(Submission.question_id == flag.question_id, Submission.student_id == flag.top_matched_peer_id)
        .first()
    )
    if not peer_submission:
        raise HTTPException(status_code=404, detail="Peer submission not found")
    peer_code = download_file(peer_submission.file_url).decode("utf-8", errors="ignore")

    a_id, b_id = flag.student_id, flag.top_matched_peer_id
    row = (
        db.query(SimilarityPair)
        .filter(
            SimilarityPair.question_id == flag.question_id,
            ((SimilarityPair.student_a_id == a_id) & (SimilarityPair.student_b_id == b_id))
            | ((SimilarityPair.student_a_id == b_id) & (SimilarityPair.student_b_id == a_id)),
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="No peer comparison on record")
    regions = json.loads(row.match_regions_json)
    # match_regions_json keys are "a"/"b" keyed to whichever student ended
    # up as student_a_id in that row — reorder so "a" always == this flag's
    # flagged student.
    if row.student_a_id == flag.student_id:
        regions_a, regions_b = regions.get("a", []), regions.get("b", [])
    else:
        regions_a, regions_b = regions.get("b", []), regions.get("a", [])

    return DiffPairOut(
        file_a_label="Student submission",
        file_b_label="Top matched peer",
        file_a_code=student_code,
        file_b_code=peer_code,
        regions_a=regions_a,
        regions_b=regions_b,
        score=row.score,
    )
