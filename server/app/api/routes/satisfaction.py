from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import (
    SatisfactionSummaryItem,
    SatisfactionSummaryResponse,
    TicketSatisfactionCreate,
    TicketSatisfactionRead,
)
from app.db.session import get_db
from app.services import satisfaction as satisfaction_service

router = APIRouter(tags=["satisfaction"], prefix="")


def _handle_service_error(exc: Exception) -> HTTPException:
    if isinstance(exc, satisfaction_service.TicketNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    if isinstance(exc, satisfaction_service.TicketNotClosedError):
        return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    if isinstance(exc, satisfaction_service.SatisfactionAccessDeniedError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    if isinstance(exc, satisfaction_service.SatisfactionAlreadySubmittedError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("/tickets/{ticket_id}/satisfaction", response_model=TicketSatisfactionRead)
def submit_satisfaction(
    ticket_id: int,
    payload: TicketSatisfactionCreate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.EMPLOYEE)),
) -> TicketSatisfactionRead:
    if payload.ticket_id != ticket_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ticket_id mismatch")
    if payload.submitted_by != auth_context.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="submitted_by must be the caller"
        )
    try:
        satisfaction = satisfaction_service.submit_satisfaction(
            db, ticket_id, payload, auth_context=auth_context
        )
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return TicketSatisfactionRead.model_validate(satisfaction)


@router.get("/satisfaction/summary", response_model=SatisfactionSummaryResponse)
def get_summary(
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD, Role.IT_ADMIN)),
) -> SatisfactionSummaryResponse:
    del auth_context
    try:
        rows = satisfaction_service.get_summary(db)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    items = [
        SatisfactionSummaryItem(
            assignee_id=row[0],
            average_rating=row[1],
            total_responses=row[2],
        )
        for row in rows
    ]
    return SatisfactionSummaryResponse(items=items, total=len(items))
