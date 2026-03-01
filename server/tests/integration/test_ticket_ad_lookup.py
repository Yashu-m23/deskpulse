import pytest
from sqlalchemy.orm import Session

from app.core.enums import Category, Priority, Role
from app.db.models import SlaPolicy, User
from tests.utils import make_auth_header, make_password_hash
from app.services import ad_client


class DummyAdUser(ad_client.AdUser):
    pass


def _seed_policies(db_session: Session) -> None:
    db_session.add_all(
        [
            SlaPolicy(priority=Priority.P1, response_hours=1, resolution_hours=4),
            SlaPolicy(priority=Priority.P2, response_hours=4, resolution_hours=24),
            SlaPolicy(priority=Priority.P3, response_hours=8, resolution_hours=72),
            SlaPolicy(priority=Priority.P4, response_hours=24, resolution_hours=168),
        ]
    )
    db_session.commit()


@pytest.mark.anyio
async def test_ticket_create_uses_ad(monkeypatch, client, db_session: Session) -> None:
    _seed_policies(db_session)
    user = User(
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
    db_session.add(user)
    db_session.commit()

    dummy = DummyAdUser(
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

    response = await client.post(
        "/tickets",
        json={
            "employee_id": "EMP-0001",
            "category": Category.SOFTWARE.value,
            "subject": "VPN down",
            "description": "VPN fails",
        },
        headers=make_auth_header(user.id, Role.EMPLOYEE, email=user.email),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["routing_department"] == "IT"

    db_user = db_session.query(User).filter(User.employee_id == "EMP-0001").first()
    assert db_user is not None
    assert db_user.email == "ava@example.com"
    assert db_user.department == "IT"
    assert db_user.role == Role.EMPLOYEE
