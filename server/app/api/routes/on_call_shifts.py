from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import OnCallShiftCreate, OnCallShiftRead, OnCallShiftUpdate
from app.db.session import get_db
from app.services import on_call_shifts

router = APIRouter(tags=["on-call-shifts"], prefix="/on-call-shifts")


@router.post("", response_model=OnCallShiftRead)
def create_shift(
    payload: OnCallShiftCreate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD, Role.IT_ADMIN)),
) -> OnCallShiftRead:
    try:
        shift = on_call_shifts.create_shift(db, payload, auth_context=auth_context)
    except on_call_shifts.OnCallShiftOverlapError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except on_call_shifts.OnCallShiftAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return OnCallShiftRead.model_validate(shift)


@router.get("", response_model=list[OnCallShiftRead])
def list_shifts(db: Session = Depends(get_db)) -> list[OnCallShiftRead]:
    shifts = on_call_shifts.list_shifts(db)
    return [OnCallShiftRead.model_validate(shift) for shift in shifts]


@router.get("/{shift_id}", response_model=OnCallShiftRead)
def get_shift(shift_id: int, db: Session = Depends(get_db)) -> OnCallShiftRead:
    try:
        shift = on_call_shifts.get_shift(db, shift_id)
    except on_call_shifts.OnCallShiftNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return OnCallShiftRead.model_validate(shift)


@router.patch("/{shift_id}", response_model=OnCallShiftRead)
def update_shift(
    shift_id: int,
    payload: OnCallShiftUpdate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD, Role.IT_ADMIN)),
) -> OnCallShiftRead:
    try:
        shift = on_call_shifts.update_shift(db, shift_id, payload, auth_context=auth_context)
    except on_call_shifts.OnCallShiftNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except on_call_shifts.OnCallShiftOverlapError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except on_call_shifts.OnCallShiftAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return OnCallShiftRead.model_validate(shift)
