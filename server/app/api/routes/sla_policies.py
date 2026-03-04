from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Priority, Role
from app.core.schemas import SlaPolicyRead, SlaPolicyUpdate
from app.db.session import get_db
from app.services import sla_policies as sla_policy_service

router = APIRouter(tags=["sla-policies"], prefix="/sla-policies")


@router.get("", response_model=list[SlaPolicyRead])
def list_sla_policies(
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> list[SlaPolicyRead]:
    policies = sla_policy_service.list_policies(db)
    return [SlaPolicyRead.model_validate(policy) for policy in policies]


@router.get("/{priority}", response_model=SlaPolicyRead)
def get_sla_policy(
    priority: Priority,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> SlaPolicyRead:
    try:
        policy = sla_policy_service.get_policy(db, priority)
    except sla_policy_service.SlaPolicyNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return SlaPolicyRead.model_validate(policy)


@router.put("/{priority}", response_model=SlaPolicyRead)
def update_sla_policy(
    priority: Priority,
    payload: SlaPolicyUpdate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> SlaPolicyRead:
    errors = sla_policy_service.validate_policy_hours(
        payload.response_hours, payload.resolution_hours
    )
    if errors:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"message": "Validation failed", "fields": errors},
        )
    try:
        policy = sla_policy_service.update_policy(
            db,
            priority=priority,
            response_hours=payload.response_hours,
            resolution_hours=payload.resolution_hours,
        )
    except sla_policy_service.SlaPolicyNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return SlaPolicyRead.model_validate(policy)
