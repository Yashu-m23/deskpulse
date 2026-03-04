from __future__ import annotations

from datetime import datetime, timedelta, timezone
import asyncio

from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker

from app.core.enums import (
    Category,
    Priority,
    Role,
    SlaBreachNotificationStatus,
    SlaBreachType,
    TicketStatus,
)
from app.core.settings import get_settings
from app.db.base import Base
from app.db.models import OnCallShift, SlaBreachNotification, SlaPolicy, Ticket, User
from app.services import automation, notifications
from tests.utils import make_password_hash


def _setup_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    automation.SessionLocal = SessionLocal
    return SessionLocal


def _seed_users(session):
    requester = User(
        employee_id="EMP-001",
        first_name="Req",
        last_name="User",
        email="req@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    agent = User(
        employee_id="EMP-002",
        first_name="Agent",
        last_name="User",
        email="agent@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    lead = User(
        employee_id="EMP-003",
        first_name="Lead",
        last_name="User",
        email="lead@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.TEAM_LEAD,
        is_active=True,
    )
    admin = User(
        employee_id="EMP-004",
        first_name="Admin",
        last_name="User",
        email="admin@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.IT_ADMIN,
        is_active=True,
    )
    session.add_all([requester, agent, lead, admin])
    session.flush()
    return requester, agent, lead, admin


def _enable_email(monkeypatch):
    monkeypatch.setenv("EMAIL_ENABLED", "true")
    get_settings.cache_clear()


def test_activity_auto_assign_p1_assigns_on_call_agent():
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, lead, _ = _seed_users(session)
        session.add(SlaPolicy(priority=Priority.P1, response_hours=1, resolution_hours=4))
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000001",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=None,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now + timedelta(hours=1),
            due_resolution_at=now + timedelta(hours=4),
            created_at=now,
            updated_at=now,
        )
        session.add(ticket)
        session.flush()
        session.add(
            OnCallShift(
                agent_id=agent.id,
                team_lead_id=lead.id,
                starts_at=now - timedelta(hours=1),
                ends_at=now + timedelta(hours=1),
            )
        )
        session.commit()

        asyncio.run(automation.activity_auto_assign_p1(ticket.id))

        session.refresh(ticket)
        assert ticket.assigned_agent_id == agent.id
    finally:
        session.close()


def test_activity_auto_close_closes_when_unchanged():
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, _, _, _ = _seed_users(session)
        session.add(SlaPolicy(priority=Priority.P1, response_hours=1, resolution_hours=4))
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000002",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.RESOLVED,
            assigned_agent_id=None,
            subject="Resolved issue",
            description="Fixed",
            due_response_at=now,
            due_resolution_at=now,
            resolved_at=now - timedelta(days=1),
            created_at=now - timedelta(days=2),
            updated_at=now - timedelta(days=1),
        )
        session.add(ticket)
        session.commit()

        asyncio.run(
            automation.activity_auto_close(ticket.id, ticket.resolved_at, ticket.updated_at)
        )

        session.refresh(ticket)
        assert ticket.status == TicketStatus.CLOSED
    finally:
        session.close()


def test_response_breach_sends_email_to_team_lead(monkeypatch):
    _enable_email(monkeypatch)
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, lead, _ = _seed_users(session)
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000003",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent.id,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now - timedelta(hours=1),
            due_resolution_at=now + timedelta(hours=4),
            created_at=now - timedelta(hours=2),
            updated_at=now - timedelta(hours=2),
        )
        session.add(ticket)
        session.flush()
        session.add(
            OnCallShift(
                agent_id=agent.id,
                team_lead_id=lead.id,
                starts_at=now - timedelta(hours=1),
                ends_at=now + timedelta(hours=1),
            )
        )
        session.commit()

        sent = {}

        def _fake_send(to_emails, subject, body):
            sent["to"] = to_emails
            sent["subject"] = subject
            sent["body"] = body

        monkeypatch.setattr(notifications, "send_email", _fake_send)

        asyncio.run(automation.activity_check_response_breach(ticket.id))

        assert sent["to"] == [lead.email]
        assert "SLA BREACH" in sent["subject"]
    finally:
        session.close()


def test_resolution_breach_falls_back_to_it_admins(monkeypatch):
    _enable_email(monkeypatch)
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, _, admin = _seed_users(session)
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000004",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent.id,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now + timedelta(hours=1),
            due_resolution_at=now - timedelta(hours=1),
            created_at=now - timedelta(hours=2),
            updated_at=now - timedelta(hours=2),
        )
        session.add(ticket)
        session.commit()

        sent = {}

        def _fake_send(to_emails, subject, body):
            sent["to"] = to_emails
            sent["subject"] = subject
            sent["body"] = body

        monkeypatch.setattr(notifications, "send_email", _fake_send)

        asyncio.run(automation.activity_check_resolution_breach(ticket.id))

        assert sent["to"] == [admin.email]
    finally:
        session.close()


def test_breach_no_recipients_logs_and_skips(monkeypatch):
    _enable_email(monkeypatch)
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, _, _ = _seed_users(session)
        session.query(User).filter(User.role == Role.IT_ADMIN).delete()
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000005",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent.id,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now - timedelta(hours=1),
            due_resolution_at=now + timedelta(hours=1),
            created_at=now - timedelta(hours=2),
            updated_at=now - timedelta(hours=2),
        )
        session.add(ticket)
        session.commit()

        called = {"count": 0}

        def _fake_send(*_args, **_kwargs):
            called["count"] += 1

        monkeypatch.setattr(notifications, "send_email", _fake_send)

        asyncio.run(automation.activity_check_response_breach(ticket.id))

        assert called["count"] == 0
    finally:
        session.close()


def test_no_breach_no_email(monkeypatch):
    _enable_email(monkeypatch)
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, lead, _ = _seed_users(session)
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000006",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent.id,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now + timedelta(hours=1),
            due_resolution_at=now + timedelta(hours=4),
            created_at=now - timedelta(hours=2),
            updated_at=now - timedelta(hours=2),
        )
        session.add(ticket)
        session.flush()
        session.add(
            OnCallShift(
                agent_id=agent.id,
                team_lead_id=lead.id,
                starts_at=now - timedelta(hours=1),
                ends_at=now + timedelta(hours=1),
            )
        )
        session.commit()

        called = {"count": 0}

        def _fake_send(*_args, **_kwargs):
            called["count"] += 1

        monkeypatch.setattr(notifications, "send_email", _fake_send)

        asyncio.run(automation.activity_check_response_breach(ticket.id))

        assert called["count"] == 0
    finally:
        session.close()


def test_breach_idempotency_prevents_duplicate_emails(monkeypatch):
    _enable_email(monkeypatch)
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, lead, _ = _seed_users(session)
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000007",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent.id,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now - timedelta(hours=1),
            due_resolution_at=now + timedelta(hours=4),
            created_at=now - timedelta(hours=2),
            updated_at=now - timedelta(hours=2),
        )
        session.add(ticket)
        session.flush()
        session.add(
            OnCallShift(
                agent_id=agent.id,
                team_lead_id=lead.id,
                starts_at=now - timedelta(hours=1),
                ends_at=now + timedelta(hours=1),
            )
        )
        session.add(
            SlaBreachNotification(
                ticket_id=ticket.id,
                breach_type=SlaBreachType.RESPONSE,
                status=SlaBreachNotificationStatus.SENT,
                sent_at=now,
            )
        )
        session.commit()

        called = {"count": 0}

        def _fake_send(*_args, **_kwargs):
            called["count"] += 1

        monkeypatch.setattr(notifications, "send_email", _fake_send)

        asyncio.run(automation.activity_check_response_breach(ticket.id))

        assert called["count"] == 0
    finally:
        session.close()


def test_smtp_failure_deletes_pending_and_allows_retry(monkeypatch):
    _enable_email(monkeypatch)
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, lead, _ = _seed_users(session)
        now = datetime.now(timezone.utc)
        ticket = Ticket(
            ticket_number="TKT-000008",
            requester_id=requester.id,
            category=Category.NETWORK,
            priority=Priority.P1,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent.id,
            subject="Network issue",
            description="Cannot connect",
            due_response_at=now - timedelta(hours=1),
            due_resolution_at=now + timedelta(hours=4),
            created_at=now - timedelta(hours=2),
            updated_at=now - timedelta(hours=2),
        )
        session.add(ticket)
        session.flush()
        session.add(
            OnCallShift(
                agent_id=agent.id,
                team_lead_id=lead.id,
                starts_at=now - timedelta(hours=1),
                ends_at=now + timedelta(hours=1),
            )
        )
        session.commit()

        calls = {"count": 0}

        def _fail_send(*_args, **_kwargs):
            calls["count"] += 1
            raise RuntimeError("smtp down")

        monkeypatch.setattr(notifications, "send_email", _fail_send)
        asyncio.run(automation.activity_check_response_breach(ticket.id))

        session.expire_all()
        pending = (
            session.query(SlaBreachNotification)
            .filter(
                SlaBreachNotification.ticket_id == ticket.id,
                SlaBreachNotification.breach_type == SlaBreachType.RESPONSE,
            )
            .first()
        )
        assert pending is None

        def _ok_send(*_args, **_kwargs):
            calls["count"] += 1

        monkeypatch.setattr(notifications, "send_email", _ok_send)
        asyncio.run(automation.activity_check_response_breach(ticket.id))

        session.expire_all()
        sent = (
            session.query(SlaBreachNotification)
            .filter(
                SlaBreachNotification.ticket_id == ticket.id,
                SlaBreachNotification.breach_type == SlaBreachType.RESPONSE,
            )
            .first()
        )
        assert sent is not None
        assert sent.status == SlaBreachNotificationStatus.SENT
        assert calls["count"] == 2
    finally:
        session.close()
