from __future__ import annotations

from datetime import datetime, timezone

import pytest
from sqlalchemy.orm import Session

from app.core.enums import Category, Priority, Role, TicketStatus
from app.core.settings import get_settings
from app.services import ad_client
from app.db.models import KbArticle, SlaPolicy, Ticket, TicketMessage, User
from tests.utils import make_auth_header, make_password_hash


def _seed_users(db_session: Session) -> tuple[int, int, int]:
    requester = User(
        employee_id="EMP-100",
        first_name="Ava",
        last_name="Ng",
        email="ava@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    agent = User(
        employee_id="EMP-200",
        first_name="Max",
        last_name="Ray",
        email="max@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    lead = User(
        employee_id="EMP-300",
        first_name="Nova",
        last_name="Lee",
        email="nova@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.TEAM_LEAD,
        is_active=True,
    )
    db_session.add_all([requester, agent, lead])
    db_session.commit()
    return requester.id, agent.id, lead.id


def _seed_policies(db_session: Session) -> None:
    db_session.add_all(
        [
            SlaPolicy(priority=Priority.P1, response_hours=1, resolution_hours=4),
            SlaPolicy(priority=Priority.P2, response_hours=4, resolution_hours=24),
            SlaPolicy(priority=Priority.P3, response_hours=8, resolution_hours=72),
        ]
    )
    db_session.commit()


@pytest.mark.anyio
async def test_create_ticket_auto_priority(monkeypatch, client, db_session: Session) -> None:
    _seed_policies(db_session)
    requester = User(
        employee_id="EMP-0001",
        first_name="Ava",
        last_name="Ng",
        email="ava@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    db_session.add(requester)
    db_session.commit()

    dummy = ad_client.AdUser(
        employee_id="EMP-0001",
        first_name="Ava",
        last_name="Ng",
        email="ava@example.com",
        department="IT",
        manager_employee_id=None,
        is_active=True,
    )

    def fake_get_user(employee_id: str):
        return dummy

    monkeypatch.setattr(ad_client, "get_user", fake_get_user)

    payload = {
        "employee_id": "EMP-0001",
        "category": Category.SOFTWARE.value,
        "subject": "VPN down",
        "description": "VPN fails to connect",
    }
    response = await client.post(
        "/tickets",
        json=payload,
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert response.status_code == 200
    data = response.json()

    assert data["priority"] == Priority.P3.value
    assert data["status"] == TicketStatus.OPEN.value
    assert data["ticket_number"].startswith("TKT-")
    assert data["due_response_at"]
    assert data["due_resolution_at"]
    assert isinstance(data["response_breached"], bool)
    assert isinstance(data["resolution_breached"], bool)
    assert "kb_suggestions" in data


@pytest.mark.anyio
async def test_department_routing_assigns_agent(monkeypatch, client, db_session: Session) -> None:
    _seed_policies(db_session)
    requester = User(
        employee_id="EMP-0002",
        first_name="Ben",
        last_name="User",
        email="ben@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    agent = User(
        employee_id="EMP-9001",
        first_name="Sam",
        last_name="Agent",
        email="sam@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    db_session.add_all([requester, agent])
    db_session.commit()

    dummy = ad_client.AdUser(
        employee_id="EMP-0002",
        first_name="Ben",
        last_name="User",
        email="ben@example.com",
        department="IT",
        manager_employee_id=None,
        is_active=True,
    )

    def fake_get_user(employee_id: str):
        return dummy

    monkeypatch.setattr(ad_client, "get_user", fake_get_user)
    monkeypatch.setenv("DEPARTMENT_ROUTING_MAP", '{"it": "EMP-9001"}')
    get_settings.cache_clear()

    payload = {
        "employee_id": "EMP-0002",
        "category": Category.SOFTWARE.value,
        "subject": "VPN down",
        "description": "VPN fails to connect",
    }

    response = await client.post(
        "/tickets",
        json=payload,
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["assigned_agent_id"] is None
    assert data["status"] == TicketStatus.OPEN.value
    assert data["routing_reason"] is None
    assert data["routing_department"] == "IT"


@pytest.mark.anyio
async def test_assign_ticket_does_not_reset_response_due(client, db_session: Session) -> None:
    requester_id, agent_id, lead_id = _seed_users(db_session)
    _seed_policies(db_session)

    ticket = Ticket(
        ticket_number="TKT-000010",
        requester_id=requester_id,
        category=Category.ACCESS,
        priority=Priority.P2,
        status=TicketStatus.OPEN,
        assigned_agent_id=None,
        routing_department="IT",
        subject="Access",
        description="Need repo access",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 3, 12, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    original_due = ticket.due_response_at
    response = await client.post(
        f"/tickets/{ticket.id}/assign",
        json={"assigned_agent_id": agent_id, "assigned_by": lead_id},
        headers=make_auth_header(lead_id, Role.TEAM_LEAD),
    )
    assert response.status_code == 200
    data = response.json()

    assert data["assigned_agent_id"] == agent_id
    assert data["status"] == TicketStatus.ASSIGNED.value
    assert data["due_response_at"]
    assert data["due_response_at"] == original_due.isoformat()


@pytest.mark.anyio
async def test_create_ticket_requires_kb_ack(monkeypatch, client, db_session: Session) -> None:
    _seed_policies(db_session)
    requester = User(
        employee_id="EMP-0100",
        first_name="Ava",
        last_name="Requester",
        email="ava.req@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    admin = User(
        employee_id="EMP-9900",
        first_name="Ivy",
        last_name="Admin",
        email="ivy.admin@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.IT_ADMIN,
        is_active=True,
    )
    db_session.add_all([requester, admin])
    db_session.commit()

    article = KbArticle(
        title="VPN down",
        content="Restart the VPN client and verify network access.",
        category=Category.SOFTWARE,
        search_keywords="vpn down",
        search_vector=None,
        is_published=True,
        created_by=admin.id,
    )
    db_session.add(article)
    db_session.commit()

    dummy = ad_client.AdUser(
        employee_id="EMP-0100",
        first_name="Ava",
        last_name="Requester",
        email="ava.req@example.com",
        department="IT",
        manager_employee_id=None,
        is_active=True,
    )

    def fake_get_user(employee_id: str):
        return dummy

    monkeypatch.setattr(ad_client, "get_user", fake_get_user)

    payload = {
        "employee_id": "EMP-0100",
        "category": Category.SOFTWARE.value,
        "subject": "VPN down",
        "description": "VPN fails to connect",
    }

    response = await client.post(
        "/tickets",
        json=payload,
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert response.status_code == 409
    detail = response.json()["detail"]
    assert detail["requires_kb_ack"] is True
    assert detail["kb_suggestions"]

    payload_with_ack = {**payload, "kb_acknowledged": True}
    ok_response = await client.post(
        "/tickets",
        json=payload_with_ack,
        headers=make_auth_header(requester.id, Role.EMPLOYEE, email=requester.email),
    )
    assert ok_response.status_code == 200
    data = ok_response.json()
    assert data["status"] == TicketStatus.OPEN.value
    assert data["kb_suggestions"]


@pytest.mark.anyio
async def test_team_lead_scope_includes_department_and_assigned_agents(
    client, db_session: Session
) -> None:
    _seed_policies(db_session)
    requester_it = User(
        employee_id="EMP-0200",
        first_name="Ivy",
        last_name="Requester",
        email="ivy.req@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    requester_hr = User(
        employee_id="EMP-0201",
        first_name="Hana",
        last_name="Requester",
        email="hana.req@example.com",
        password_hash=make_password_hash(),
        department="HR",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    lead = User(
        employee_id="EMP-0202",
        first_name="Liam",
        last_name="Lead",
        email="liam.lead@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.TEAM_LEAD,
        is_active=True,
    )
    agent_it = User(
        employee_id="EMP-0203",
        first_name="Alex",
        last_name="Agent",
        email="alex.agent@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    agent_hr = User(
        employee_id="EMP-0204",
        first_name="Harper",
        last_name="Agent",
        email="harper.agent@example.com",
        password_hash=make_password_hash(),
        department="HR",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    db_session.add_all([requester_it, requester_hr, lead, agent_it, agent_hr])
    db_session.commit()

    now = datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc)
    tickets = [
        Ticket(
            ticket_number="TKT-100001",
            requester_id=requester_it.id,
            category=Category.ACCESS,
            priority=Priority.P2,
            status=TicketStatus.OPEN,
            assigned_agent_id=None,
            routing_department="IT",
            subject="IT request",
            description="Need help",
            due_response_at=now,
            due_resolution_at=now,
            created_at=now,
            updated_at=now,
        ),
        Ticket(
            ticket_number="TKT-100002",
            requester_id=requester_hr.id,
            category=Category.ACCESS,
            priority=Priority.P2,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent_it.id,
            routing_department="HR",
            subject="HR request",
            description="Need help",
            due_response_at=now,
            due_resolution_at=now,
            created_at=now,
            updated_at=now,
        ),
        Ticket(
            ticket_number="TKT-100003",
            requester_id=requester_hr.id,
            category=Category.ACCESS,
            priority=Priority.P2,
            status=TicketStatus.OPEN,
            assigned_agent_id=agent_hr.id,
            routing_department="HR",
            subject="HR request 2",
            description="Need help",
            due_response_at=now,
            due_resolution_at=now,
            created_at=now,
            updated_at=now,
        ),
        Ticket(
            ticket_number="TKT-100004",
            requester_id=requester_hr.id,
            category=Category.ACCESS,
            priority=Priority.P2,
            status=TicketStatus.OPEN,
            assigned_agent_id=None,
            routing_department="FIN",
            subject="Finance request",
            description="Need help",
            due_response_at=now,
            due_resolution_at=now,
            created_at=now,
            updated_at=now,
        ),
    ]
    db_session.add_all(tickets)
    db_session.commit()

    response = await client.get(
        "/tickets", headers=make_auth_header(lead.id, Role.TEAM_LEAD, email=lead.email)
    )
    assert response.status_code == 200
    items = response.json()["items"]
    ids = {item["id"] for item in items}
    assert tickets[0].id in ids
    assert tickets[1].id in ids
    assert tickets[2].id not in ids
    assert tickets[3].id not in ids


@pytest.mark.anyio
async def test_team_lead_assignment_scope(client, db_session: Session) -> None:
    requester_id, agent_id, lead_id = _seed_users(db_session)
    _seed_policies(db_session)
    other_agent = User(
        employee_id="EMP-3001",
        first_name="Nora",
        last_name="Other",
        email="nora.other@example.com",
        password_hash=make_password_hash(),
        department="HR",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    db_session.add(other_agent)
    db_session.commit()

    ticket = Ticket(
        ticket_number="TKT-000020",
        requester_id=requester_id,
        category=Category.ACCESS,
        priority=Priority.P2,
        status=TicketStatus.OPEN,
        assigned_agent_id=None,
        routing_department="IT",
        subject="Access",
        description="Need repo access",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 3, 12, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    response = await client.post(
        f"/tickets/{ticket.id}/assign",
        json={"assigned_agent_id": other_agent.id, "assigned_by": lead_id},
        headers=make_auth_header(lead_id, Role.TEAM_LEAD),
    )
    assert response.status_code == 403

    ok_response = await client.post(
        f"/tickets/{ticket.id}/assign",
        json={"assigned_agent_id": agent_id, "assigned_by": lead_id},
        headers=make_auth_header(lead_id, Role.TEAM_LEAD),
    )
    assert ok_response.status_code == 200


@pytest.mark.anyio
async def test_reassignment_does_not_change_response_due(client, db_session: Session) -> None:
    requester_id, agent_id, lead_id = _seed_users(db_session)
    _seed_policies(db_session)
    second_agent = User(
        employee_id="EMP-4001",
        first_name="Jamie",
        last_name="Second",
        email="jamie.second@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.SUPPORT_AGENT,
        is_active=True,
    )
    db_session.add(second_agent)
    db_session.commit()

    ticket = Ticket(
        ticket_number="TKT-000030",
        requester_id=requester_id,
        category=Category.ACCESS,
        priority=Priority.P2,
        status=TicketStatus.OPEN,
        assigned_agent_id=None,
        routing_department="IT",
        subject="Access",
        description="Need repo access",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 3, 12, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    original_due = ticket.due_response_at.isoformat()
    first = await client.post(
        f"/tickets/{ticket.id}/assign",
        json={"assigned_agent_id": agent_id, "assigned_by": lead_id},
        headers=make_auth_header(lead_id, Role.TEAM_LEAD),
    )
    assert first.status_code == 200
    assert first.json()["due_response_at"] == original_due

    second = await client.post(
        f"/tickets/{ticket.id}/assign",
        json={"assigned_agent_id": second_agent.id, "assigned_by": lead_id},
        headers=make_auth_header(lead_id, Role.TEAM_LEAD),
    )
    assert second.status_code == 200
    assert second.json()["due_response_at"] == original_due


@pytest.mark.anyio
async def test_add_message_sets_first_response(client, db_session: Session) -> None:
    requester_id, agent_id, _ = _seed_users(db_session)
    _seed_policies(db_session)

    ticket = Ticket(
        ticket_number="TKT-000011",
        requester_id=requester_id,
        category=Category.NETWORK,
        priority=Priority.P1,
        status=TicketStatus.OPEN,
        assigned_agent_id=agent_id,
        subject="Network",
        description="Down",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 2, 14, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    response = await client.post(
        f"/tickets/{ticket.id}/messages",
        json={"sender_id": agent_id, "message_body": "Working on it", "is_internal_note": False},
        headers=make_auth_header(agent_id, Role.SUPPORT_AGENT),
    )
    assert response.status_code == 200

    ticket_response = await client.get(
        f"/tickets/{ticket.id}", headers=make_auth_header(agent_id, Role.SUPPORT_AGENT)
    )
    assert ticket_response.status_code == 200
    data = ticket_response.json()
    assert data["first_response_at"] is not None


@pytest.mark.anyio
async def test_requester_message_does_not_set_first_response(client, db_session: Session) -> None:
    requester_id, agent_id, _ = _seed_users(db_session)
    _seed_policies(db_session)

    ticket = Ticket(
        ticket_number="TKT-000013",
        requester_id=requester_id,
        category=Category.NETWORK,
        priority=Priority.P1,
        status=TicketStatus.OPEN,
        assigned_agent_id=agent_id,
        subject="Network",
        description="Down",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 2, 14, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    response = await client.post(
        f"/tickets/{ticket.id}/messages",
        json={"sender_id": requester_id, "message_body": "Any update?", "is_internal_note": False},
        headers=make_auth_header(requester_id, Role.EMPLOYEE),
    )
    assert response.status_code == 200

    ticket_response = await client.get(
        f"/tickets/{ticket.id}", headers=make_auth_header(requester_id, Role.EMPLOYEE)
    )
    assert ticket_response.status_code == 200
    data = ticket_response.json()
    assert data["first_response_at"] is None


@pytest.mark.anyio
async def test_internal_note_does_not_set_first_response(client, db_session: Session) -> None:
    requester_id, agent_id, _ = _seed_users(db_session)
    _seed_policies(db_session)

    ticket = Ticket(
        ticket_number="TKT-000014",
        requester_id=requester_id,
        category=Category.NETWORK,
        priority=Priority.P1,
        status=TicketStatus.OPEN,
        assigned_agent_id=agent_id,
        subject="Network",
        description="Down",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 2, 14, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    response = await client.post(
        f"/tickets/{ticket.id}/messages",
        json={"sender_id": agent_id, "message_body": "Internal note", "is_internal_note": True},
        headers=make_auth_header(agent_id, Role.SUPPORT_AGENT),
    )
    assert response.status_code == 200

    ticket_response = await client.get(
        f"/tickets/{ticket.id}", headers=make_auth_header(agent_id, Role.SUPPORT_AGENT)
    )
    assert ticket_response.status_code == 200
    data = ticket_response.json()
    assert data["first_response_at"] is None


@pytest.mark.anyio
async def test_update_status_sets_timestamps(client, db_session: Session) -> None:
    requester_id, agent_id, lead_id = _seed_users(db_session)
    _seed_policies(db_session)

    ticket = Ticket(
        ticket_number="TKT-000012",
        requester_id=requester_id,
        category=Category.HARDWARE,
        priority=Priority.P2,
        status=TicketStatus.OPEN,
        assigned_agent_id=None,
        routing_department="IT",
        subject="Laptop",
        description="Broken",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 3, 12, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    assign_response = await client.post(
        f"/tickets/{ticket.id}/assign",
        json={"assigned_agent_id": agent_id, "assigned_by": lead_id},
        headers=make_auth_header(lead_id, Role.TEAM_LEAD),
    )
    assert assign_response.status_code == 200

    response = await client.post(
        f"/tickets/{ticket.id}/status",
        json={"status": TicketStatus.RESOLVED.value},
        headers=make_auth_header(agent_id, Role.SUPPORT_AGENT),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["resolved_at"] is not None

    response = await client.post(
        f"/tickets/{ticket.id}/status",
        json={"status": TicketStatus.CLOSED.value},
        headers=make_auth_header(agent_id, Role.SUPPORT_AGENT),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["closed_at"] is not None


@pytest.mark.anyio
async def test_employee_message_list_hides_internal_notes(client, db_session: Session) -> None:
    requester_id, agent_id, _lead_id = _seed_users(db_session)
    _seed_policies(db_session)

    ticket = Ticket(
        ticket_number="TKT-000099",
        requester_id=requester_id,
        category=Category.SOFTWARE,
        priority=Priority.P2,
        status=TicketStatus.ASSIGNED,
        assigned_agent_id=agent_id,
        routing_department="IT",
        subject="VPN",
        description="VPN down",
        due_response_at=datetime(2026, 3, 2, 12, 0, tzinfo=timezone.utc),
        due_resolution_at=datetime(2026, 3, 3, 12, 0, tzinfo=timezone.utc),
        created_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc),
    )
    db_session.add(ticket)
    db_session.commit()

    external = TicketMessage(
        ticket_id=ticket.id,
        sender_id=agent_id,
        message_body="Working on it",
        is_internal_note=False,
        created_at=datetime(2026, 3, 2, 9, 10, tzinfo=timezone.utc),
    )
    internal = TicketMessage(
        ticket_id=ticket.id,
        sender_id=agent_id,
        message_body="Escalate to network team",
        is_internal_note=True,
        created_at=datetime(2026, 3, 2, 9, 15, tzinfo=timezone.utc),
    )
    db_session.add_all([external, internal])
    db_session.commit()

    response = await client.get(
        f"/tickets/{ticket.id}/messages",
        headers=make_auth_header(requester_id, Role.EMPLOYEE),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["message_body"] == "Working on it"
