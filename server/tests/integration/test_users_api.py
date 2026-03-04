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
        last_name=f"User{idx}",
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
async def test_user_lookup_returns_matches(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)
    employee = _seed_user(db_session, Role.EMPLOYEE, 2)

    response = await client.get(
        f"/users?q={employee.employee_id}",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert response.status_code == 200
    items = response.json()
    assert len(items) >= 1
    assert items[0]["employee_id"] == employee.employee_id
