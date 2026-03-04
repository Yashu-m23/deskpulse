from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import UserRead
from app.db.session import get_db
from app.services import teams as team_service

router = APIRouter(tags=["teams"], prefix="/teams")


@router.get("/me/agents", response_model=list[UserRead])
def list_team_agents(
    department: str | None = None,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD, Role.IT_ADMIN)),
) -> list[UserRead]:
    try:
        agents = team_service.list_team_agents(db, auth_context=auth_context, department=department)
    except team_service.TeamAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return [UserRead.model_validate(agent) for agent in agents]
