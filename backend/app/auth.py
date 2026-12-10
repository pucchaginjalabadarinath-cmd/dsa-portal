"""Hand-rolled JWT + bcrypt auth.

DECISION (deviation from HANDOFF.md, logged here per FILE_WORKING_GUIDE):
HANDOFF recommended Supabase Auth first, hand-rolled as fallback. Went
hand-rolled instead so the whole stack (auth included) runs and deploys
without anyone first creating/configuring a Supabase project — one less
external account blocking a from-scratch clone-and-run. Swap-in point for
Supabase later is exactly this file + routers/auth.py; nothing else depends
on the implementation, only on `get_current_user` / `require_role`.
"""
import os
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User, RoleEnum

JWT_SECRET = os.environ.get("JWT_SECRET", "dev-insecure-secret-change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.environ.get("JWT_EXPIRE_MINUTES", "1440"))

# Restrict signup to this domain. Empty string disables the check (useful
# for local demo without a real college domain).
COLLEGE_EMAIL_DOMAIN = os.environ.get("COLLEGE_EMAIL_DOMAIN", "")


def _parse_email_list(raw: str) -> set[str]:
    return {e.strip().lower() for e in raw.split(",") if e.strip()}


# Comma-separated allowlists controlling elevated roles assigned at signup.
# Everyone else signs up as a student.
PROFESSOR_EMAILS = _parse_email_list(os.environ.get("PROFESSOR_EMAILS", ""))
TA_EMAILS = _parse_email_list(os.environ.get("TA_EMAILS", ""))

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def is_college_email(email: str) -> bool:
    domain = os.environ.get("COLLEGE_EMAIL_DOMAIN", COLLEGE_EMAIL_DOMAIN)
    if not domain:
        return True
    return email.strip().lower().endswith("@" + domain.lower())


def role_for_email(email: str) -> RoleEnum:
    """Assign role strictly from server-side allowlists, never client input."""
    normalized = email.strip().lower()
    if normalized in _parse_email_list(os.environ.get("PROFESSOR_EMAILS", "")) or normalized in PROFESSOR_EMAILS:
        return RoleEnum.professor
    if normalized in _parse_email_list(os.environ.get("TA_EMAILS", "")) or normalized in TA_EMAILS:
        return RoleEnum.ta
    return RoleEnum.student


def create_access_token(user: User) -> str:
    payload = {
        "sub": str(user.id),
        "role": user.role.value if isinstance(user.role, RoleEnum) else user.role,
        "email": user.email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user


def require_role(*roles: str):
    """FastAPI dependency factory: `Depends(require_role("professor", "ta"))`."""
    allowed = {r.value if isinstance(r, RoleEnum) else r for r in roles}

    def _dep(user: User = Depends(get_current_user)) -> User:
        role_val = user.role.value if isinstance(user.role, RoleEnum) else user.role
        if role_val not in allowed:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role")
        return user

    return _dep
