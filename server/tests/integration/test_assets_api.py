from __future__ import annotations

from sqlalchemy.orm import Session

import pytest

from app.core.enums import AssetStatus, AssetType, Role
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
async def test_create_get_update_asset(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)

    response = await client.post(
        "/assets",
        json={
            "asset_tag": "TAG-001",
            "type": AssetType.LAPTOP.value,
            "brand": "Dell",
            "model": "XPS",
            "serial_number": "SN-001",
            "status": AssetStatus.AVAILABLE.value,
        },
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert response.status_code == 200
    asset = response.json()

    get_response = await client.get(
        f"/assets/{asset['id']}",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert get_response.status_code == 200

    patch_response = await client.patch(
        f"/assets/{asset['id']}",
        json={"brand": "Lenovo"},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert patch_response.status_code == 200
    assert patch_response.json()["brand"] == "Lenovo"


@pytest.mark.anyio
async def test_assign_return_and_history(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)
    employee = _seed_user(db_session, Role.EMPLOYEE, 2)

    asset_resp = await client.post(
        "/assets",
        json={
            "asset_tag": "TAG-002",
            "type": AssetType.MONITOR.value,
            "brand": "HP",
            "model": "M24",
            "serial_number": "SN-002",
            "status": AssetStatus.AVAILABLE.value,
        },
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    asset_id = asset_resp.json()["id"]

    assign_resp = await client.post(
        f"/assets/{asset_id}/assign",
        json={"assigned_to": employee.id},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert assign_resp.status_code == 200

    history_resp = await client.get(
        f"/assets/{asset_id}/assignments",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert history_resp.status_code == 200
    assert history_resp.json()["total"] == 1

    return_resp = await client.post(
        f"/assets/{asset_id}/return",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert return_resp.status_code == 200

    history_resp = await client.get(
        f"/assets/{asset_id}/assignments",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert history_resp.json()["total"] == 1


@pytest.mark.anyio
async def test_assign_twice_returns_409(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)
    employee = _seed_user(db_session, Role.EMPLOYEE, 2)

    asset_resp = await client.post(
        "/assets",
        json={
            "asset_tag": "TAG-003",
            "type": AssetType.PERIPHERAL.value,
            "brand": "Logi",
            "model": "Mouse",
            "serial_number": "SN-003",
            "status": AssetStatus.AVAILABLE.value,
        },
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    asset_id = asset_resp.json()["id"]

    assign_resp = await client.post(
        f"/assets/{asset_id}/assign",
        json={"assigned_to": employee.id},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert assign_resp.status_code == 200

    second = await client.post(
        f"/assets/{asset_id}/assign",
        json={"assigned_to": employee.id},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert second.status_code == 409


@pytest.mark.anyio
async def test_list_assets_includes_owner_and_updated_at(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)
    employee = _seed_user(db_session, Role.EMPLOYEE, 2)

    asset_resp = await client.post(
        "/assets",
        json={
            "asset_tag": "TAG-004",
            "type": AssetType.LAPTOP.value,
            "brand": "Dell",
            "model": "Latitude",
            "serial_number": "SN-004",
            "status": AssetStatus.AVAILABLE.value,
        },
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    asset_id = asset_resp.json()["id"]

    assign_resp = await client.post(
        f"/assets/{asset_id}/assign",
        json={"assigned_to": employee.id},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert assign_resp.status_code == 200

    list_resp = await client.get(
        "/assets?status=ASSIGNED",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert list_resp.status_code == 200
    payload = list_resp.json()
    assert payload["total"] >= 1
    asset = payload["items"][0]
    assert asset["current_owner"]["id"] == employee.id
    assert "updated_at" in asset


@pytest.mark.anyio
async def test_create_asset_duplicate_tag_returns_409(client, db_session: Session) -> None:
    admin = _seed_user(db_session, Role.IT_ADMIN, 1)

    payload = {
        "asset_tag": "TAG-005",
        "type": AssetType.PERIPHERAL.value,
        "brand": "Logi",
        "model": "Keyboard",
        "serial_number": "SN-005",
        "status": AssetStatus.AVAILABLE.value,
    }

    first = await client.post(
        "/assets",
        json=payload,
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert first.status_code == 200

    second = await client.post(
        "/assets",
        json=payload,
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert second.status_code == 409
