import csv
import io
from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_role
from app.db import get_db
from app.models import Assignment, FlagSummary, Question, RoleEnum, Submission, User

router = APIRouter(tags=["analytics"])


def _naive_utc(dt: datetime) -> datetime:
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _attendance_for_assignment(assignment: Assignment, subs_for_assignment: list[Submission]) -> str:
    if not subs_for_assignment:
        return "ABSENT"
    deadline = _naive_utc(assignment.deadline)
    if any(_naive_utc(s.submitted_at) <= deadline for s in subs_for_assignment):
        return "PRESENT"
    return "LATE"


@router.get("/students/me/stats")
def student_stats(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    assignments = db.query(Assignment).order_by(Assignment.deadline.asc()).all()
    questions = db.query(Question).all()
    submissions = db.query(Submission).filter(Submission.student_id == user.id).all()

    q_to_a = {q.id: q.assignment_id for q in questions}
    a_by_id = {a.id: a for a in assignments}

    solved_q_ids = {s.question_id for s in submissions}
    total_solved = len(solved_q_ids)
    total_questions = len(questions)

    on_time = 0
    for s in submissions:
        aid = q_to_a.get(s.question_id)
        a = a_by_id.get(aid)
        if a and _naive_utc(s.submitted_at) <= _naive_utc(a.deadline):
            on_time += 1
    on_time_rate = round((on_time / total_solved) * 100, 1) if total_solved else 0.0

    total_points = sum((s.awarded_points or 0) for s in submissions)

    date_counts: dict[str, int] = defaultdict(int)
    for s in submissions:
        date_counts[_naive_utc(s.submitted_at).strftime("%Y-%m-%d")] += 1
    by_date = [{"date": d, "solved": date_counts[d]} for d in sorted(date_counts)]

    q_by_a: dict[int, list[int]] = defaultdict(list)
    for q in questions:
        q_by_a[q.assignment_id].append(q.id)

    by_assignment = [
        {
            "assignment_id": a.id,
            "title": a.title,
            "solved": sum(1 for qid in q_by_a[a.id] if qid in solved_q_ids),
            "total": len(q_by_a[a.id]),
        }
        for a in assignments
    ]

    return {
        "total_solved": total_solved,
        "total_questions": total_questions,
        "on_time_rate": on_time_rate,
        "total_points": total_points,
        "by_date": by_date,
        "by_assignment": by_assignment,
    }


@router.get("/rankings")
def rankings(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    students = db.query(User).filter(User.role == RoleEnum.student).all()
    submissions = db.query(Submission).all()

    subs_by_student: dict[int, list[Submission]] = defaultdict(list)
    for s in submissions:
        subs_by_student[s.student_id].append(s)

    rows = []
    for st in students:
        st_subs = subs_by_student[st.id]
        questions_solved = len({s.question_id for s in st_subs})
        total_points = sum((s.awarded_points or 0) for s in st_subs)
        last_sub = max((_naive_utc(s.submitted_at) for s in st_subs), default=None)
        rows.append({
            "user_id": st.id,
            "name": st.name,
            "email": st.email,
            "questions_solved": questions_solved,
            "total_points": total_points,
            "last_submission_at": last_sub.isoformat() + "Z" if last_sub else None,
            "_sort_dt": last_sub or datetime.max,
        })

    rows.sort(key=lambda r: (-r["total_points"], -r["questions_solved"], r["_sort_dt"]))
    leaderboard = []
    for idx, r in enumerate(rows, start=1):
        r.pop("_sort_dt", None)
        leaderboard.append({"rank": idx, **r})

    return {"current_user_id": user.id, "leaderboard": leaderboard}


@router.get("/students/me/attendance")
def student_attendance(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    assignments = db.query(Assignment).order_by(Assignment.deadline.asc()).all()
    questions = db.query(Question).all()
    submissions = db.query(Submission).filter(Submission.student_id == user.id).all()

    q_by_a: dict[int, set[int]] = defaultdict(set)
    q_to_a: dict[int, int] = {}
    for q in questions:
        q_by_a[q.assignment_id].add(q.id)
        q_to_a[q.id] = q.assignment_id

    subs_by_a: dict[int, list[Submission]] = defaultdict(list)
    for s in submissions:
        aid = q_to_a.get(s.question_id)
        if aid is not None:
            subs_by_a[aid].append(s)

    records = []
    present_count = 0
    for a in assignments:
        a_subs = subs_by_a[a.id]
        status = _attendance_for_assignment(a, a_subs)
        if status == "PRESENT":
            present_count += 1
        records.append({
            "assignment_id": a.id,
            "title": a.title,
            "deadline": _naive_utc(a.deadline).isoformat() + "Z",
            "status": status,
            "submitted_count": len({s.question_id for s in a_subs}),
            "total_questions": len(q_by_a[a.id]),
        })

    total_assignments = len(assignments)
    attendance_percentage = (
        round((present_count / total_assignments) * 100, 1) if total_assignments else 0.0
    )

    return {
        "attendance_percentage": attendance_percentage,
        "present_count": present_count,
        "total_assignments": total_assignments,
        "records": records,
    }


@router.get("/assignments/{assignment_id}/export.csv")
def export_assignment_csv(
    assignment_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("professor", "ta")),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")

    questions = db.query(Question).filter(Question.assignment_id == assignment_id).all()
    q_ids = [q.id for q in questions]
    students = db.query(User).filter(User.role == RoleEnum.student).order_by(User.name.asc()).all()

    submissions = (
        db.query(Submission).filter(Submission.question_id.in_(q_ids)).all() if q_ids else []
    )
    flags = (
        db.query(FlagSummary).filter(FlagSummary.question_id.in_(q_ids)).all() if q_ids else []
    )

    subs_by_student: dict[int, list[Submission]] = defaultdict(list)
    for s in submissions:
        subs_by_student[s.student_id].append(s)

    flags_by_student: dict[int, list[FlagSummary]] = defaultdict(list)
    for f in flags:
        flags_by_student[f.student_id].append(f)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "Student Name",
        "Email",
        "Attendance Status",
        "Questions Solved",
        "Total Points",
        "Max Flag Score",
        "Flag Status",
    ])

    for st in students:
        st_subs = subs_by_student[st.id]
        st_flags = flags_by_student[st.id]
        att = _attendance_for_assignment(assignment, st_subs)
        solved = len({s.question_id for s in st_subs})
        pts = sum((s.awarded_points or 0) for s in st_subs)
        if st_flags:
            top_flag = max(st_flags, key=lambda f: f.total_score)
            max_flag_score = f"{top_flag.total_score:.4f}"
            flag_status = top_flag.status.value if hasattr(top_flag.status, "value") else str(top_flag.status)
        else:
            max_flag_score = "0.0000"
            flag_status = "none"
        writer.writerow([st.name, st.email, att, solved, pts, max_flag_score, flag_status])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="assignment_{assignment_id}_export.csv"'},
    )
