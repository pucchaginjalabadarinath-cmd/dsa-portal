"""Thin I/O layer for file storage. No business logic (file-type validation
etc. belongs in the router that calls this) — just two dumb functions so
Supabase Storage can be swapped in later without touching callers.

Two backends, picked by STORAGE_BACKEND env var:
  - "local" (default): writes under ./uploads, serves via FastAPI StaticFiles
    mounted at /files in main.py. Zero external accounts needed.
  - "supabase": uses the Supabase Storage REST API (SUPABASE_URL,
    SUPABASE_SERVICE_KEY, SUPABASE_BUCKET env vars).
"""
import os
import uuid
from pathlib import Path
from typing import Optional

STORAGE_BACKEND = os.environ.get("STORAGE_BACKEND", "local")
LOCAL_STORAGE_ROOT = Path(os.environ.get("LOCAL_STORAGE_ROOT", "./uploads")).resolve()
PUBLIC_BASE_URL = os.environ.get("PUBLIC_BASE_URL", "http://localhost:8000")

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY")


def _unique_name(path: str) -> str:
    stem = Path(path).stem
    suffix = Path(path).suffix
    return f"{stem}-{uuid.uuid4().hex[:8]}{suffix}"


def upload_file(bucket: str, path: str, file_bytes: bytes) -> str:
    """Uploads file_bytes to `bucket/path` and returns a URL that
    download_file() can read back byte-identical."""
    safe_name = _unique_name(path)
    if STORAGE_BACKEND == "supabase":
        return _supabase_upload(bucket, safe_name, file_bytes)
    return _local_upload(bucket, safe_name, file_bytes)


def download_file(url: str) -> bytes:
    if STORAGE_BACKEND == "supabase" and SUPABASE_URL and url.startswith(SUPABASE_URL):
        return _supabase_download(url)
    return _local_download(url)


def create_signed_url(bucket: str, path: str, expires_in: int = 3600) -> Optional[str]:
    """Return a signed URL for Supabase Storage, or a local /files/... URL in dev mode."""
    if not path:
        return None
    if STORAGE_BACKEND != "supabase" or not (SUPABASE_URL and SUPABASE_SERVICE_KEY):
        if path.startswith("http://") or path.startswith("https://"):
            return path
        if path.startswith("/files/"):
            return f"{PUBLIC_BASE_URL}{path}"
        return f"{PUBLIC_BASE_URL}/files/{bucket}/{path.lstrip('/')}"

    import requests

    marker = f"/{bucket}/"
    obj_path = path.split(marker, 1)[1] if marker in path else path.lstrip("/")
    endpoint = f"{SUPABASE_URL}/storage/v1/object/sign/{bucket}/{obj_path}"
    try:
        resp = requests.post(
            endpoint,
            headers={
                "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
                "Content-Type": "application/json",
            },
            json={"expiresIn": expires_in},
            timeout=15,
        )
        resp.raise_for_status()
        signed_path = resp.json().get("signedURL") or resp.json().get("signedUrl")
        if signed_path:
            if signed_path.startswith("http"):
                return signed_path
            return f"{SUPABASE_URL}/storage/v1{signed_path}"
    except Exception:
        pass
    return path


# ---------- local disk backend ----------
def _local_upload(bucket: str, safe_name: str, file_bytes: bytes) -> str:
    target_dir = LOCAL_STORAGE_ROOT / bucket
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / safe_name
    target_path.write_bytes(file_bytes)
    return f"{PUBLIC_BASE_URL}/files/{bucket}/{safe_name}"


def _local_download(url: str) -> bytes:
    # Accept either a full URL (/files/<bucket>/<name>) or a bare relative path.
    marker = "/files/"
    rel = url.split(marker, 1)[1] if marker in url else url.lstrip("/")
    target_path = (LOCAL_STORAGE_ROOT / rel).resolve()
    if LOCAL_STORAGE_ROOT not in target_path.parents and target_path != LOCAL_STORAGE_ROOT:
        raise ValueError("Refusing to read outside storage root")
    return target_path.read_bytes()


# ---------- supabase storage backend ----------
def _sb_headers(content_type=None):
    # New-style sb_secret_ keys go in the apikey header; sending the same
    # value as Bearer too keeps older gateways happy.
    key = SUPABASE_SERVICE_KEY
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def _supabase_upload(bucket: str, safe_name: str, file_bytes: bytes) -> str:
    import requests

    if not (SUPABASE_URL and SUPABASE_SERVICE_KEY):
        raise RuntimeError("SUPABASE_URL / SUPABASE_SERVICE_KEY not configured")
    endpoint = f"{SUPABASE_URL}/storage/v1/object/{bucket}/{safe_name}"
    resp = requests.post(
        endpoint, headers=_sb_headers("application/octet-stream"),
        data=file_bytes, timeout=30,
    )
    if not resp.ok:
        raise RuntimeError(f"Supabase upload failed {resp.status_code}: {resp.text}")
    # Buckets are private, so we store the authenticated path;
    # _supabase_download adds the key when reading it back.
    return endpoint


def _supabase_download(url: str) -> bytes:
    import requests

    resp = requests.get(url, headers=_sb_headers(), timeout=30)
    if not resp.ok:
        raise RuntimeError(f"Supabase download failed {resp.status_code}: {resp.text}")
    return resp.content
