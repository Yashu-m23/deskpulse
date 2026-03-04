from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import UserRead
from app.db.session import get_db
from app.services import users as user_service

router = APIRouter(tags=["users"], prefix="/users")


@router.get("", response_model=list[UserRead])
def search_users(
    q: str,
    active_only: bool = True,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> list[UserRead]:
    del auth_context
    users = user_service.search_users(db, q, active_only=active_only)
    return [UserRead.model_validate(user) for user in users]
