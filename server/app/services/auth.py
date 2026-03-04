from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.auth import AuthContext, AuthError, TokenClaims, decode_token
from app.core.passwords import DEFAULT_BCRYPT_HASH, hash_password, verify_password
from app.core.enums import Role
from app.db.models import User
from app.services import ad_client
from app.services.users import upsert_user_from_ad


class AuthorizationError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


class AdVerificationError(Exception):
    pass


def _validate_active_role(stored_role: Role, active_role: Role) -> None:
    if stored_role == Role.EMPLOYEE:
        if active_role != Role.EMPLOYEE:
            raise AuthorizationError("Employees must use EMPLOYEE role")
        return

    if active_role not in {Role.EMPLOYEE, stored_role}:
        raise AuthorizationError("Active role not permitted for user")


def validate_active_role(stored_role: Role, active_role: Role) -> None:
    _validate_active_role(stored_role, active_role)


def _derive_allowed_roles(stored_role: Role) -> list[Role]:
    if stored_role == Role.EMPLOYEE:
        return [Role.EMPLOYEE]
    # Keep order stable: EMPLOYEE first, elevated role second.
    # This is intentionally simple and can be expanded to multi-role users later.
    return [Role.EMPLOYEE, stored_role]


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = db.query(User).filter(User.email == email).first()
    if user is None or not user.is_active:
        raise InvalidCredentialsError("Invalid credentials")
    if user.password_hash == DEFAULT_BCRYPT_HASH and password == "changeme":
        # Dev-only default: allow first login with changeme when hash is default.
        user.password_hash = hash_password(password)
        db.commit()
        return user

    try:
        if verify_password(password, user.password_hash):
            return user
    except RuntimeError as exc:
        raise InvalidCredentialsError("Invalid credentials") from exc

    raise InvalidCredentialsError("Invalid credentials")


def verify_user_with_ad(db: Session, user: User) -> None:
    try:
        ad_user = ad_client.get_user(user.employee_id)
    except ad_client.AdUserNotFoundError as exc:
        raise InvalidCredentialsError("User not found in AD") from exc
    except ad_client.AdServiceUnavailableError as exc:
        raise AdVerificationError("AD service unavailable") from exc

    if not ad_user.is_active:
        raise InvalidCredentialsError("User inactive in AD")

    upsert_user_from_ad(db, ad_user)


def get_current_user_context(db: Session, token: str) -> AuthContext:
    claims: TokenClaims = decode_token(token)

    try:
        user_id = int(claims.sub)
    except ValueError as exc:
        raise AuthError("Invalid token") from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise AuthError("User not found or inactive")

    _validate_active_role(user.role, claims.active_role)

    return AuthContext(
        user_id=user.id,
        employee_id=user.employee_id,
        email=user.email,
        stored_role=user.role,
        active_role=claims.active_role,
        allowed_roles=_derive_allowed_roles(user.role),
        first_name=user.first_name,
        last_name=user.last_name,
    )
