from __future__ import annotations

from datetime import datetime

from sqlalchemy import and_, select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import OnCallShiftCreate, OnCallShiftUpdate
from app.db.models import OnCallShift


class OnCallShiftNotFoundError(Exception):
    pass


class OnCallShiftOverlapError(Exception):
    pass


class OnCallShiftAccessDeniedError(Exception):
    pass


def _authorize(auth_context: AuthContext | None) -> None:
    if auth_context is None:
        raise OnCallShiftAccessDeniedError("On-call shift access denied")
    if auth_context.active_role not in {Role.TEAM_LEAD, Role.IT_ADMIN}:
        raise OnCallShiftAccessDeniedError("On-call shift access denied")


def _validate_time_range(starts_at: datetime, ends_at: datetime) -> None:
    if starts_at >= ends_at:
        raise ValueError("starts_at must be before ends_at")


def _ensure_no_overlap(
    db: Session,
    starts_at: datetime,
    ends_at: datetime,
    exclude_id: int | None = None,
) -> None:
    query = select(OnCallShift).where(
        and_(OnCallShift.starts_at < ends_at, starts_at < OnCallShift.ends_at)
    )
    if exclude_id is not None:
        query = query.where(OnCallShift.id != exclude_id)
    exists = db.execute(query.limit(1)).scalars().first()
    if exists is not None:
        raise OnCallShiftOverlapError("On-call shift overlaps existing shift")


def create_shift(
    db: Session, payload: OnCallShiftCreate, auth_context: AuthContext | None = None
) -> OnCallShift:
    _authorize(auth_context)
    _validate_time_range(payload.starts_at, payload.ends_at)
    _ensure_no_overlap(db, payload.starts_at, payload.ends_at)

    shift = OnCallShift(
        agent_id=payload.agent_id,
        team_lead_id=payload.team_lead_id,
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
    )
    db.add(shift)
    db.commit()
    db.refresh(shift)
    return shift


def list_shifts(db: Session) -> list[OnCallShift]:
    return list(db.execute(select(OnCallShift).order_by(OnCallShift.starts_at.desc())).scalars())


def get_shift(db: Session, shift_id: int) -> OnCallShift:
    shift = db.get(OnCallShift, shift_id)
    if shift is None:
        raise OnCallShiftNotFoundError(f"On-call shift {shift_id} not found")
    return shift


def update_shift(
    db: Session,
    shift_id: int,
    payload: OnCallShiftUpdate,
    auth_context: AuthContext | None = None,
) -> OnCallShift:
    _authorize(auth_context)
    shift = get_shift(db, shift_id)

    starts_at = payload.starts_at if payload.starts_at is not None else shift.starts_at
    ends_at = payload.ends_at if payload.ends_at is not None else shift.ends_at
    _validate_time_range(starts_at, ends_at)
    _ensure_no_overlap(db, starts_at, ends_at, exclude_id=shift.id)

    if payload.agent_id is not None:
        shift.agent_id = payload.agent_id
    if payload.team_lead_id is not None:
        shift.team_lead_id = payload.team_lead_id
    shift.starts_at = starts_at
    shift.ends_at = ends_at

    db.commit()
    db.refresh(shift)
    return shift
