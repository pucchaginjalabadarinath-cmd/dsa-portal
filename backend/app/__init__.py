"""Load backend/.env early so uvicorn and standalone scripts pick up local env vars."""
from pathlib import Path

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
except ImportError:
    pass
