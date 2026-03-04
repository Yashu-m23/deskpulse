from __future__ import annotations

import pytest
from sqlalchemy.orm import Session

from app.core.enums import Category, Role
from app.db.models import KbArticle, User
from tests.utils import make_auth_header, make_password_hash


def _seed_admin(db_session: Session) -> User:
    user = User(
        employee_id="EMP-ADMIN",
        first_name="Admin",
        last_name="User",
        email="admin@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.IT_ADMIN,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


def _seed_employee(db_session: Session) -> User:
    user = User(
        employee_id="EMP-001",
        first_name="Employee",
        last_name="User",
        email="employee@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


@pytest.mark.anyio
async def test_create_get_update_article(client, db_session: Session) -> None:
    admin = _seed_admin(db_session)

    response = await client.post(
        "/kb-articles",
        json={
            "title": "VPN Reset",
            "content": "Reset steps",
            "category": Category.NETWORK.value,
            "search_keywords": "vpn reset",
            "search_vector": None,
            "is_published": True,
        },
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert response.status_code == 200
    article_id = response.json()["id"]
    assert response.json()["created_by"] == admin.id

    get_resp = await client.get(
        f"/kb-articles/{article_id}",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert get_resp.status_code == 200

    patch_resp = await client.patch(
        f"/kb-articles/{article_id}",
        json={"title": "VPN Reset Updated"},
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["title"] == "VPN Reset Updated"


@pytest.mark.anyio
async def test_list_published_only_for_employee(client, db_session: Session) -> None:
    admin = _seed_admin(db_session)
    employee = _seed_employee(db_session)

    db_session.add_all(
        [
            KbArticle(
                title="Published Article",
                content="network steps",
                category=Category.NETWORK,
                search_keywords="network",
                search_vector=None,
                is_published=True,
                created_by=admin.id,
            ),
            KbArticle(
                title="Draft Article",
                content="draft content",
                category=Category.NETWORK,
                search_keywords="draft",
                search_vector=None,
                is_published=False,
                created_by=admin.id,
            ),
        ]
    )
    db_session.commit()

    resp = await client.get(
        "/kb-articles?limit=10&offset=0",
        headers=make_auth_header(employee.id, Role.EMPLOYEE, email=employee.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 1
    assert data["limit"] == 10
    assert data["offset"] == 0
    assert data["items"][0]["title"] == "Published Article"


@pytest.mark.anyio
async def test_get_draft_returns_404_for_employee(client, db_session: Session) -> None:
    admin = _seed_admin(db_session)
    employee = _seed_employee(db_session)
    article = KbArticle(
        title="Draft Article",
        content="draft content",
        category=Category.NETWORK,
        search_keywords="draft",
        search_vector=None,
        is_published=False,
        created_by=admin.id,
    )
    db_session.add(article)
    db_session.commit()

    resp = await client.get(
        f"/kb-articles/{article.id}",
        headers=make_auth_header(employee.id, Role.EMPLOYEE, email=employee.email),
    )
    assert resp.status_code == 404


@pytest.mark.anyio
async def test_list_supports_search_and_pagination(client, db_session: Session) -> None:
    admin = _seed_admin(db_session)
    db_session.add_all(
        [
            KbArticle(
                title="VPN Reset",
                content="network steps",
                category=Category.NETWORK,
                search_keywords="vpn reset",
                search_vector=None,
                is_published=True,
                created_by=admin.id,
            ),
            KbArticle(
                title="Laptop Fix",
                content="hardware steps",
                category=Category.HARDWARE,
                search_keywords="laptop",
                search_vector=None,
                is_published=True,
                created_by=admin.id,
            ),
        ]
    )
    db_session.commit()

    resp = await client.get(
        "/kb-articles?query=steps&limit=1&offset=0",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 2
    assert data["limit"] == 1
    assert data["offset"] == 0
    assert len(data["items"]) == 1


@pytest.mark.anyio
async def test_suggest_only_published(client, db_session: Session) -> None:
    admin = _seed_admin(db_session)
    db_session.add(
        KbArticle(
            title="Published Article",
            content="network steps",
            category=Category.NETWORK,
            search_keywords="network",
            search_vector=None,
            is_published=True,
            created_by=admin.id,
        )
    )
    db_session.add(
        KbArticle(
            title="Draft Article",
            content="draft content",
            category=Category.NETWORK,
            search_keywords="draft",
            search_vector=None,
            is_published=False,
            created_by=admin.id,
        )
    )
    db_session.commit()

    resp = await client.get(
        "/kb-articles/suggest?query=network",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 1
    assert data["items"][0]["title"] == "Published Article"


@pytest.mark.anyio
async def test_suggest_filters_by_category(client, db_session: Session) -> None:
    admin = _seed_admin(db_session)
    db_session.add(
        KbArticle(
            title="Laptop Fix",
            content="hardware steps",
            category=Category.HARDWARE,
            search_keywords="laptop",
            search_vector=None,
            is_published=True,
            created_by=admin.id,
        )
    )
    db_session.add(
        KbArticle(
            title="VPN Fix",
            content="network steps",
            category=Category.NETWORK,
            search_keywords="vpn",
            search_vector=None,
            is_published=True,
            created_by=admin.id,
        )
    )
    db_session.commit()

    resp = await client.get(
        f"/kb-articles/suggest?query=fix&category={Category.NETWORK.value}",
        headers=make_auth_header(admin.id, Role.IT_ADMIN, email=admin.email),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 1
    assert data["items"][0]["category"] == Category.NETWORK.value
