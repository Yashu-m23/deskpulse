from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.orm import Session

from app.core.enums import Role
from app.db.models import User
from tests.utils import make_auth_header, make_password_hash


def _seed_user(db_session: Session, role: Role) -> User:
    user = User(
        employee_id=f"EMP-{role.value}",
        first_name="Test",
        last_name="User",
        email=f"{role.value.lower()}@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=role,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


@pytest.mark.anyio
async def test_create_and_get_shift(client, db_session: Session) -> None:
    lead = _seed_user(db_session, Role.TEAM_LEAD)
    agent = _seed_user(db_session, Role.SUPPORT_AGENT)
    now = datetime.now(timezone.utc)

    response = await client.post(
        "/on-call-shifts",
        json={
            "agent_id": agent.id,
            "team_lead_id": lead.id,
            "starts_at": now.isoformat(),
            "ends_at": (now + timedelta(hours=4)).isoformat(),
        },
        headers=make_auth_header(lead.id, Role.TEAM_LEAD, email=lead.email),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["agent_id"] == agent.id

    get_response = await client.get(f"/on-call-shifts/{data['id']}")
    assert get_response.status_code == 200


@pytest.mark.anyio
async def test_overlap_rejected(client, db_session: Session) -> None:
    lead = _seed_user(db_session, Role.TEAM_LEAD)
    agent = _seed_user(db_session, Role.SUPPORT_AGENT)
    now = datetime.now(timezone.utc)

    response = await client.post(
        "/on-call-shifts",
        json={
            "agent_id": agent.id,
            "team_lead_id": lead.id,
            "starts_at": now.isoformat(),
            "ends_at": (now + timedelta(hours=4)).isoformat(),
        },
        headers=make_auth_header(lead.id, Role.TEAM_LEAD, email=lead.email),
    )
    assert response.status_code == 200

    overlap = await client.post(
        "/on-call-shifts",
        json={
            "agent_id": agent.id,
            "team_lead_id": lead.id,
            "starts_at": (now + timedelta(hours=2)).isoformat(),
            "ends_at": (now + timedelta(hours=5)).isoformat(),
        },
        headers=make_auth_header(lead.id, Role.TEAM_LEAD, email=lead.email),
    )
    assert overlap.status_code == 400
