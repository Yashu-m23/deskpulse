from __future__ import annotations

from datetime import datetime, timedelta, timezone

import jwt
from pydantic import BaseModel, ValidationError

from app.core.enums import Role
from app.core.settings import get_settings


ALGORITHM = "HS256"


class AuthError(Exception):
    pass


class TokenClaims(BaseModel):
    model_config = {"extra": "ignore"}

    sub: str
    active_role: Role
    email: str | None = None


class AuthContext(BaseModel):
    user_id: int
    employee_id: str
    email: str
    stored_role: Role
    active_role: Role
    allowed_roles: list[Role]
    first_name: str
    last_name: str


def decode_token(token: str) -> TokenClaims:
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.app_secret_key, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError as exc:
        raise AuthError("Token expired") from exc
    except jwt.InvalidSignatureError as exc:
        # Dev fallback: accept tokens signed with the default secret when running locally.
        if settings.env == "development" and settings.app_secret_key != "change-me":
            try:
                payload = jwt.decode(token, "change-me", algorithms=[ALGORITHM])
                return TokenClaims.model_validate(payload)
            except jwt.PyJWTError:
                pass
        raise AuthError("Invalid token signature") from exc
    except jwt.DecodeError as exc:
        raise AuthError("Invalid token") from exc
    except jwt.PyJWTError as exc:  # pragma: no cover - depends on PyJWT internals
        raise AuthError("Invalid token") from exc

    try:
        return TokenClaims.model_validate(payload)
    except ValidationError as exc:
        raise AuthError("Invalid token claims") from exc


def encode_token(
    user_id: int,
    active_role: Role,
    email: str | None = None,
    expires_in_minutes: int = 60,
) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "active_role": active_role.value,
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=expires_in_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.app_secret_key, algorithm=ALGORITHM)
