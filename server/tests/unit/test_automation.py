from __future__ import annotations

from datetime import datetime, timedelta, timezone
import asyncio

from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker

from app.core.enums import Category, Priority, Role, TicketStatus
from app.db.base import Base
from app.db.models import OnCallShift, SlaPolicy, Ticket, User
from app.services import automation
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
    session.add_all([requester, agent, lead])
    session.flush()
    return requester, agent, lead


def test_activity_auto_assign_p1_assigns_on_call_agent():
    SessionLocal = _setup_db()
    session = SessionLocal()
    try:
        requester, agent, lead = _seed_users(session)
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
        requester, _, _ = _seed_users(session)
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
