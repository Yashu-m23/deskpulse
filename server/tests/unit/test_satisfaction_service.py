from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.auth import AuthContext
from app.core.enums import Category, Priority, Role, TicketStatus
from app.core.schemas import TicketSatisfactionCreate
from app.db.base import Base
from app.db.models import Ticket, TicketSatisfaction, User
from app.services import satisfaction
from tests.utils import make_password_hash


def _setup_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autocommit=False, autoflush=False)


def _seed_requester(db, *, employee_id: str = "EMP-REQ", email: str = "req@example.com") -> User:
    user = User(
        employee_id=employee_id,
        first_name="Req",
        last_name="User",
        email=email,
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    db.add(user)
    db.commit()
    return user


def _seed_agent(db) -> User:
    user = User(
        employee_id="EMP-AGENT",
        first_name="Agent",
        last_name="User",
        email="agent@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    db.add(user)
    db.commit()
    return user


def _seed_ticket(db, requester_id: int, status: TicketStatus) -> Ticket:
    now = datetime.now(timezone.utc)
    ticket = Ticket(
        ticket_number="TKT-000001",
        requester_id=requester_id,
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
    return ticket


def test_rejects_non_terminal_ticket():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        ticket = _seed_ticket(db, requester.id, TicketStatus.OPEN)
        auth = AuthContext(
            user_id=requester.id,
            employee_id=requester.employee_id,
            email=requester.email,
            stored_role=Role.EMPLOYEE,
            active_role=Role.EMPLOYEE,
            allowed_roles=[Role.EMPLOYEE],
            first_name=requester.first_name,
            last_name=requester.last_name,
        )
        payload = TicketSatisfactionCreate(rating=5, comment=None)

        try:
            satisfaction.submit_satisfaction(db, ticket.id, payload, auth_context=auth)
            assert False, "Expected TicketNotClosedError"
        except satisfaction.TicketNotClosedError:
            assert True
    finally:
        db.close()


def test_rejects_non_requester():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        other = User(
            employee_id="EMP-OTHER",
            first_name="Other",
            last_name="User",
            email="other@example.com",
            password_hash=make_password_hash(),
            department="IT",
            manager_id=None,
            role=Role.EMPLOYEE,
            is_active=True,
        )
        db.add(other)
        db.commit()
        ticket = _seed_ticket(db, requester.id, TicketStatus.CLOSED)
        auth = AuthContext(
            user_id=other.id,
            employee_id=other.employee_id,
            email=other.email,
            stored_role=Role.EMPLOYEE,
            active_role=Role.EMPLOYEE,
            allowed_roles=[Role.EMPLOYEE],
            first_name=other.first_name,
            last_name=other.last_name,
        )
        payload = TicketSatisfactionCreate(rating=4, comment=None)

        try:
            satisfaction.submit_satisfaction(db, ticket.id, payload, auth_context=auth)
            assert False, "Expected SatisfactionAccessDeniedError"
        except satisfaction.SatisfactionAccessDeniedError:
            assert True
    finally:
        db.close()


def test_rejects_duplicate_submission():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        ticket = _seed_ticket(db, requester.id, TicketStatus.CLOSED)
        db.add(TicketSatisfaction(ticket_id=ticket.id, rating=5, submitted_by=requester.id))
        db.commit()
        auth = AuthContext(
            user_id=requester.id,
            employee_id=requester.employee_id,
            email=requester.email,
            stored_role=Role.EMPLOYEE,
            active_role=Role.EMPLOYEE,
            allowed_roles=[Role.EMPLOYEE],
            first_name=requester.first_name,
            last_name=requester.last_name,
        )
        payload = TicketSatisfactionCreate(rating=3, comment=None)

        try:
            satisfaction.submit_satisfaction(db, ticket.id, payload, auth_context=auth)
            assert False, "Expected SatisfactionAlreadySubmittedError"
        except satisfaction.SatisfactionAlreadySubmittedError:
            assert True
    finally:
        db.close()


def test_submit_satisfaction_success():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        ticket = _seed_ticket(db, requester.id, TicketStatus.CLOSED)
        auth = AuthContext(
            user_id=requester.id,
            employee_id=requester.employee_id,
            email=requester.email,
            stored_role=Role.EMPLOYEE,
            active_role=Role.EMPLOYEE,
            allowed_roles=[Role.EMPLOYEE],
            first_name=requester.first_name,
            last_name=requester.last_name,
        )
        payload = TicketSatisfactionCreate(rating=5, comment="Great")
        record = satisfaction.submit_satisfaction(db, ticket.id, payload, auth_context=auth)
        assert record.ticket_id == ticket.id
        assert record.rating == 5
    finally:
        db.close()


def test_submit_satisfaction_auto_closes_resolved_ticket():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        ticket = _seed_ticket(db, requester.id, TicketStatus.RESOLVED)
        auth = AuthContext(
            user_id=requester.id,
            employee_id=requester.employee_id,
            email=requester.email,
            stored_role=Role.EMPLOYEE,
            active_role=Role.EMPLOYEE,
            allowed_roles=[Role.EMPLOYEE],
            first_name=requester.first_name,
            last_name=requester.last_name,
        )
        payload = TicketSatisfactionCreate(rating=4, comment=None)
        satisfaction.submit_satisfaction(db, ticket.id, payload, auth_context=auth)

        refreshed = db.get(Ticket, ticket.id)
        assert refreshed is not None
        assert refreshed.status == TicketStatus.CLOSED
        assert refreshed.closed_at is not None
    finally:
        db.close()


def test_get_ticket_satisfaction_rejects_non_requester():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        other = _seed_requester(db, employee_id="EMP-OTHER", email="other@example.com")
        ticket = _seed_ticket(db, requester.id, TicketStatus.CLOSED)
        db.add(TicketSatisfaction(ticket_id=ticket.id, rating=5, submitted_by=requester.id))
        db.commit()

        auth = AuthContext(
            user_id=other.id,
            employee_id=other.employee_id,
            email=other.email,
            stored_role=Role.EMPLOYEE,
            active_role=Role.EMPLOYEE,
            allowed_roles=[Role.EMPLOYEE],
            first_name=other.first_name,
            last_name=other.last_name,
        )

        try:
            satisfaction.get_ticket_satisfaction(db, ticket.id, auth_context=auth)
            assert False, "Expected SatisfactionAccessDeniedError"
        except satisfaction.SatisfactionAccessDeniedError:
            assert True
    finally:
        db.close()


def test_list_responses_agent_scope():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        requester = _seed_requester(db)
        agent = _seed_agent(db)
        ticket = _seed_ticket(db, requester.id, TicketStatus.CLOSED)
        ticket.assigned_agent_id = agent.id
        db.add(ticket)
        db.add(TicketSatisfaction(ticket_id=ticket.id, rating=4, submitted_by=requester.id))
        db.commit()

        auth = AuthContext(
            user_id=agent.id,
            employee_id=agent.employee_id,
            email=agent.email,
            stored_role=Role.SUPPORT_AGENT,
            active_role=Role.SUPPORT_AGENT,
            allowed_roles=[Role.SUPPORT_AGENT],
            first_name=agent.first_name,
            last_name=agent.last_name,
        )
        rows = satisfaction.list_responses(db, auth_context=auth)
        assert len(rows) == 1
        assert rows[0][0].ticket_id == ticket.id
    finally:
        db.close()
