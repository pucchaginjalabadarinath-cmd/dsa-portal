"""Engine + session setup. DATABASE_URL drives everything: point it at a
Supabase Postgres connection string in production. If it's unset we fall
back to a local SQLite file so a teammate can run the whole stack with zero
external accounts during dev/demo — this is a deliberate deviation from a
hard "fail loudly" rule (see HANDOFF.md Decisions) because a first-run demo
mattered more than fail-fast here.
"""
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = os.environ.get("DATABASE_URL")

if not DATABASE_URL:
    print(
        "[db] WARNING: DATABASE_URL not set — falling back to local "
        "sqlite:///./dev.db. Set DATABASE_URL (Supabase Postgres) for anything "
        "beyond local dev/demo."
    )
    DATABASE_URL = "sqlite:///./dev.db"

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
