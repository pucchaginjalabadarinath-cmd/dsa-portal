import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Assignment, Question, User, RoleEnum
from app.schemas import AssignmentOut, QuestionOut
from app.auth import require_role, get_current_user
from app.storage import upload_file, create_signed_url

router = APIRouter(tags=["assignments"])


@router.post("/assignments", response_model=AssignmentOut)
async def create_assignment(
    title: str = Form(...),
    deadline: datetime = Form(...),
    pdf: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    pdf_url = None
    if pdf is not None:
        pdf_url = upload_file("assignment-pdfs", pdf.filename, await pdf.read())
    if deadline.tzinfo is not None:
        deadline = deadline.astimezone(timezone.utc).replace(tzinfo=None)
    assignment = Assignment(title=title, deadline=deadline, pdf_url=pdf_url, created_by=user.id)
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    out = AssignmentOut.model_validate(assignment)
    out.question_count = 0
    return out


@router.get("/assignments", response_model=list[AssignmentOut])
def list_assignments(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(Assignment)
    if user.role == RoleEnum.student:
        # Students only see assignments whose deadline exists (i.e. published).
        # There's no separate draft flag in the schema, so "published" ==
        # "exists" for now — flagged here as a TODO if drafts get added later.
        query = query.filter(Assignment.deadline.isnot(None))
    assignments = query.order_by(Assignment.deadline.asc()).all()

    results = []
    for a in assignments:
        out = AssignmentOut.model_validate(a)
        out.question_count = len(a.questions)
        out.pdf_signed_url = create_signed_url("assignment-pdfs", a.pdf_url) if a.pdf_url else None
        results.append(out)
    return results


@router.get("/assignments/{assignment_id}", response_model=AssignmentOut)
def get_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    a = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assignment not found")
    out = AssignmentOut.model_validate(a)
    out.question_count = len(a.questions)
    out.pdf_signed_url = create_signed_url("assignment-pdfs", a.pdf_url) if a.pdf_url else None
    return out


@router.post("/assignments/{assignment_id}/questions", response_model=QuestionOut)
async def add_question(
    assignment_id: int,
    number: int = Form(...),
    description: str = Form(...),
    max_points: int = Form(100),
    sections: str = Form("[]"),
    ai_reference: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")

    try:
        parsed_sections = json.loads(sections) if sections else []
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid sections JSON")

    ai_reference_url = upload_file(
        "ai-references", ai_reference.filename, await ai_reference.read()
    )
    question = Question(
        assignment_id=assignment_id,
        number=number,
        description=description,
        ai_reference_url=ai_reference_url,
        max_points=max_points,
        sections=parsed_sections,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    out = QuestionOut.model_validate(question)
    out.pdf_signed_url = (
        create_signed_url("assignment-pdfs", assignment.pdf_url) if assignment.pdf_url else None
    )
    return out


@router.get("/assignments/{assignment_id}/questions", response_model=list[QuestionOut])
def list_questions(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    questions = (
        db.query(Question).filter(Question.assignment_id == assignment_id).order_by(Question.number).all()
    )
    results = []
    for q in questions:
        out = QuestionOut.model_validate(q)
        if user.role == RoleEnum.student:
            # Never leak the AI reference solution to students.
            out.ai_reference_url = None
        results.append(out)
    return results


@router.get("/assignments/{assignment_id}/questions/{question_id}", response_model=QuestionOut)
def get_question(
    assignment_id: int,
    question_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    q = (
        db.query(Question)
        .filter(Question.id == question_id, Question.assignment_id == assignment_id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    out = QuestionOut.model_validate(q)
    if user.role == RoleEnum.student:
        out.ai_reference_url = None
    out.pdf_signed_url = (
        create_signed_url("assignment-pdfs", assignment.pdf_url) if assignment.pdf_url else None
    )
    return out
