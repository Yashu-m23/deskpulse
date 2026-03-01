from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Category, Priority, Role, TicketStatus
from app.core.schemas import TicketMessageCreate
from app.db.models import Ticket, TicketAssignment, TicketMessage, User
from app.services import ad_client
from app.services import automation
from app.services.users import upsert_user_from_ad
from app.services.routing import resolve_department_assignee
from app.services.on_call import get_active_shift
from app.services import sla as sla_service


class TicketNotFoundError(Exception):
    pass


class InvalidTransitionError(Exception):
    pass


class TicketAccessDeniedError(Exception):
    pass


ALLOWED_STATUS_TRANSITIONS: dict[TicketStatus, set[TicketStatus]] = {
    TicketStatus.OPEN: set(),
    TicketStatus.ASSIGNED: {
        TicketStatus.IN_PROGRESS,
        TicketStatus.AWAITING_USER,
        TicketStatus.RESOLVED,
    },
    TicketStatus.IN_PROGRESS: {TicketStatus.AWAITING_USER, TicketStatus.RESOLVED},
    TicketStatus.AWAITING_USER: {TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED},
    TicketStatus.RESOLVED: {TicketStatus.CLOSED},
    TicketStatus.CLOSED: set(),
}


def _validate_transition(current: TicketStatus, target: TicketStatus) -> None:
    if current == target:
        return
    allowed = ALLOWED_STATUS_TRANSITIONS.get(current, set())
    if target not in allowed:
        raise InvalidTransitionError(f"Invalid transition from {current} to {target}")


def _get_ticket(db: Session, ticket_id: int) -> Ticket:
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        raise TicketNotFoundError(f"Ticket {ticket_id} not found")
    return ticket


def _authorize_ticket_access(ticket: Ticket, auth_context: AuthContext) -> None:
    if auth_context.active_role == Role.EMPLOYEE:
        if ticket.requester_id != auth_context.user_id:
            raise TicketAccessDeniedError("Ticket access denied")
        return

    if auth_context.active_role == Role.SUPPORT_AGENT:
        if ticket.assigned_agent_id != auth_context.user_id:
            raise TicketAccessDeniedError("Ticket access denied")
        return

    # Team lead and IT admin have access to all tickets.


def _next_ticket_number(db: Session) -> str:
    result = db.execute(select(Ticket.id).order_by(Ticket.id.desc()).limit(1)).first()
    next_id = 1 if result is None else int(result[0]) + 1
    return f"TKT-{next_id:06d}"


def compute_breach_flags(ticket: Ticket, now: datetime) -> dict[str, bool]:
    due_response_at = ticket.due_response_at
    due_resolution_at = ticket.due_resolution_at
    if due_response_at.tzinfo is None and now.tzinfo is not None:
        now_for_response = now.replace(tzinfo=None)
    elif due_response_at.tzinfo is not None and now.tzinfo is None:
        now_for_response = now.replace(tzinfo=due_response_at.tzinfo)
    else:
        now_for_response = now

    if due_resolution_at.tzinfo is None and now.tzinfo is not None:
        now_for_resolution = now.replace(tzinfo=None)
    elif due_resolution_at.tzinfo is not None and now.tzinfo is None:
        now_for_resolution = now.replace(tzinfo=due_resolution_at.tzinfo)
    else:
        now_for_resolution = now

    if ticket.first_response_at is None:
        response_breached = now_for_response > due_response_at
    else:
        first_response_at = ticket.first_response_at
        if first_response_at.tzinfo is None and now_for_response.tzinfo is not None:
            first_response_at = first_response_at.replace(tzinfo=None)
        elif first_response_at.tzinfo is not None and now_for_response.tzinfo is None:
            first_response_at = first_response_at.replace(tzinfo=now_for_response.tzinfo)
        response_breached = first_response_at > due_response_at

    if ticket.resolved_at is None:
        resolution_breached = now_for_resolution > due_resolution_at
    else:
        resolved_at = ticket.resolved_at
        if resolved_at.tzinfo is None and now_for_resolution.tzinfo is not None:
            resolved_at = resolved_at.replace(tzinfo=None)
        elif resolved_at.tzinfo is not None and now_for_resolution.tzinfo is None:
            resolved_at = resolved_at.replace(tzinfo=now_for_resolution.tzinfo)
        resolution_breached = resolved_at > due_resolution_at
    return {
        "response_breached": response_breached,
        "resolution_breached": resolution_breached,
    }


def create_ticket(
    db: Session,
    employee_id: str,
    category: Category,
    subject: str,
    description: str,
    assigned_agent_id: int | None = None,
) -> Ticket:
    now = datetime.now(timezone.utc)
    ad_user = ad_client.get_user(employee_id)
    requester = upsert_user_from_ad(db, ad_user)
    priority = sla_service.map_priority(category)
    due_response_at, due_resolution_at = sla_service.compute_due_dates(db, now, priority)

    ticket = Ticket(
        ticket_number=_next_ticket_number(db),
        requester_id=requester.id,
        category=category,
        priority=priority,
        status=TicketStatus.OPEN,
        assigned_agent_id=assigned_agent_id,
        manager_id=requester.manager_id,
        routing_department=ad_user.department,
        subject=subject,
        description=description,
        due_response_at=due_response_at,
        due_resolution_at=due_resolution_at,
        created_at=now,
        updated_at=now,
    )
    db.add(ticket)
    db.flush()

    routing_reason: str | None = None
    if assigned_agent_id is None and ad_user.department:
        assignee = resolve_department_assignee(db, ad_user.department)
        if assignee is not None:
            assigned_agent_id = assignee.id
            routing_reason = "department"

    if assigned_agent_id is None and requester.manager_id:
        manager = db.get(User, requester.manager_id)
        if manager is not None and manager.is_active:
            if manager.role == Role.SUPPORT_AGENT:
                assigned_agent_id = manager.id
                routing_reason = "manager"
            elif manager.role == Role.TEAM_LEAD:
                shift = get_active_shift(db, now)
                if shift is not None:
                    assigned_agent_id = shift.agent_id
                    routing_reason = "manager_on_call"
                else:
                    fallback = automation.select_fallback_agent(db)
                    if fallback is not None:
                        assigned_agent_id = fallback.id
                        routing_reason = "manager_fallback"

    if assigned_agent_id is not None:
        assignment = TicketAssignment(
            ticket_id=ticket.id,
            assigned_to=assigned_agent_id,
            assigned_by=requester.id,
            assigned_at=now,
        )
        db.add(assignment)
        ticket.status = TicketStatus.ASSIGNED
        ticket.assigned_agent_id = assigned_agent_id
        if routing_reason is not None:
            ticket.routing_reason = routing_reason

    db.commit()
    db.refresh(ticket)
    automation.schedule_ticket_automation(db, ticket)
    return ticket


def assign_ticket(
    db: Session,
    ticket_id: int,
    assigned_agent_id: int,
    assigned_by: int,
    auth_context: AuthContext | None = None,
) -> Ticket:
    ticket = _get_ticket(db, ticket_id)
    now = datetime.now(timezone.utc)
    if auth_context is not None and auth_context.active_role not in {
        Role.TEAM_LEAD,
        Role.IT_ADMIN,
    }:
        raise TicketAccessDeniedError("Ticket access denied")

    current_assignment = (
        db.execute(
            select(TicketAssignment)
            .where(TicketAssignment.ticket_id == ticket_id)
            .where(TicketAssignment.unassigned_at.is_(None))
            .order_by(TicketAssignment.assigned_at.desc())
        )
        .scalars()
        .first()
    )
    if current_assignment is not None:
        current_assignment.unassigned_at = now

    assignment = TicketAssignment(
        ticket_id=ticket_id,
        assigned_to=assigned_agent_id,
        assigned_by=assigned_by,
        assigned_at=now,
    )
    db.add(assignment)

    ticket.assigned_agent_id = assigned_agent_id
    if ticket.status == TicketStatus.OPEN:
        ticket.status = TicketStatus.ASSIGNED

    ticket.due_response_at = sla_service.recompute_response_due(db, ticket, now)
    ticket.updated_at = now

    db.commit()
    db.refresh(ticket)
    automation.reschedule_response_breach(db, ticket)
    automation.cancel_ticket_workflows(ticket.id, ["p1-auto-assign"])
    return ticket


def add_message(
    db: Session,
    ticket_id: int,
    payload: TicketMessageCreate,
    auth_context: AuthContext | None = None,
) -> TicketMessage:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is not None:
        _authorize_ticket_access(ticket, auth_context)
    now = datetime.now(timezone.utc)

    message = TicketMessage(
        ticket_id=ticket_id,
        sender_id=payload.sender_id,
        message_body=payload.message_body,
        is_internal_note=payload.is_internal_note,
        created_at=now,
    )
    db.add(message)

    if (
        ticket.first_response_at is None
        and not payload.is_internal_note
        and auth_context is not None
        and auth_context.active_role in {Role.SUPPORT_AGENT, Role.TEAM_LEAD}
    ):
        ticket.first_response_at = now

    ticket.updated_at = now
    db.commit()
    db.refresh(message)
    return message


def update_status(
    db: Session, ticket_id: int, status: TicketStatus, auth_context: AuthContext | None = None
) -> Ticket:
    ticket = _get_ticket(db, ticket_id)
    now = datetime.now(timezone.utc)
    if auth_context is not None:
        if auth_context.active_role == Role.EMPLOYEE:
            raise TicketAccessDeniedError("Ticket access denied")
        if auth_context.active_role == Role.SUPPORT_AGENT:
            if ticket.assigned_agent_id != auth_context.user_id:
                raise TicketAccessDeniedError("Ticket access denied")

    _validate_transition(ticket.status, status)
    ticket.status = status
    if status == TicketStatus.RESOLVED:
        ticket.resolved_at = now
    if status == TicketStatus.CLOSED:
        ticket.closed_at = now

    ticket.updated_at = now
    db.commit()
    db.refresh(ticket)
    if status == TicketStatus.RESOLVED:
        automation.cancel_ticket_workflows(
            ticket.id, ["p1-auto-assign", "response-breach", "resolution-breach"]
        )
        automation.schedule_auto_close(db, ticket)
    elif status == TicketStatus.CLOSED:
        automation.cancel_ticket_workflows(
            ticket.id, ["p1-auto-assign", "response-breach", "resolution-breach", "auto-close"]
        )
    return ticket


def list_tickets(
    db: Session,
    status: TicketStatus | None = None,
    priority: Priority | None = None,
    category: Category | None = None,
    requester_id: int | None = None,
    assigned_agent_id: int | None = None,
    auth_context: AuthContext | None = None,
) -> list[Ticket]:
    query = select(Ticket)
    if auth_context is not None:
        if auth_context.active_role == Role.EMPLOYEE:
            requester_id = auth_context.user_id
        elif auth_context.active_role == Role.SUPPORT_AGENT:
            assigned_agent_id = auth_context.user_id
    if status is not None:
        query = query.where(Ticket.status == status)
    if priority is not None:
        query = query.where(Ticket.priority == priority)
    if category is not None:
        query = query.where(Ticket.category == category)
    if requester_id is not None:
        query = query.where(Ticket.requester_id == requester_id)
    if assigned_agent_id is not None:
        query = query.where(Ticket.assigned_agent_id == assigned_agent_id)

    return list(db.execute(query.order_by(Ticket.created_at.desc())).scalars().all())


def get_ticket(db: Session, ticket_id: int, auth_context: AuthContext | None = None) -> Ticket:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is not None:
        _authorize_ticket_access(ticket, auth_context)
    return ticket


def list_messages(
    db: Session, ticket_id: int, auth_context: AuthContext | None = None
) -> list[TicketMessage]:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is not None:
        _authorize_ticket_access(ticket, auth_context)
    return list(
        db.execute(
            select(TicketMessage)
            .where(TicketMessage.ticket_id == ticket_id)
            .order_by(TicketMessage.created_at.asc())
        )
        .scalars()
        .all()
    )
