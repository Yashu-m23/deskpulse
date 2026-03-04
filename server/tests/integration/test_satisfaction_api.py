from __future__ import annotations

from datetime import datetime, timezone

import pytest
from sqlalchemy.orm import Session

from app.core.enums import Category, Priority, Role, TicketStatus
from app.db.models import Ticket, TicketSatisfaction, User
from tests.utils import make_auth_header, make_password_hash


def _seed_requester(db_session: Session) -> User:
    user = User(
        employee_id="EMP-REQ",
        first_name="Req",
        last_name="User",
        email="req@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


def _seed_lead(db_session: Session) -> User:
    user = User(
        employee_id="EMP-LEAD",
        first_name="Lead",
        last_name="User",
        email="lead@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.TEAM_LEAD,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


def _seed_agent(db_session: Session) -> User:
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
    db_session.add(user)
    db_session.commit()
    return user


def _seed_ticket(
    db_session: Session,
    requester_id: int,
    status: TicketStatus,
    routing_department: str | None = None,
) -> Ticket:
    now = datetime.now(timezone.utc)
    ticket = Ticket(
        ticket_number="TKT-000010",
        requester_id=requester_id,
        category=Category.SOFTWARE,
        priority=Priority.P3,
        status=status,
        assigned_agent_id=None,
        routing_department=routing_department,
        routing_reason=None,
        subject="Test",
        description="Test",
        due_response_at=now,
        due_resolution_at=now,
        created_at=now,
        updated_at=now,
    )
    db_session.add(ticket)
    db_session.commit()
    return ticket


@pytest.mark.anyio
async def test_submit_satisfaction_success(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    ticket = _seed_ticket(db_session, requester.id, TicketStatus.CLOSED)

    resp = await client.post(
        f"/tickets/{ticket.id}/satisfaction",
        json={
            "rating": 5,
            "comment": "Great",
        },
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["ticket_id"] == ticket.id
    assert data["rating"] == 5


@pytest.mark.anyio
async def test_rejects_non_terminal(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    ticket = _seed_ticket(db_session, requester.id, TicketStatus.OPEN)

    resp = await client.post(
        f"/tickets/{ticket.id}/satisfaction",
        json={
            "rating": 5,
            "comment": None,
        },
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert resp.status_code == 400


@pytest.mark.anyio
async def test_rejects_non_requester(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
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
    db_session.add(other)
    db_session.commit()
    ticket = _seed_ticket(db_session, requester.id, TicketStatus.CLOSED)

    resp = await client.post(
        f"/tickets/{ticket.id}/satisfaction",
        json={
            "rating": 5,
            "comment": None,
        },
        headers=make_auth_header(other.id, Role.EMPLOYEE, email=other.email),
    )
    assert resp.status_code == 403


@pytest.mark.anyio
async def test_rejects_duplicate(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    ticket = _seed_ticket(db_session, requester.id, TicketStatus.CLOSED)
    db_session.add(TicketSatisfaction(ticket_id=ticket.id, rating=4, submitted_by=requester.id))
    db_session.commit()

    resp = await client.post(
        f"/tickets/{ticket.id}/satisfaction",
        json={
            "rating": 5,
            "comment": None,
        },
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert resp.status_code == 409


@pytest.mark.anyio
async def test_summary_endpoint(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    lead = _seed_lead(db_session)
    ticket = _seed_ticket(
        db_session, requester.id, TicketStatus.CLOSED, routing_department=lead.department
    )
    db_session.add(TicketSatisfaction(ticket_id=ticket.id, rating=4, submitted_by=requester.id))
    db_session.commit()

    resp = await client.get(
        "/satisfaction/summary",
        headers=make_auth_header(lead.id, Role.TEAM_LEAD, email=lead.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 1


@pytest.mark.anyio
async def test_summary_agent_scope(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    agent = _seed_agent(db_session)
    ticket = _seed_ticket(
        db_session,
        requester.id,
        TicketStatus.CLOSED,
        routing_department=agent.department,
    )
    ticket.assigned_agent_id = agent.id
    db_session.add(ticket)
    db_session.add(TicketSatisfaction(ticket_id=ticket.id, rating=4, submitted_by=requester.id))
    db_session.commit()

    resp = await client.get(
        "/satisfaction/summary",
        headers=make_auth_header(agent.id, Role.SUPPORT_AGENT, email=agent.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 1


@pytest.mark.anyio
async def test_summary_empty(client, db_session: Session) -> None:
    lead = _seed_lead(db_session)

    resp = await client.get(
        "/satisfaction/summary",
        headers=make_auth_header(lead.id, Role.TEAM_LEAD, email=lead.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["items"] == []
    assert data["total"] == 0


@pytest.mark.anyio
async def test_ticket_satisfaction_read(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    ticket = _seed_ticket(db_session, requester.id, TicketStatus.CLOSED)
    db_session.add(TicketSatisfaction(ticket_id=ticket.id, rating=5, submitted_by=requester.id))
    db_session.commit()

    resp = await client.get(
        f"/tickets/{ticket.id}/satisfaction",
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["ticket_id"] == ticket.id
    assert data["rating"] == 5


@pytest.mark.anyio
async def test_satisfaction_responses_list(client, db_session: Session) -> None:
    requester = _seed_requester(db_session)
    agent = _seed_agent(db_session)
    ticket = _seed_ticket(
        db_session, requester.id, TicketStatus.CLOSED, routing_department=agent.department
    )
    ticket.assigned_agent_id = agent.id
    db_session.add(ticket)
    db_session.add(TicketSatisfaction(ticket_id=ticket.id, rating=4, submitted_by=requester.id))
    db_session.commit()

    resp = await client.get(
        "/satisfaction/responses",
        headers=make_auth_header(agent.id, Role.SUPPORT_AGENT, email=agent.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 1
