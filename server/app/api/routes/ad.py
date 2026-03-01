from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import AdSyncRequest, AdSyncResponse, AdUserRead
from app.db.session import get_db
from app.services import ad_client, ad_sync

router = APIRouter(tags=["ad"], prefix="/ad")


@router.get("/users/{employee_id}", response_model=AdUserRead)
def get_ad_user(
    employee_id: str,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD, Role.IT_ADMIN)),
) -> AdUserRead:
    del db, auth_context
    try:
        user = ad_client.get_user(employee_id)
    except ad_client.AdUserNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ad_client.AdServiceUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    return AdUserRead(**user.__dict__)


@router.post("/sync", response_model=AdSyncResponse)
def sync_ad_users(
    payload: AdSyncRequest | None = None,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AdSyncResponse:
    del auth_context
    employee_ids = payload.employee_ids if payload is not None else None
    result = ad_sync.sync_users(db, employee_ids)
    return AdSyncResponse(
        synced=result.synced,
        not_found=result.not_found,
        failed=result.failed,
    )
