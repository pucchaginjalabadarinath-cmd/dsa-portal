import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.db import Base, engine
from app.routers import auth, assignments, submissions, flags, analytics
from app.storage import LOCAL_STORAGE_ROOT, STORAGE_BACKEND

# Dev/demo convenience: create tables if they don't exist. For real
# deployments, prefer Alembic migrations (see ISSUES.md #1) so schema
# changes are tracked instead of silently applied.
Base.metadata.create_all(bind=engine)

app = FastAPI(title="DSA Portal API", version="0.1.0")

FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_origin_regex=r"https://dsa-portal.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if STORAGE_BACKEND == "local":
    LOCAL_STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
    app.mount("/files", StaticFiles(directory=str(LOCAL_STORAGE_ROOT)), name="files")

app.include_router(auth.router)
app.include_router(assignments.router)
app.include_router(submissions.router)
app.include_router(flags.router)
app.include_router(analytics.router)


@app.get("/health")
def health():
    return {"status": "ok"}
