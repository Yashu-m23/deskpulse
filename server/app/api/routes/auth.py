from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.auth import encode_token
from app.api.deps import get_current_user_context
from app.core.auth import AuthContext
from app.core.schemas import (
    AuthMeResponse,
    LoginRequest,
    LoginResponse,
    SwitchRoleRequest,
    SwitchRoleResponse,
)
from app.db.session import get_db
from app.services import auth as auth_service

router = APIRouter(tags=["auth"], prefix="/auth")


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    try:
        user = auth_service.authenticate_user(db, payload.email, payload.password)
    except auth_service.InvalidCredentialsError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc

    try:
        auth_service.verify_user_with_ad(db, user)
    except auth_service.InvalidCredentialsError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    except auth_service.AdVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc

    try:
        auth_service.validate_active_role(user.role, payload.active_role)
    except auth_service.AuthorizationError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc

    token = encode_token(user_id=user.id, active_role=payload.active_role, email=user.email)
    return LoginResponse(
        access_token=token,
        active_role=payload.active_role,
        user_id=user.id,
        employee_id=user.employee_id,
    )


@router.get("/me", response_model=AuthMeResponse)
def me(auth_context: AuthContext = Depends(get_current_user_context)) -> AuthMeResponse:
    return AuthMeResponse(
        user_id=auth_context.user_id,
        employee_id=auth_context.employee_id,
        email=auth_context.email,
        stored_role=auth_context.stored_role,
        active_role=auth_context.active_role,
        allowed_roles=auth_context.allowed_roles,
        first_name=auth_context.first_name,
        last_name=auth_context.last_name,
    )


@router.post("/switch-role", response_model=SwitchRoleResponse)
def switch_role(
    payload: SwitchRoleRequest,
    auth_context: AuthContext = Depends(get_current_user_context),
) -> SwitchRoleResponse:
    if payload.active_role not in auth_context.allowed_roles:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Role not permitted")

    token = encode_token(
        user_id=auth_context.user_id,
        active_role=payload.active_role,
        email=auth_context.email,
    )
    return SwitchRoleResponse(access_token=token, active_role=payload.active_role)
