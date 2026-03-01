from __future__ import annotations

try:
    from passlib.context import CryptContext  # type: ignore[import-untyped]
except ModuleNotFoundError:  # pragma: no cover - optional dependency for dev seed
    CryptContext = None


DEFAULT_BCRYPT_HASH = "$2b$12$2QdD42Or8Y6nVv6t2e3lUe3x4S9o8jKQpR5E4bF7o4rj1Z7b2qI6u"

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto") if CryptContext else None


def hash_password(plain_password: str) -> str:
    if _pwd_context is None:
        # Allows seeding without passlib; password verification will still require passlib.
        return DEFAULT_BCRYPT_HASH
    return _pwd_context.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    if _pwd_context is None:
        raise RuntimeError("passlib is required for password verification")
    return _pwd_context.verify(plain_password, password_hash)
