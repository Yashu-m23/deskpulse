from datetime import datetime, timezone

import pytest
from sqlalchemy import create_engine
from collections.abc import Generator

from sqlalchemy.orm import Session, sessionmaker

from app.core.enums import Category, Priority, TicketStatus
from app.core.sla_clock import add_business_hours
from app.db.base import Base
from app.db.models import Holiday, SlaPolicy, Ticket
from app.services import sla as sla_service


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def test_map_priority() -> None:
    assert sla_service.map_priority(Category.NETWORK) == Priority.P1
    assert sla_service.map_priority(Category.ACCESS) == Priority.P2
    assert sla_service.map_priority(Category.HARDWARE) == Priority.P2
    assert sla_service.map_priority(Category.SOFTWARE) == Priority.P3


def test_compute_due_dates(db_session: Session) -> None:
    holiday_date = datetime(2026, 3, 2, tzinfo=timezone.utc).date()
    db_session.add(Holiday(date=holiday_date, name="Holiday"))
    db_session.add(SlaPolicy(priority=Priority.P1, response_hours=1, resolution_hours=4))
    db_session.commit()

    created_at = datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc)
    due_response, due_resolution = sla_service.compute_due_dates(
        db_session, created_at, Priority.P1
    )

    assert due_response == add_business_hours(created_at, 1, {holiday_date})
    assert due_resolution == add_business_hours(created_at, 4, {holiday_date})


def test_compute_due_dates_p4_resolution_week(db_session: Session) -> None:
    db_session.add(SlaPolicy(priority=Priority.P4, response_hours=24, resolution_hours=45))
    db_session.commit()

    created_at = datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc)
    due_response, due_resolution = sla_service.compute_due_dates(
        db_session, created_at, Priority.P4
    )

    assert due_response == add_business_hours(created_at, 24, set())
    assert due_resolution == add_business_hours(created_at, 45, set())


def test_recompute_response_due_resets_full_policy(db_session: Session) -> None:
    db_session.add(SlaPolicy(priority=Priority.P1, response_hours=2, resolution_hours=4))
    db_session.commit()

    ticket = Ticket(
        ticket_number="TKT-000001",
        requester_id=1,
        category=Category.NETWORK,
        priority=Priority.P1,
        status=TicketStatus.OPEN,
        assigned_agent_id=None,
        subject="Network down",
        description="All users offline",
        due_response_at=datetime(2026, 3, 2, 11, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 2, 13, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )

    now = datetime(2026, 3, 2, 15, 0, tzinfo=timezone.utc)
    new_due = sla_service.recompute_response_due(db_session, ticket, now)
    assert new_due == add_business_hours(now, 2, set())
