from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Category, Priority, Role, TicketStatus
from app.core.schemas import (
    KbArticleRead,
    TicketAssign,
    TicketCreate,
    TicketListResponse,
    TicketMessageCreate,
    TicketMessageListResponse,
    TicketMessageRead,
    TicketAssignmentUserRead,
    TicketAssignmentListResponse,
    TicketAssignmentWithUserRead,
    TicketRead,
    TicketUpdateStatus,
)
from app.db.session import get_db
from app.services import ad_client, automation, kb_articles as kb_service, tickets as ticket_service

router = APIRouter(tags=["tickets"], prefix="/tickets")


def _ticket_response(db: Session, ticket) -> dict:
    response = TicketRead.model_validate(ticket).model_dump()
    flags = ticket_service.compute_breach_flags(ticket, datetime.now(timezone.utc))
    response.update(flags)
    name, employee_id = ticket_service.get_assigned_agent_meta(db, ticket.assigned_agent_id)
    response["assigned_agent_name"] = name
    response["assigned_agent_employee_id"] = employee_id
    requester_name, requester_employee_id = ticket_service.get_requester_meta(
        db, ticket.requester_id
    )
    response["requester_name"] = requester_name
    response["requester_employee_id"] = requester_employee_id
    return response


@router.post("", response_model=TicketRead)
def create_ticket(
    payload: TicketCreate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.EMPLOYEE)),
) -> TicketRead:
    if payload.employee_id != auth_context.employee_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Cannot create ticket for other users"
        )
    if payload.assigned_agent_id is not None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Employees cannot assign agents during ticket creation",
        )
    suggestions = kb_service.suggest_articles(db, query=payload.subject, category=payload.category)
    if suggestions and not payload.kb_acknowledged:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "message": "KB suggestions must be reviewed before submitting.",
                "requires_kb_ack": True,
                "kb_suggestions": [
                    jsonable_encoder(KbArticleRead.model_validate(item)) for item in suggestions
                ],
            },
        )
    try:
        ticket = ticket_service.create_ticket(
            db,
            employee_id=payload.employee_id,
            category=payload.category,
            subject=payload.subject,
            description=payload.description,
            assigned_agent_id=payload.assigned_agent_id,
        )
    except ad_client.AdUserNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ad_client.AdServiceUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    response = _ticket_response(db, ticket)
    response["kb_suggestions"] = [KbArticleRead.model_validate(item) for item in suggestions]
    return TicketRead(**response)


@router.get("", response_model=TicketListResponse)
def list_tickets(
    status: TicketStatus | None = None,
    priority: Priority | None = None,
    category: Category | None = None,
    requester_id: int | None = None,
    assigned_agent_id: int | None = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> TicketListResponse:
    tickets, total = ticket_service.list_tickets(
        db,
        status=status,
        priority=priority,
        category=category,
        requester_id=requester_id,
        assigned_agent_id=assigned_agent_id,
        limit=limit,
        offset=offset,
        auth_context=auth_context,
    )
    items = [TicketRead(**_ticket_response(db, ticket)) for ticket in tickets]
    return TicketListResponse(items=items, total=total, limit=limit, offset=offset)


@router.get("/{ticket_id}", response_model=TicketRead)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> TicketRead:
    try:
        ticket = ticket_service.get_ticket(db, ticket_id, auth_context=auth_context)
    except ticket_service.TicketNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ticket_service.TicketAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return TicketRead(**_ticket_response(db, ticket))


@router.post("/{ticket_id}/assign", response_model=TicketRead)
def assign_ticket(
    ticket_id: int,
    payload: TicketAssign,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD)),
) -> TicketRead:
    try:
        ticket = ticket_service.assign_ticket(
            db,
            ticket_id=ticket_id,
            assigned_agent_id=payload.assigned_agent_id,
            assigned_by=auth_context.user_id,
            auth_context=auth_context,
        )
        automation.cancel_ticket_workflows(ticket.id, ["p1-auto-assign"])
    except ticket_service.TicketNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ticket_service.TicketAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return TicketRead(**_ticket_response(db, ticket))


@router.post("/{ticket_id}/status", response_model=TicketRead)
def update_status(
    ticket_id: int,
    payload: TicketUpdateStatus,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> TicketRead:
    try:
        ticket = ticket_service.update_status(
            db, ticket_id, payload.status, auth_context=auth_context
        )
    except ticket_service.InvalidTransitionError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except ticket_service.TicketNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ticket_service.TicketAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return TicketRead(**_ticket_response(db, ticket))


@router.post("/{ticket_id}/messages", response_model=TicketMessageRead)
def add_message(
    ticket_id: int,
    payload: TicketMessageCreate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> TicketMessageRead:
    if payload.sender_id != auth_context.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Sender_id must be the caller"
        )
    try:
        message = ticket_service.add_message(db, ticket_id, payload, auth_context=auth_context)
    except ticket_service.TicketNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ticket_service.TicketAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    return TicketMessageRead.model_validate(message)


@router.get("/{ticket_id}/messages")
def list_messages(
    ticket_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> TicketMessageListResponse:
    try:
        messages = ticket_service.list_messages(db, ticket_id, auth_context=auth_context)
    except ticket_service.TicketNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ticket_service.TicketAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    items = [TicketMessageRead.model_validate(message) for message in messages]
    return TicketMessageListResponse(items=items, total=len(items))


@router.get("/{ticket_id}/assignments", response_model=TicketAssignmentListResponse)
def list_assignments(
    ticket_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.TEAM_LEAD)),
) -> TicketAssignmentListResponse:
    try:
        assignments, total = ticket_service.list_ticket_assignments(
            db, ticket_id, auth_context=auth_context
        )
    except ticket_service.TicketNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ticket_service.TicketAccessDeniedError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    items = [
        TicketAssignmentWithUserRead(
            id=assignment.id,
            ticket_id=assignment.ticket_id,
            assigned_at=assignment.assigned_at,
            unassigned_at=assignment.unassigned_at,
            assigned_to_user=TicketAssignmentUserRead(
                id=user.id,
                employee_id=user.employee_id,
                first_name=user.first_name,
                last_name=user.last_name,
            ),
        )
        for assignment, user in assignments
    ]
    return TicketAssignmentListResponse(items=items, total=total, limit=10)
