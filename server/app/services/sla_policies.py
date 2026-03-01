from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.enums import Priority
from app.db.models import SlaPolicy


class SlaPolicyNotFoundError(Exception):
    pass


def list_policies(db: Session) -> list[SlaPolicy]:
    return db.query(SlaPolicy).order_by(SlaPolicy.priority).all()


def get_policy(db: Session, priority: Priority) -> SlaPolicy:
    policy = db.get(SlaPolicy, priority)
    if policy is None:
        raise SlaPolicyNotFoundError(f"SLA policy not found for priority {priority.value}")
    return policy


def update_policy(
    db: Session,
    priority: Priority,
    response_hours: int,
    resolution_hours: int,
) -> SlaPolicy:
    policy = get_policy(db, priority)
    policy.response_hours = response_hours
    policy.resolution_hours = resolution_hours
    db.commit()
    db.refresh(policy)
    return policy
