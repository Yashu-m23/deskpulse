from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.auth import AuthContext
from app.core.enums import AssetStatus, AssetType, Role
from app.core.schemas import AssetUpdate
from app.db.base import Base
from app.db.models import Asset, User
from app.services import assets as asset_service
from tests.utils import make_password_hash


def _setup_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autocommit=False, autoflush=False)


def _make_admin() -> AuthContext:
    return AuthContext(
        user_id=1,
        employee_id="EMP-ADMIN",
        email="admin@example.com",
        stored_role=Role.IT_ADMIN,
        active_role=Role.IT_ADMIN,
        allowed_roles=[Role.EMPLOYEE, Role.IT_ADMIN],
        first_name="Test",
        last_name="Admin",
    )


def _seed_user(db, user_id: int = 2) -> User:
    user = User(
        id=user_id,
        employee_id=f"EMP-{user_id}",
        first_name="Test",
        last_name="User",
        email=f"user{user_id}@example.com",
        password_hash=make_password_hash(),
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    db.add(user)
    db.commit()
    return user


def _seed_asset(db, status: AssetStatus = AssetStatus.AVAILABLE) -> Asset:
    asset = Asset(
        asset_tag=f"TAG-{datetime.now(timezone.utc).timestamp()}",
        type=AssetType.LAPTOP,
        brand="Brand",
        model="Model",
        serial_number="SN123",
        status=status,
    )
    db.add(asset)
    db.commit()
    return asset


def test_assign_sets_status_and_history():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        user = _seed_user(db)
        asset = _seed_asset(db)
        admin = _make_admin()

        assignment = asset_service.assign_asset(db, asset.id, user.id, auth_context=admin)
        db.refresh(asset)

        assert assignment.asset_id == asset.id
        assert assignment.assigned_to == user.id
        assert asset.status == AssetStatus.ASSIGNED
    finally:
        db.close()


def test_assign_rejects_when_already_assigned():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        user = _seed_user(db)
        asset = _seed_asset(db)
        admin = _make_admin()

        asset_service.assign_asset(db, asset.id, user.id, auth_context=admin)

        try:
            asset_service.assign_asset(db, asset.id, user.id, auth_context=admin)
            assert False, "Expected AssetAlreadyAssignedError"
        except asset_service.AssetAlreadyAssignedError:
            assert True
    finally:
        db.close()


def test_return_sets_status_available():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        user = _seed_user(db)
        asset = _seed_asset(db)
        admin = _make_admin()

        asset_service.assign_asset(db, asset.id, user.id, auth_context=admin)
        assignment = asset_service.return_asset(db, asset.id, auth_context=admin)
        db.refresh(asset)

        assert assignment.returned_at is not None
        assert asset.status == AssetStatus.AVAILABLE
    finally:
        db.close()


def test_return_rejects_when_not_assigned():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        asset = _seed_asset(db)
        admin = _make_admin()

        try:
            asset_service.return_asset(db, asset.id, auth_context=admin)
            assert False, "Expected AssetNotAssignedError"
        except asset_service.AssetNotAssignedError:
            assert True
    finally:
        db.close()


def test_update_rejects_assigned_status_change():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        asset = _seed_asset(db)
        admin = _make_admin()
        payload = AssetUpdate(status=AssetStatus.ASSIGNED)

        try:
            asset_service.update_asset(db, asset.id, payload, auth_context=admin)
            assert False, "Expected AssetStatusError"
        except asset_service.AssetStatusError:
            assert True
    finally:
        db.close()


def test_retire_requires_no_active_assignment():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        user = _seed_user(db)
        asset = _seed_asset(db)
        admin = _make_admin()
        asset_service.assign_asset(db, asset.id, user.id, auth_context=admin)

        payload = AssetUpdate(status=AssetStatus.RETIRED)
        try:
            asset_service.update_asset(db, asset.id, payload, auth_context=admin)
            assert False, "Expected AssetStatusError"
        except asset_service.AssetStatusError:
            assert True
    finally:
        db.close()
