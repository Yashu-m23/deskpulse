from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Header, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext, AuthError
from app.core.enums import Role
from app.core.settings import get_settings
from app.core.schemas import AdSyncRequest, AdSyncResponse, AdUserRead
from app.db.session import get_db
from app.services import ad_client, ad_sync
from app.services import auth as auth_service

router = APIRouter(tags=["ad"], prefix="/ad")
bearer_scheme = HTTPBearer(auto_error=False)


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
    x_ad_sync_secret: str | None = Header(default=None, alias="X-AD-SYNC-SECRET"),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AdSyncResponse:
    settings = get_settings()
    if settings.ad_sync_shared_secret:
        if x_ad_sync_secret != settings.ad_sync_shared_secret:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid AD sync secret"
            )
    else:
        if credentials is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token")
        try:
            auth_context = auth_service.get_current_user_context(db, credentials.credentials)
        except AuthError as exc:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
        if auth_context.active_role is not Role.IT_ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
            )
    employee_ids = payload.employee_ids if payload is not None else None
    result = ad_sync.sync_users(db, employee_ids)
    return AdSyncResponse(
        synced=result.synced,
        not_found=result.not_found,
        failed=result.failed,
        skipped=result.skipped,
    )
