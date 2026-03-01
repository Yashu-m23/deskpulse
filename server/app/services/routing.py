from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.enums import Role
from app.core.settings import get_settings
from app.db.models import User


def resolve_department_assignee(db: Session, department: str) -> User | None:
    mapping = get_settings().department_routing_map_dict
    key = department.strip().lower()
    if not key or key not in mapping:
        return None

    target = mapping[key]
    user = db.query(User).filter(User.employee_id == target).first()
    if user is None and target.isdigit():
        user = db.get(User, int(target))
    if user is None:
        return None
    if user.role != Role.SUPPORT_AGENT or not user.is_active:
        return None
    return user
