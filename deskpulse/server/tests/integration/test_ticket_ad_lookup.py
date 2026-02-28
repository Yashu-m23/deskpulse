import pytest
from sqlalchemy.orm import Session

from app.core.enums import Category, Priority, Role
from app.db.models import SlaPolicy, User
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
    )
    assert response.status_code == 200

    user = db_session.query(User).filter(User.employee_id == "EMP-0001").first()
    assert user is not None
    assert user.email == "ava@example.com"
    assert user.department == "IT"
    assert user.role == Role.EMPLOYEE
