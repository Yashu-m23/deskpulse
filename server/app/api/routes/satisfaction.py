from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role, TicketStatus
from app.core.schemas import (
    SatisfactionSummaryItem,
    SatisfactionSummaryResponse,
    SatisfactionResponseListResponse,
    TicketSatisfactionCreate,
    TicketSatisfactionDetail,
    TicketSatisfactionRead,
)
from app.db.models import Ticket, User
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
    auth_context: AuthContext = Depends(
        require_roles(Role.TEAM_LEAD, Role.IT_ADMIN, Role.SUPPORT_AGENT)
    ),
) -> SatisfactionSummaryResponse:
    try:
        rows = satisfaction_service.get_summary(db, auth_context=auth_context)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    items = [
        SatisfactionSummaryItem(
            assignee_id=row[0],
            assignee_name=row[3],
            average_rating=row[1],
            total_responses=row[2],
        )
        for row in rows
    ]
    return SatisfactionSummaryResponse(items=items, total=len(items))


@router.get("/tickets/{ticket_id}/satisfaction", response_model=TicketSatisfactionDetail)
def get_ticket_satisfaction(
    ticket_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> TicketSatisfactionDetail:
    try:
        satisfaction = satisfaction_service.get_ticket_satisfaction(
            db, ticket_id, auth_context=auth_context
        )
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc

    ticket = db.get(Ticket, ticket_id)
    assignee_name = None
    if ticket and ticket.assigned_agent_id is not None:
        assignee = db.get(User, ticket.assigned_agent_id)
        if assignee is not None:
            assignee_name = f"{assignee.first_name} {assignee.last_name}"

    return TicketSatisfactionDetail(
        ticket_id=satisfaction.ticket_id,
        ticket_number=ticket.ticket_number if ticket else "",
        subject=ticket.subject if ticket else "",
        status=ticket.status if ticket else TicketStatus.CLOSED,
        requester_id=ticket.requester_id if ticket else 0,
        assignee_id=ticket.assigned_agent_id if ticket else None,
        assignee_name=assignee_name,
        rating=satisfaction.rating,
        comment=satisfaction.comment,
        submitted_by=satisfaction.submitted_by,
        submitted_at=satisfaction.submitted_at,
    )


@router.get("/satisfaction/responses", response_model=SatisfactionResponseListResponse)
def list_satisfaction_responses(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> SatisfactionResponseListResponse:
    try:
        rows = satisfaction_service.list_responses(
            db, auth_context=auth_context, limit=limit, offset=offset
        )
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc

    items = [
        TicketSatisfactionDetail(
            ticket_id=satisfaction.ticket_id,
            ticket_number=ticket.ticket_number,
            subject=ticket.subject,
            status=ticket.status,
            requester_id=ticket.requester_id,
            assignee_id=ticket.assigned_agent_id,
            assignee_name=assignee_name,
            rating=satisfaction.rating,
            comment=satisfaction.comment,
            submitted_by=satisfaction.submitted_by,
            submitted_at=satisfaction.submitted_at,
        )
        for satisfaction, ticket, assignee_name in rows
    ]
    return SatisfactionResponseListResponse(items=items, total=len(items))
