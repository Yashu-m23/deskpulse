from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import false, func, or_, select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Category, Priority, Role, TicketStatus
from app.core.schemas import TicketMessageCreate
from app.db.models import Ticket, TicketAssignment, TicketMessage, User
from app.services import ad_client
from app.services import automation
from app.services.users import upsert_user_from_ad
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


def _lead_scope(db: Session, lead_id: int) -> tuple[str, list[int]] | None:
    lead = db.get(User, lead_id)
    if lead is None:
        return None
    department = lead.department
    agent_ids = [
        user.id
        for user in db.query(User)
        .filter(User.role == Role.SUPPORT_AGENT, User.department == department)
        .all()
    ]
    return department, agent_ids


def _lead_can_access(ticket: Ticket, department: str, agent_ids: list[int]) -> bool:
    return ticket.routing_department == department or (
        ticket.assigned_agent_id is not None and ticket.assigned_agent_id in agent_ids
    )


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


def _authorize_ticket_access(db: Session, ticket: Ticket, auth_context: AuthContext) -> None:
    if auth_context.active_role == Role.EMPLOYEE:
        if ticket.requester_id != auth_context.user_id:
            raise TicketAccessDeniedError("Ticket access denied")
        return

    if auth_context.active_role == Role.SUPPORT_AGENT:
        if ticket.assigned_agent_id != auth_context.user_id:
            raise TicketAccessDeniedError("Ticket access denied")
        return

    if auth_context.active_role == Role.TEAM_LEAD:
        scope = _lead_scope(db, auth_context.user_id)
        if scope is None:
            raise TicketAccessDeniedError("Ticket access denied")
        department, agent_ids = scope
        if not _lead_can_access(ticket, department, agent_ids):
            raise TicketAccessDeniedError("Ticket access denied")
        return

    # IT admin has access to all tickets.


def _ticket_filters(
    db: Session,
    status: TicketStatus | None,
    priority: Priority | None,
    category: Category | None,
    requester_id: int | None,
    assigned_agent_id: int | None,
    auth_context: AuthContext | None,
) -> list | None:
    filters: list = []
    if auth_context is not None:
        if auth_context.active_role == Role.EMPLOYEE:
            requester_id = auth_context.user_id
        elif auth_context.active_role == Role.SUPPORT_AGENT:
            assigned_agent_id = auth_context.user_id
        elif auth_context.active_role == Role.TEAM_LEAD:
            scope = _lead_scope(db, auth_context.user_id)
            if scope is None:
                return None
            department, agent_ids = scope
            filters.append(
                or_(
                    Ticket.routing_department == department,
                    Ticket.assigned_agent_id.in_(agent_ids) if agent_ids else false(),
                )
            )
    if status is not None:
        filters.append(Ticket.status == status)
    if priority is not None:
        filters.append(Ticket.priority == priority)
    if category is not None:
        filters.append(Ticket.category == category)
    if requester_id is not None:
        filters.append(Ticket.requester_id == requester_id)
    if assigned_agent_id is not None:
        filters.append(Ticket.assigned_agent_id == assigned_agent_id)
    return filters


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


def get_assigned_agent_meta(
    db: Session, assigned_agent_id: int | None
) -> tuple[str | None, str | None]:
    if assigned_agent_id is None:
        return None, None
    agent = db.get(User, assigned_agent_id)
    if agent is None:
        return None, None
    return f"{agent.first_name} {agent.last_name}", agent.employee_id


def get_requester_meta(db: Session, requester_id: int | None) -> tuple[str | None, str | None]:
    if requester_id is None:
        return None, None
    requester = db.get(User, requester_id)
    if requester is None:
        return None, None
    return f"{requester.first_name} {requester.last_name}", requester.employee_id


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

    db.commit()
    db.refresh(ticket)
    automation.schedule_ticket_automation(db, ticket)
    return ticket


def assign_ticket(
    db: Session,
    ticket_id: int,
    assigned_agent_id: int,
    assigned_by: int,
    cancel_p1_auto_assign: bool = True,
    auth_context: AuthContext | None = None,
) -> Ticket:
    ticket = _get_ticket(db, ticket_id)
    now = datetime.now(timezone.utc)
    if auth_context is not None:
        if auth_context.active_role != Role.TEAM_LEAD:
            raise TicketAccessDeniedError("Ticket access denied")
        scope = _lead_scope(db, auth_context.user_id)
        if scope is None:
            raise TicketAccessDeniedError("Ticket access denied")
        department, agent_ids = scope
        if not _lead_can_access(ticket, department, agent_ids):
            raise TicketAccessDeniedError("Ticket access denied")
        assigned_user = db.get(User, assigned_agent_id)
        if (
            assigned_user is None
            or assigned_user.role != Role.SUPPORT_AGENT
            or not assigned_user.is_active
            or assigned_user.department != department
        ):
            raise TicketAccessDeniedError("Ticket access denied")
    else:
        assigned_user = db.get(User, assigned_agent_id)
        if (
            assigned_user is None
            or assigned_user.role != Role.SUPPORT_AGENT
            or not assigned_user.is_active
            or (
                ticket.routing_department is not None
                and assigned_user.department != ticket.routing_department
            )
        ):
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

    ticket.updated_at = now

    db.commit()
    db.refresh(ticket)
    return ticket


def add_message(
    db: Session,
    ticket_id: int,
    payload: TicketMessageCreate,
    auth_context: AuthContext | None = None,
) -> TicketMessage:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is not None:
        _authorize_ticket_access(db, ticket, auth_context)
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
    limit: int = 20,
    offset: int = 0,
    auth_context: AuthContext | None = None,
) -> tuple[list[Ticket], int]:
    filters = _ticket_filters(
        db,
        status=status,
        priority=priority,
        category=category,
        requester_id=requester_id,
        assigned_agent_id=assigned_agent_id,
        auth_context=auth_context,
    )
    if filters is None:
        return [], 0

    count_query = select(func.count()).select_from(Ticket)
    if filters:
        count_query = count_query.where(*filters)
    total = int(db.execute(count_query).scalar_one())

    query = select(Ticket)
    if filters:
        query = query.where(*filters)
    query = query.order_by(Ticket.created_at.desc()).limit(limit).offset(offset)

    tickets = list(db.execute(query).scalars().all())
    return tickets, total


def get_ticket(db: Session, ticket_id: int, auth_context: AuthContext | None = None) -> Ticket:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is not None:
        _authorize_ticket_access(db, ticket, auth_context)
    return ticket


def list_messages(
    db: Session, ticket_id: int, auth_context: AuthContext | None = None
) -> list[TicketMessage]:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is not None:
        _authorize_ticket_access(db, ticket, auth_context)
    query = select(TicketMessage).where(TicketMessage.ticket_id == ticket_id)
    if auth_context is not None and auth_context.active_role == Role.EMPLOYEE:
        query = query.where(TicketMessage.is_internal_note.is_(False))
    return list(db.execute(query.order_by(TicketMessage.created_at.asc())).scalars().all())


def list_ticket_assignments(
    db: Session,
    ticket_id: int,
    auth_context: AuthContext | None,
    limit: int = 10,
) -> tuple[list[tuple[TicketAssignment, User]], int]:
    ticket = _get_ticket(db, ticket_id)
    if auth_context is None:
        raise TicketAccessDeniedError("Ticket access denied")
    _authorize_ticket_access(db, ticket, auth_context)

    total = db.execute(
        select(func.count())
        .select_from(TicketAssignment)
        .where(TicketAssignment.ticket_id == ticket_id)
    ).scalar_one()

    stmt = (
        select(TicketAssignment, User)
        .join(User, User.id == TicketAssignment.assigned_to)
        .where(TicketAssignment.ticket_id == ticket_id)
        .order_by(TicketAssignment.assigned_at.desc())
        .limit(limit)
    )
    rows = db.execute(stmt).all()
    return [(row[0], row[1]) for row in rows], total
