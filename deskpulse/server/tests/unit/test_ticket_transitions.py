from collections.abc import Generator
from datetime import datetime, timezone

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.enums import Category, Priority, TicketStatus
from app.db.base import Base
from app.db.models import Ticket
from app.services import tickets as ticket_service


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


def _make_ticket(db: Session, status: TicketStatus) -> Ticket:
    now = datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc)
    ticket = Ticket(
        ticket_number="TKT-999999",
        requester_id=1,
        category=Category.SOFTWARE,
        priority=Priority.P3,
        status=status,
        assigned_agent_id=None,
        subject="Test",
        description="Test",
        due_response_at=now,
        due_resolution_at=now,
        created_at=now,
        updated_at=now,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


def test_invalid_transition_rejected(db_session: Session) -> None:
    ticket = _make_ticket(db_session, TicketStatus.OPEN)
    with pytest.raises(ticket_service.InvalidTransitionError):
        ticket_service.update_status(db_session, ticket.id, TicketStatus.RESOLVED)


def test_valid_transition_path(db_session: Session) -> None:
    ticket = _make_ticket(db_session, TicketStatus.ASSIGNED)
    ticket_service.update_status(db_session, ticket.id, TicketStatus.IN_PROGRESS)
    ticket_service.update_status(db_session, ticket.id, TicketStatus.RESOLVED)
    ticket_service.update_status(db_session, ticket.id, TicketStatus.CLOSED)


def test_noop_transition_allowed(db_session: Session) -> None:
    ticket = _make_ticket(db_session, TicketStatus.IN_PROGRESS)
    ticket_service.update_status(db_session, ticket.id, TicketStatus.IN_PROGRESS)
