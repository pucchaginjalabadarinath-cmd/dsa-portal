from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Submission, Question, Assignment, User, FlagSummary
from app.schemas import SubmissionOut, SubmissionGradeUpdate, StudentSubmissionItem
from app.auth import require_role
from app.storage import upload_file, download_file

router = APIRouter(tags=["submissions"])


def _naive(dt: datetime) -> datetime:
    """DB deadlines are stored naive UTC; normalize before comparing."""
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _read_code_safe(file_url: str) -> str:
    try:
        raw = download_file(file_url)
        return raw.decode("utf-8", errors="replace")
    except Exception:
        return ""


@router.post("/questions/{question_id}/submissions", response_model=SubmissionOut)
async def submit_solution(
    question_id: int,
    request: Request,
    language: str = Form("cpp"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("student")),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    assignment = db.query(Assignment).filter(Assignment.id == question.assignment_id).first()

    now = _naive(datetime.now(timezone.utc))
    if now > _naive(assignment.deadline):
        raise HTTPException(status_code=400, detail="Deadline has passed")

    raw_bytes = await file.read()
    file_url = upload_file("submissions", file.filename, raw_bytes)
    code_text = raw_bytes.decode("utf-8", errors="replace")

    initial_section_scores = {
        s["name"]: s["points"]
        for s in (question.sections or [])
        if isinstance(s, dict) and "name" in s and "points" in s
    }

    device_id = (request.headers.get("X-Device-ID") or "").strip() or None
    forwarded = request.headers.get("X-Forwarded-For")
    submit_ip = (
        forwarded.split(",")[0].strip()
        if forwarded
        else (request.client.host if request.client else None)
    )

    existing = (
        db.query(Submission)
        .filter(Submission.question_id == question_id, Submission.student_id == user.id)
        .first()
    )
    if existing:
        existing.file_url = file_url
        existing.language = language
        existing.submitted_at = datetime.utcnow()
        existing.awarded_points = question.max_points
        existing.section_scores = initial_section_scores
        existing.device_id = device_id
        existing.submit_ip = submit_ip
        db.commit()
        db.refresh(existing)
        saved_sub = existing
    else:
        saved_sub = Submission(
            question_id=question_id,
            student_id=user.id,
            file_url=file_url,
            language=language,
            awarded_points=question.max_points,
            section_scores=initial_section_scores,
            device_id=device_id,
            submit_ip=submit_ip,
        )
        db.add(saved_sub)
        db.commit()
        db.refresh(saved_sub)

    if device_id:
        other_sub = (
            db.query(Submission)
            .filter(
                Submission.question_id == question_id,
                Submission.student_id != user.id,
                Submission.device_id == device_id,
            )
            .first()
        )
        if other_sub:
            other_user = db.query(User).filter(User.id == other_sub.student_id).first()
            delta_minutes = int(
                abs((_naive(saved_sub.submitted_at) - _naive(other_sub.submitted_at)).total_seconds()) // 60
            )
            other_label = other_user.email if other_user else str(other_sub.student_id)
            metadata_str = f"Shared device fingerprint with {other_label}, \u0394t={delta_minutes}m"
            flag = (
                db.query(FlagSummary)
                .filter(FlagSummary.question_id == question_id, FlagSummary.student_id == user.id)
                .first()
            )
            if flag:
                flag.flag_reason = "SHARED_DEVICE"
                flag.forensic_metadata = metadata_str
                if not flag.top_matched_peer_id:
                    flag.top_matched_peer_id = other_sub.student_id
                flag.total_score = max(flag.total_score, 1.0)
            else:
                db.add(
                    FlagSummary(
                        student_id=user.id,
                        question_id=question_id,
                        total_score=1.0,
                        peer_weight_pct=0.0,
                        ai_ref_weight_pct=0.0,
                        perplexity_weight_pct=0.0,
                        top_matched_peer_id=other_sub.student_id,
                        flag_reason="SHARED_DEVICE",
                        forensic_metadata=metadata_str,
                    )
                )
            db.commit()

    out = SubmissionOut.model_validate(saved_sub)
    out.code_content = code_text
    return out


@router.get("/questions/{question_id}/submissions/me", response_model=SubmissionOut | None)
def my_submission(
    question_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("student")),
):
    submission = (
        db.query(Submission)
        .filter(Submission.question_id == question_id, Submission.student_id == user.id)
        .first()
    )
    if not submission:
        return None
    out = SubmissionOut.model_validate(submission)
    out.code_content = _read_code_safe(submission.file_url)
    return out


@router.get("/questions/{question_id}/submissions", response_model=list[StudentSubmissionItem])
def list_question_submissions(
    question_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    rows = (
        db.query(Submission, User)
        .join(User, Submission.student_id == User.id)
        .filter(Submission.question_id == question_id)
        .order_by(Submission.submitted_at.asc())
        .all()
    )
    results = []
    for sub, student in rows:
        results.append(
            StudentSubmissionItem(
                id=sub.id,
                student_id=student.id,
                student_name=student.name,
                student_email=student.email,
                language=sub.language,
                submitted_at=sub.submitted_at,
                awarded_points=sub.awarded_points,
                section_scores=sub.section_scores or {},
                code_content=_read_code_safe(sub.file_url),
            )
        )
    return results


@router.patch("/submissions/{submission_id}/grade", response_model=SubmissionOut)
def grade_submission(
    submission_id: int,
    payload: SubmissionGradeUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    submission.section_scores = payload.section_scores
    submission.awarded_points = payload.awarded_points
    db.commit()
    db.refresh(submission)
    return submission