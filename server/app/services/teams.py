from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Role
from app.db.models import User


class TeamAccessDeniedError(Exception):
    pass


def list_team_agents(
    db: Session,
    auth_context: AuthContext | None,
    department: str | None = None,
) -> list[User]:
    if auth_context is None:
        raise TeamAccessDeniedError("Team access denied")

    if auth_context.active_role == Role.TEAM_LEAD:
        lead = db.get(User, auth_context.user_id)
        if lead is None or not lead.department:
            return []
        department = lead.department
    elif auth_context.active_role == Role.IT_ADMIN:
        # Optional department filter for admins.
        department = department
    else:
        raise TeamAccessDeniedError("Team access denied")

    query = select(User).where(User.role == Role.SUPPORT_AGENT)
    if department:
        query = query.where(User.department == department)
    query = query.where(User.is_active.is_(True)).order_by(User.first_name.asc())
    return list(db.execute(query).scalars().all())
