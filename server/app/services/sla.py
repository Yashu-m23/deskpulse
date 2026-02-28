from __future__ import annotations

from datetime import date, datetime

from sqlalchemy.orm import Session

from app.core.enums import Category, Priority
from app.core.sla_clock import add_business_hours
from app.db.models import Holiday, SlaPolicy, Ticket


CATEGORY_PRIORITY_MAP: dict[Category, Priority] = {
    Category.NETWORK: Priority.P1,
    Category.ACCESS: Priority.P2,
    Category.HARDWARE: Priority.P2,
    Category.SOFTWARE: Priority.P3,
}


def get_policy(db: Session, priority: Priority) -> SlaPolicy:
    policy = db.get(SlaPolicy, priority)
    if policy is None:
        raise ValueError(f"SLA policy not found for priority {priority}")
    return policy


def map_priority(category: Category) -> Priority:
    return CATEGORY_PRIORITY_MAP[category]


def get_holiday_dates(db: Session) -> set[date]:
    return {row[0] for row in db.query(Holiday.date).all()}


def compute_due_dates(
    db: Session, created_at: datetime, priority: Priority
) -> tuple[datetime, datetime]:
    policy = get_policy(db, priority)
    holidays = get_holiday_dates(db)
    due_response_at = add_business_hours(created_at, policy.response_hours, holidays)
    due_resolution_at = add_business_hours(created_at, policy.resolution_hours, holidays)
    return due_response_at, due_resolution_at


def recompute_response_due(db: Session, ticket: Ticket, now: datetime) -> datetime:
    policy = get_policy(db, ticket.priority)
    holidays = get_holiday_dates(db)
    return add_business_hours(now, policy.response_hours, holidays)
