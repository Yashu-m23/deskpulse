from __future__ import annotations

from sqlalchemy.orm import Session

import pytest

from app.core.enums import Role
from app.db.models import User
from tests.utils import make_auth_header, make_password_hash


def _seed_user(db_session: Session, role: Role, idx: int) -> User:
    user = User(
        employee_id=f"EMP-{role.value}-{idx}",
        first_name="Test",
        last_name="User",
        email=f"{role.value.lower()}{idx}@example.com",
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
async def test_auth_me_includes_names_and_roles(client, db_session: Session) -> None:
    employee = _seed_user(db_session, Role.EMPLOYEE, 1)

    response = await client.get(
        "/auth/me",
        headers=make_auth_header(employee.id, Role.EMPLOYEE, email=employee.email),
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["first_name"] == "Test"
    assert payload["last_name"] == "User"
    assert payload["active_role"] == Role.EMPLOYEE.value
    assert payload["allowed_roles"] == [Role.EMPLOYEE.value]


@pytest.mark.anyio
async def test_switch_role_allowed(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)

    response = await client.post(
        "/auth/switch-role",
        json={"active_role": Role.EMPLOYEE.value},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["active_role"] == Role.EMPLOYEE.value
    assert payload["access_token"]

    me_response = await client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {payload['access_token']}"},
    )
    assert me_response.status_code == 200
    me_payload = me_response.json()
    assert me_payload["active_role"] == Role.EMPLOYEE.value
    assert me_payload["allowed_roles"] == [Role.EMPLOYEE.value, Role.IT_ADMIN.value]


@pytest.mark.anyio
async def test_switch_role_rejects_disallowed(client, db_session: Session) -> None:
    employee = _seed_user(db_session, Role.EMPLOYEE, 1)

    response = await client.post(
        "/auth/switch-role",
        json={"active_role": Role.IT_ADMIN.value},
        headers=make_auth_header(employee.id, Role.EMPLOYEE, email=employee.email),
    )

    assert response.status_code == 403
