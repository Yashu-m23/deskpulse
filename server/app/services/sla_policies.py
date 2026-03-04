from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.enums import Priority
from app.db.models import SlaPolicy


class SlaPolicyNotFoundError(Exception):
    pass


def validate_policy_hours(response_hours: int, resolution_hours: int) -> dict[str, str]:
    errors: dict[str, str] = {}
    if response_hours < 1:
        errors["response_hours"] = "Must be >= 1"
    if resolution_hours < 1:
        errors["resolution_hours"] = "Must be >= 1"
    if response_hours >= 1 and resolution_hours >= 1 and response_hours > resolution_hours:
        errors["response_hours"] = "Must be <= resolution_hours"
    return errors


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
