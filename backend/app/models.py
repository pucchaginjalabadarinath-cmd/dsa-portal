"""SQLAlchemy models. Schema is authoritative here — HANDOFF.md's DB tables
section mirrors this file, keep them in sync if you add a column.
"""
import enum
from datetime import datetime

from sqlalchemy import (
    Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum, JSON,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.db import Base


class RoleEnum(str, enum.Enum):
    professor = "professor"
    ta = "ta"
    student = "student"


class FlagStatusEnum(str, enum.Enum):
    pending = "pending"
    reviewed = "reviewed"
    dismissed = "dismissed"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.student)
    created_at = Column(DateTime, default=datetime.utcnow)

    assignments_created = relationship("Assignment", back_populates="creator")
    submissions = relationship("Submission", back_populates="student")


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    pdf_url = Column(String, nullable=True)
    deadline = Column(DateTime, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    creator = relationship("User", back_populates="assignments_created")
    questions = relationship(
        "Question", back_populates="assignment", cascade="all, delete-orphan"
    )


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    number = Column(Integer, nullable=False)
    description = Column(Text, nullable=False)
    ai_reference_url = Column(String, nullable=True)
    max_points = Column(Integer, default=100, nullable=False)
    sections = Column(JSON, default=list)
    scorer_status = Column(String, default="not_run", nullable=False)

    assignment = relationship("Assignment", back_populates="questions")
    submissions = relationship(
        "Submission", back_populates="question", cascade="all, delete-orphan"
    )


class Submission(Base):
    __tablename__ = "submissions"
    __table_args__ = (UniqueConstraint("question_id", "student_id", name="uq_submission_q_s"),)

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    file_url = Column(String, nullable=False)
    language = Column(String, nullable=False, default="cpp")
    submitted_at = Column(DateTime, default=datetime.utcnow)
    awarded_points = Column(Integer, nullable=True)
    section_scores = Column(JSON, default=dict)
    device_id = Column(String, nullable=True)
    submit_ip = Column(String, nullable=True)

    question = relationship("Question", back_populates="submissions")
    student = relationship("User", back_populates="submissions")
    perplexity_score = relationship(
        "PerplexityScore", back_populates="submission", uselist=False,
        cascade="all, delete-orphan",
    )


class SimilarityPair(Base):
    __tablename__ = "similarity_pairs"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    student_a_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    student_b_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    score = Column(Float, nullable=False)
    match_regions_json = Column(Text, nullable=True)  # JSON string


class AiSimilarity(Base):
    __tablename__ = "ai_similarity"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    score = Column(Float, nullable=False)
    match_regions_json = Column(Text, nullable=True)  # JSON string


class PerplexityScore(Base):
    __tablename__ = "perplexity_scores"

    id = Column(Integer, primary_key=True, index=True)
    submission_id = Column(Integer, ForeignKey("submissions.id"), nullable=False)
    avg_ppl = Column(Float, nullable=False)
    variance_ppl = Column(Float, nullable=False)
    zscore_avg = Column(Float, nullable=True)
    zscore_variance = Column(Float, nullable=True)

    submission = relationship("Submission", back_populates="perplexity_score")


class FlagSummary(Base):
    __tablename__ = "flag_summary"
    __table_args__ = (UniqueConstraint("student_id", "question_id", name="uq_flag_s_q"),)

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    total_score = Column(Float, nullable=False)
    peer_weight_pct = Column(Float, nullable=False, default=0.0)
    ai_ref_weight_pct = Column(Float, nullable=False, default=0.0)
    perplexity_weight_pct = Column(Float, nullable=False, default=0.0)
    top_matched_peer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(Enum(FlagStatusEnum), nullable=False, default=FlagStatusEnum.pending)
    flag_reason = Column(String, nullable=True)
    forensic_metadata = Column(Text, nullable=True)
    ai_investigation_report = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
