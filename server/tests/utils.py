from __future__ import annotations

from app.core.auth import encode_token
from app.core.passwords import hash_password
from app.core.enums import Role


def make_auth_header(user_id: int, active_role: Role, email: str | None = None) -> dict[str, str]:
    token = encode_token(user_id=user_id, active_role=active_role, email=email)
    return {"Authorization": f"Bearer {token}"}


def make_password_hash(plain: str = "changeme") -> str:
    return hash_password(plain)
