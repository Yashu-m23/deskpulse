from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import OnCallShift


def get_active_shift(db: Session, now: datetime) -> OnCallShift | None:
    return (
        db.execute(
            select(OnCallShift)
            .where(OnCallShift.starts_at <= now, OnCallShift.ends_at > now)
            .order_by(OnCallShift.starts_at.desc())
        )
        .scalars()
        .first()
    )
