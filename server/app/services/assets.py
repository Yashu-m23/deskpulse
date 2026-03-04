from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import AssetStatus, AssetType, Role
from app.core.schemas import AssetCreate, AssetUpdate
from app.db.models import Asset, AssetAssignment, User


class AssetNotFoundError(Exception):
    pass


class AssetAccessDeniedError(Exception):
    pass


class AssetAlreadyAssignedError(Exception):
    pass


class AssetNotAssignedError(Exception):
    pass


class AssetStatusError(Exception):
    pass


class AssetUserNotFoundError(Exception):
    pass


def _authorize(auth_context: AuthContext | None) -> None:
    if auth_context is None:
        raise AssetAccessDeniedError("Asset access denied")
    if auth_context.active_role is not Role.IT_ADMIN:
        raise AssetAccessDeniedError("Asset access denied")


def _get_asset(db: Session, asset_id: int) -> Asset:
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise AssetNotFoundError(f"Asset {asset_id} not found")
    return asset


def _get_active_assignment(db: Session, asset_id: int) -> AssetAssignment | None:
    stmt = select(AssetAssignment).where(
        AssetAssignment.asset_id == asset_id, AssetAssignment.returned_at.is_(None)
    )
    return db.execute(stmt).scalars().first()


def create_asset(
    db: Session, payload: AssetCreate, auth_context: AuthContext | None = None
) -> Asset:
    _authorize(auth_context)
    if payload.status == AssetStatus.ASSIGNED:
        raise AssetStatusError("Use assign endpoint to assign assets")

    asset = Asset(
        asset_tag=payload.asset_tag,
        type=payload.type,
        brand=payload.brand,
        model=payload.model,
        serial_number=payload.serial_number,
        status=payload.status,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


def list_assets(
    db: Session,
    *,
    status: AssetStatus | None = None,
    type: AssetType | None = None,
    search: str | None = None,
    assigned_to: int | None = None,
    limit: int = 25,
    offset: int = 0,
) -> tuple[list[tuple[Asset, User | None]], int]:
    conditions = []
    if status is not None:
        conditions.append(Asset.status == status)
    if type is not None:
        conditions.append(Asset.type == type)
    if search:
        trimmed = search.strip()
        if trimmed:
            pattern = f"%{trimmed}%"
            conditions.append(
                or_(
                    Asset.asset_tag.ilike(pattern),
                    Asset.serial_number.ilike(pattern),
                    Asset.brand.ilike(pattern),
                    Asset.model.ilike(pattern),
                )
            )

    assignment_join = and_(
        AssetAssignment.asset_id == Asset.id, AssetAssignment.returned_at.is_(None)
    )
    stmt = (
        select(Asset, User)
        .outerjoin(AssetAssignment, assignment_join)
        .outerjoin(User, User.id == AssetAssignment.assigned_to)
        .where(*conditions)
    )
    if assigned_to is not None:
        stmt = stmt.where(AssetAssignment.assigned_to == assigned_to)

    total_stmt = select(func.count(func.distinct(Asset.id))).select_from(Asset)
    total_stmt = total_stmt.outerjoin(AssetAssignment, assignment_join).where(*conditions)
    if assigned_to is not None:
        total_stmt = total_stmt.where(AssetAssignment.assigned_to == assigned_to)

    total = db.execute(total_stmt).scalar_one()

    stmt = stmt.order_by(Asset.updated_at.desc()).limit(limit).offset(offset)
    rows = db.execute(stmt).all()
    return [(row[0], row[1]) for row in rows], total


def get_asset(db: Session, asset_id: int) -> Asset:
    return _get_asset(db, asset_id)


def get_asset_with_owner(db: Session, asset_id: int) -> tuple[Asset, User | None]:
    assignment_join = and_(
        AssetAssignment.asset_id == Asset.id, AssetAssignment.returned_at.is_(None)
    )
    stmt = (
        select(Asset, User)
        .outerjoin(AssetAssignment, assignment_join)
        .outerjoin(User, User.id == AssetAssignment.assigned_to)
        .where(Asset.id == asset_id)
    )
    row = db.execute(stmt).first()
    if row is None:
        raise AssetNotFoundError(f"Asset {asset_id} not found")
    return row[0], row[1]


def update_asset(
    db: Session,
    asset_id: int,
    payload: AssetUpdate,
    auth_context: AuthContext | None = None,
) -> Asset:
    _authorize(auth_context)
    asset = _get_asset(db, asset_id)

    if payload.status is not None:
        if payload.status in {AssetStatus.ASSIGNED, AssetStatus.AVAILABLE}:
            raise AssetStatusError("Use assign/return endpoints to change assignment status")
        if payload.status == AssetStatus.RETIRED:
            active = _get_active_assignment(db, asset.id)
            if active is not None:
                raise AssetStatusError("Cannot retire asset with active assignment")
        asset.status = payload.status

    if payload.type is not None:
        asset.type = payload.type
    if payload.brand is not None:
        asset.brand = payload.brand
    if payload.model is not None:
        asset.model = payload.model
    if payload.serial_number is not None:
        asset.serial_number = payload.serial_number

    db.commit()
    db.refresh(asset)
    return asset


def assign_asset(
    db: Session,
    asset_id: int,
    assigned_to: int,
    auth_context: AuthContext | None = None,
) -> AssetAssignment:
    _authorize(auth_context)
    transaction = db.begin_nested() if db.in_transaction() else db.begin()
    with transaction:
        asset = _get_asset(db, asset_id)

        if asset.status == AssetStatus.RETIRED:
            raise AssetStatusError("Cannot assign a retired asset")

        existing = _get_active_assignment(db, asset.id)
        if existing is not None:
            raise AssetAlreadyAssignedError("Asset already assigned")

        user = db.get(User, assigned_to)
        if user is None or not user.is_active:
            raise AssetUserNotFoundError("Assigned user not found")

        assignment = AssetAssignment(
            asset_id=asset.id,
            assigned_to=assigned_to,
            assigned_at=datetime.now(timezone.utc),
        )
        asset.status = AssetStatus.ASSIGNED
        db.add(assignment)
        db.flush()
    db.commit()
    db.refresh(assignment)
    return assignment


def return_asset(
    db: Session, asset_id: int, auth_context: AuthContext | None = None
) -> AssetAssignment:
    _authorize(auth_context)
    asset = _get_asset(db, asset_id)

    assignment = _get_active_assignment(db, asset.id)
    if assignment is None:
        raise AssetNotAssignedError("Asset is not currently assigned")

    assignment.returned_at = datetime.now(timezone.utc)
    asset.status = AssetStatus.AVAILABLE
    db.commit()
    db.refresh(assignment)
    return assignment


def list_assignments(db: Session, asset_id: int) -> list[tuple[AssetAssignment, User]]:
    _get_asset(db, asset_id)
    stmt = (
        select(AssetAssignment, User)
        .join(User, User.id == AssetAssignment.assigned_to)
        .where(AssetAssignment.asset_id == asset_id)
        .order_by(AssetAssignment.assigned_at.desc())
    )
    rows = db.execute(stmt).all()
    return [(row[0], row[1]) for row in rows]
