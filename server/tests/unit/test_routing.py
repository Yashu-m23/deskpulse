from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.enums import Role
from app.core.settings import get_settings
from app.db.base import Base
from app.db.models import User
from app.services.routing import resolve_department_assignee
from tests.utils import make_password_hash


def _setup_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autocommit=False, autoflush=False)


def test_resolve_department_assignee_returns_support_agent(monkeypatch) -> None:
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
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
        db.add(agent)
        db.commit()

        monkeypatch.setenv("DEPARTMENT_ROUTING_MAP", '{"it": "EMP-9001"}')
        get_settings.cache_clear()

        resolved = resolve_department_assignee(db, "IT")
        assert resolved is not None
        assert resolved.id == agent.id
    finally:
        db.close()


def test_resolve_department_assignee_rejects_non_support(monkeypatch) -> None:
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        employee = User(
            employee_id="EMP-1111",
            first_name="Ben",
            last_name="User",
            email="ben@example.com",
            password_hash=make_password_hash(),
            department="IT",
            manager_id=None,
            role=Role.EMPLOYEE,
            is_active=True,
        )
        db.add(employee)
        db.commit()

        monkeypatch.setenv("DEPARTMENT_ROUTING_MAP", '{"it": "EMP-1111"}')
        get_settings.cache_clear()

        resolved = resolve_department_assignee(db, "IT")
        assert resolved is None
    finally:
        db.close()
