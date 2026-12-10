from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Submission, Question, Assignment, User
from app.schemas import SubmissionOut
from app.auth import require_role, get_current_user
from app.storage import upload_file

router = APIRouter(tags=["submissions"])


def _naive(dt: datetime) -> datetime:
    """DB deadlines are stored naive UTC; normalize before comparing."""
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


@router.post("/questions/{question_id}/submissions", response_model=SubmissionOut)
async def submit_solution(
    question_id: int,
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

    file_url = upload_file("submissions", file.filename, await file.read())

    existing = (
        db.query(Submission)
        .filter(Submission.question_id == question_id, Submission.student_id == user.id)
        .first()
    )
    if existing:
        # Resubmission before the deadline overwrites the previous file.
        existing.file_url = file_url
        existing.language = language
        existing.submitted_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return existing

    submission = Submission(
        question_id=question_id,
        student_id=user.id,
        file_url=file_url,
        language=language,
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return submission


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
    return submission
