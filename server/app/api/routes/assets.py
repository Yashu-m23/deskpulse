from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import AssetStatus, AssetType, Role
from app.core.schemas import (
    AssetAssign,
    AssetAssignmentListResponse,
    AssetAssignmentRead,
    AssetAssignmentUserRead,
    AssetAssignmentWithUserRead,
    AssetCreate,
    AssetListResponse,
    AssetRead,
    AssetUpdate,
    UserRead,
)
from app.db.session import get_db
from app.services import assets as asset_service

router = APIRouter(tags=["assets"], prefix="/assets")


def _handle_service_error(exc: Exception) -> HTTPException:
    if isinstance(exc, IntegrityError):
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Asset tag already exists"
        )
    if isinstance(exc, asset_service.AssetNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    if isinstance(exc, asset_service.AssetAccessDeniedError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    if isinstance(exc, asset_service.AssetAlreadyAssignedError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    if isinstance(exc, asset_service.AssetNotAssignedError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    if isinstance(exc, asset_service.AssetUserNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    if isinstance(exc, asset_service.AssetStatusError):
        return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("", response_model=AssetRead)
def create_asset(
    payload: AssetCreate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetRead:
    try:
        asset = asset_service.create_asset(db, payload, auth_context=auth_context)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return AssetRead.model_validate(asset)


@router.get("", response_model=AssetListResponse)
def list_assets(
    status: AssetStatus | None = None,
    type: AssetType | None = None,
    search: str | None = None,
    assigned_to: int | None = None,
    limit: int = 25,
    offset: int = 0,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetListResponse:
    try:
        assets, total = asset_service.list_assets(
            db,
            status=status,
            type=type,
            search=search,
            assigned_to=assigned_to,
            limit=limit,
            offset=offset,
        )
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    items = []
    for asset, owner in assets:
        item = AssetRead.model_validate(asset)
        current_owner = UserRead.model_validate(owner) if owner is not None else None
        items.append(item.model_copy(update={"current_owner": current_owner}))
    return AssetListResponse(items=items, total=total)


@router.get("/{asset_id}", response_model=AssetRead)
def get_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetRead:
    try:
        asset, owner = asset_service.get_asset_with_owner(db, asset_id)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    current_owner = UserRead.model_validate(owner) if owner is not None else None
    return AssetRead.model_validate(asset).model_copy(update={"current_owner": current_owner})


@router.patch("/{asset_id}", response_model=AssetRead)
def update_asset(
    asset_id: int,
    payload: AssetUpdate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetRead:
    try:
        asset = asset_service.update_asset(db, asset_id, payload, auth_context=auth_context)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return AssetRead.model_validate(asset)


@router.post("/{asset_id}/assign", response_model=AssetAssignmentRead)
def assign_asset(
    asset_id: int,
    payload: AssetAssign,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetAssignmentRead:
    try:
        assignment = asset_service.assign_asset(
            db, asset_id, payload.assigned_to, auth_context=auth_context
        )
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return AssetAssignmentRead.model_validate(assignment)


@router.post("/{asset_id}/return", response_model=AssetAssignmentRead)
def return_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetAssignmentRead:
    try:
        assignment = asset_service.return_asset(db, asset_id, auth_context=auth_context)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return AssetAssignmentRead.model_validate(assignment)


@router.get("/{asset_id}/assignments", response_model=AssetAssignmentListResponse)
def list_assignments(
    asset_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AssetAssignmentListResponse:
    try:
        assignments = asset_service.list_assignments(db, asset_id)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    items: list[AssetAssignmentWithUserRead] = []
    for assignment, user in assignments:
        items.append(
            AssetAssignmentWithUserRead(
                id=assignment.id,
                asset_id=assignment.asset_id,
                assigned_to=assignment.assigned_to,
                assigned_at=assignment.assigned_at,
                returned_at=assignment.returned_at,
                assigned_to_user=AssetAssignmentUserRead.model_validate(user),
            )
        )
    return AssetAssignmentListResponse(items=items, total=len(items))
