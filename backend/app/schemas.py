"""Pydantic request/response schemas — mechanical mirror of models.py.
Every router imports its types from here, never ad-hoc dicts.
"""
from datetime import datetime
from typing import Optional, List, Any

from pydantic import BaseModel, EmailStr, ConfigDict, field_serializer

from app.models import RoleEnum, FlagStatusEnum


# ---------- User ----------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: RoleEnum
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Assignment ----------
class AssignmentCreate(BaseModel):
    title: str
    deadline: datetime


class AssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    pdf_url: Optional[str] = None
    deadline: datetime
    created_by: int
    created_at: datetime
    question_count: int = 0

    @field_serializer("deadline", "created_at")
    def _as_utc(self, v: datetime) -> str:
        return v.isoformat() + "Z"


# ---------- Question ----------
class QuestionCreate(BaseModel):
    number: int
    description: str


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    assignment_id: int
    number: int
    description: str
    # Only populated for professor/ta responses — routers strip this for
    # role=student, per ISSUES.md #6 acceptance criteria.
    ai_reference_url: Optional[str] = None


# ---------- Submission ----------
class SubmissionCreate(BaseModel):
    language: str = "cpp"


class SubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    question_id: int
    student_id: int
    file_url: str
    language: str
    submitted_at: datetime

    @field_serializer("submitted_at")
    def _as_utc(self, v: datetime) -> str:
        return v.isoformat() + "Z"


# ---------- Flags ----------
class MatchRegion(BaseModel):
    start_line: int
    end_line: int


class FlagSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    student_id: int
    student_name: Optional[str] = None
    question_id: int
    total_score: float
    peer_weight_pct: float
    ai_ref_weight_pct: float
    perplexity_weight_pct: float
    top_matched_peer_id: Optional[int] = None
    top_matched_peer_name: Optional[str] = None
    status: FlagStatusEnum
    created_at: datetime


class FlagStatusUpdate(BaseModel):
    status: FlagStatusEnum


class DiffPairOut(BaseModel):
    """Response shape for the diff viewer: two code blobs + matched regions
    on each side, using the exact shape similarity_service.py emits."""
    file_a_label: str
    file_b_label: str
    file_a_code: str
    file_b_code: str
    regions_a: List[MatchRegion]
    regions_b: List[MatchRegion]
    score: float


class RunAnalysisResponse(BaseModel):
    message: str
    question_id: int
