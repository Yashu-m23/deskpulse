from collections.abc import Generator
from datetime import datetime, timezone

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.enums import Category, Priority, Role, TicketStatus
from app.db.base import Base
from app.db.models import Ticket, User
from app.services import tickets as ticket_service
from app.services import automation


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


def _make_user(db: Session) -> User:
    user = User(
        employee_id="EMP-0001",
        first_name="Test",
        last_name="Agent",
        email="agent@example.com",
        password_hash="hashed",
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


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


def test_assign_ticket_can_skip_p1_auto_assign_cancel(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    ticket = _make_ticket(db_session, TicketStatus.OPEN)
    agent = _make_user(db_session)
    calls: list[tuple[int, list[str]]] = []

    def _record_cancel(ticket_id: int, suffixes: list[str]) -> None:
        calls.append((ticket_id, suffixes))

    monkeypatch.setattr(automation, "cancel_ticket_workflows", _record_cancel)

    ticket_service.assign_ticket(
        db_session,
        ticket_id=ticket.id,
        assigned_agent_id=agent.id,
        assigned_by=agent.id,
        cancel_p1_auto_assign=False,
    )

    assert calls == []
