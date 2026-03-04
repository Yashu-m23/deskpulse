from __future__ import annotations

from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.enums import AssetStatus, Category, TicketStatus
from app.db.models import Asset, KbArticle, Ticket, TicketSatisfaction


OPEN_STATUSES = [
    TicketStatus.OPEN,
    TicketStatus.ASSIGNED,
    TicketStatus.IN_PROGRESS,
    TicketStatus.AWAITING_USER,
    TicketStatus.RESOLVED,
]


def _normalize_category(category: Category) -> str:
    if category == Category.ACCESS:
        return "ACCESS_REQUEST"
    return category.value


def _range_for_window(time_window: str, tz: ZoneInfo) -> tuple[datetime, datetime]:
    now = datetime.now(tz)
    end = datetime.combine(now.date() + timedelta(days=1), time.min, tzinfo=tz)
    days = 7 if time_window == "7d" else 30
    start = end - timedelta(days=days)
    return start, end


def normalize_dt(value: datetime | None, tz: ZoneInfo) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=tz)
    return value.astimezone(tz)


def _parse_datetime(value: str, tz: ZoneInfo) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=tz)
    return parsed


def get_summary(
    db: Session,
    time_window: str,
    timezone: str,
    start_override: str | None = None,
    end_override: str | None = None,
) -> dict[str, object]:
    tz = ZoneInfo(timezone)
    if start_override and end_override:
        range_start = _parse_datetime(start_override, tz)
        range_end = _parse_datetime(end_override, tz)
    else:
        range_start, range_end = _range_for_window(time_window, tz)

    created_query = (
        db.query(Ticket)
        .filter(Ticket.created_at >= range_start)
        .filter(Ticket.created_at < range_end)
    )

    created_total = created_query.count()

    created_by_priority = {
        priority.value: count
        for priority, count in db.query(Ticket.priority, func.count(Ticket.id))
        .filter(Ticket.created_at >= range_start)
        .filter(Ticket.created_at < range_end)
        .group_by(Ticket.priority)
        .all()
    }

    created_by_category = {
        _normalize_category(category): count
        for category, count in db.query(Ticket.category, func.count(Ticket.id))
        .filter(Ticket.created_at >= range_start)
        .filter(Ticket.created_at < range_end)
        .group_by(Ticket.category)
        .all()
    }

    open_query = db.query(Ticket).filter(Ticket.status.in_(OPEN_STATUSES))
    open_total = open_query.count()

    open_by_status = {
        status.value: count
        for status, count in db.query(Ticket.status, func.count(Ticket.id))
        .filter(Ticket.status.in_(OPEN_STATUSES))
        .group_by(Ticket.status)
        .all()
    }

    open_by_priority = {
        priority.value: count
        for priority, count in db.query(Ticket.priority, func.count(Ticket.id))
        .filter(Ticket.status.in_(OPEN_STATUSES))
        .group_by(Ticket.priority)
        .all()
    }

    now = datetime.now(tz)
    breach_response = 0
    breach_resolution = 0
    open_tickets = open_query.with_entities(
        Ticket.due_response_at,
        Ticket.due_resolution_at,
        Ticket.first_response_at,
        Ticket.resolved_at,
    ).all()

    for due_response_at, due_resolution_at, first_response_at, resolved_at in open_tickets:
        due_response_at = normalize_dt(due_response_at, tz)
        due_resolution_at = normalize_dt(due_resolution_at, tz)
        first_response_at = normalize_dt(first_response_at, tz)
        resolved_at = normalize_dt(resolved_at, tz)

        response_breached = False
        if due_response_at:
            if first_response_at:
                response_breached = first_response_at > due_response_at
            else:
                response_breached = now > due_response_at

        resolution_breached = False
        if due_resolution_at:
            if resolved_at:
                resolution_breached = resolved_at > due_resolution_at
            else:
                resolution_breached = now > due_resolution_at

        if response_breached:
            breach_response += 1
        if resolution_breached:
            breach_resolution += 1

    assets_total = db.query(func.count(Asset.id)).scalar() or 0
    assets_assigned = (
        db.query(func.count(Asset.id)).filter(Asset.status == AssetStatus.ASSIGNED).scalar() or 0
    )

    kb_total = db.query(func.count(KbArticle.id)).scalar() or 0
    kb_published = (
        db.query(func.count(KbArticle.id)).filter(KbArticle.is_published.is_(True)).scalar() or 0
    )

    satisfaction_avg = db.query(func.avg(TicketSatisfaction.rating)).scalar()
    satisfaction_count = db.query(func.count(TicketSatisfaction.ticket_id)).scalar() or 0

    return {
        "time_window": time_window,
        "timezone": timezone,
        "generated_at": datetime.utcnow().replace(tzinfo=ZoneInfo("UTC")),
        "range": {"start": range_start, "end": range_end},
        "tickets": {
            "created_in_window": {
                "total": created_total,
                "by_priority": created_by_priority,
                "by_category": created_by_category,
            },
            "open_now": {
                "total": open_total,
                "by_status": open_by_status,
                "by_priority": open_by_priority,
            },
        },
        "sla": {
            "breached_open_now": {
                "response": breach_response,
                "resolution": breach_resolution,
            }
        },
        "assets": {"total": assets_total, "assigned": assets_assigned},
        "kb": {"total": kb_total, "published": kb_published},
        "satisfaction": {"avg_rating": satisfaction_avg, "responses": satisfaction_count},
    }
