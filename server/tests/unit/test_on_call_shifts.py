from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.auth import AuthContext
from app.core.enums import Role
from app.db.base import Base
from app.db.models import OnCallShift
from app.services.on_call import get_active_shift
from app.core.schemas import OnCallShiftCreate
from app.services import on_call_shifts


def _setup_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autocommit=False, autoflush=False)


def test_active_shift_returns_latest_start():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        db.add(
            OnCallShift(
                agent_id=1,
                team_lead_id=2,
                starts_at=now - timedelta(hours=2),
                ends_at=now + timedelta(hours=2),
            )
        )
        db.add(
            OnCallShift(
                agent_id=3,
                team_lead_id=4,
                starts_at=now - timedelta(hours=1),
                ends_at=now + timedelta(hours=1),
            )
        )
        db.commit()

        active = get_active_shift(db, now)
        assert active is not None
        assert active.agent_id == 3
    finally:
        db.close()


def test_create_shift_rejects_overlap():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        db.add(
            OnCallShift(
                agent_id=1,
                team_lead_id=2,
                starts_at=now,
                ends_at=now + timedelta(hours=4),
            )
        )
        db.commit()
        auth = AuthContext(
            user_id=2,
            employee_id="EMP-2",
            email="lead@example.com",
            stored_role=Role.TEAM_LEAD,
            active_role=Role.TEAM_LEAD,
            allowed_roles=[Role.EMPLOYEE, Role.TEAM_LEAD],
            first_name="Test",
            last_name="Lead",
        )

        payload = OnCallShiftCreate(
            agent_id=3,
            team_lead_id=2,
            starts_at=now + timedelta(hours=1),
            ends_at=now + timedelta(hours=3),
        )

        try:
            on_call_shifts.create_shift(db, payload, auth_context=auth)
            assert False, "Expected overlap error"
        except on_call_shifts.OnCallShiftOverlapError:
            assert True
    finally:
        db.close()
