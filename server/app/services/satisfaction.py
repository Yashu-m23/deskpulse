from __future__ import annotations

from sqlalchemy import func, select, or_, false
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Role, TicketStatus
from app.core.schemas import TicketSatisfactionCreate
from app.db.models import Ticket, TicketSatisfaction, User
from app.services import tickets as ticket_service


class TicketNotFoundError(Exception):
    pass


class SatisfactionAccessDeniedError(Exception):
    pass


class TicketNotClosedError(Exception):
    pass


class SatisfactionAlreadySubmittedError(Exception):
    pass


def submit_satisfaction(
    db: Session,
    ticket_id: int,
    payload: TicketSatisfactionCreate,
    auth_context: AuthContext | None = None,
) -> TicketSatisfaction:
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        raise TicketNotFoundError(f"Ticket {ticket_id} not found")

    if ticket.status not in {TicketStatus.RESOLVED, TicketStatus.CLOSED}:
        raise TicketNotClosedError("Ticket must be RESOLVED or CLOSED to submit satisfaction")

    if auth_context is None or auth_context.active_role != Role.EMPLOYEE:
        raise SatisfactionAccessDeniedError("Satisfaction access denied")

    if ticket.requester_id != auth_context.user_id:
        raise SatisfactionAccessDeniedError("Only requester can submit satisfaction")

    existing = db.get(TicketSatisfaction, ticket_id)
    if existing is not None:
        raise SatisfactionAlreadySubmittedError("Satisfaction already submitted")

    satisfaction = TicketSatisfaction(
        ticket_id=ticket_id,
        rating=payload.rating,
        comment=payload.comment,
        submitted_by=auth_context.user_id,
    )
    db.add(satisfaction)
    db.commit()
    db.refresh(satisfaction)

    if ticket.status == TicketStatus.RESOLVED:
        ticket_service.update_status(db, ticket.id, TicketStatus.CLOSED)

    return satisfaction


def get_summary(
    db: Session, auth_context: AuthContext | None = None
) -> list[tuple[int | None, float, int, str | None]]:
    stmt = (
        select(
            Ticket.assigned_agent_id,
            func.avg(TicketSatisfaction.rating),
            func.count(TicketSatisfaction.ticket_id),
            User.first_name,
            User.last_name,
        )
        .select_from(TicketSatisfaction)
        .join(Ticket, TicketSatisfaction.ticket_id == Ticket.id)
        .outerjoin(User, User.id == Ticket.assigned_agent_id)
    )

    if auth_context is not None:
        if auth_context.active_role == Role.TEAM_LEAD:
            scope = ticket_service._lead_scope(db, auth_context.user_id)
            if scope is None:
                return []
            department, agent_ids = scope
            stmt = stmt.where(
                or_(
                    Ticket.routing_department == department,
                    Ticket.assigned_agent_id.in_(agent_ids) if agent_ids else false(),
                )
            )
        elif auth_context.active_role == Role.SUPPORT_AGENT:
            stmt = stmt.where(Ticket.assigned_agent_id == auth_context.user_id)

    stmt = stmt.group_by(
        Ticket.assigned_agent_id,
        User.first_name,
        User.last_name,
    ).order_by(Ticket.assigned_agent_id.asc())

    results = []
    for row in db.execute(stmt).all():
        assignee_id = row[0]
        avg_rating = float(row[1])
        total = int(row[2])
        first_name = row[3]
        last_name = row[4]
        assignee_name = f"{first_name} {last_name}" if first_name and last_name else None
        results.append((assignee_id, avg_rating, total, assignee_name))
    return results


def get_ticket_satisfaction(
    db: Session, ticket_id: int, auth_context: AuthContext | None = None
) -> TicketSatisfaction:
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        raise TicketNotFoundError(f"Ticket {ticket_id} not found")

    if auth_context is None:
        raise SatisfactionAccessDeniedError("Satisfaction access denied")

    if auth_context.active_role == Role.EMPLOYEE:
        if ticket.requester_id != auth_context.user_id:
            raise SatisfactionAccessDeniedError("Only requester can view satisfaction")
    elif auth_context.active_role == Role.SUPPORT_AGENT:
        if ticket.assigned_agent_id != auth_context.user_id:
            raise SatisfactionAccessDeniedError("Satisfaction access denied")
    elif auth_context.active_role == Role.TEAM_LEAD:
        scope = ticket_service._lead_scope(db, auth_context.user_id)
        if scope is None:
            raise SatisfactionAccessDeniedError("Satisfaction access denied")
        department, agent_ids = scope
        if not ticket_service._lead_can_access(ticket, department, agent_ids):
            raise SatisfactionAccessDeniedError("Satisfaction access denied")

    satisfaction = db.get(TicketSatisfaction, ticket_id)
    if satisfaction is None:
        raise TicketNotFoundError(f"Satisfaction for ticket {ticket_id} not found")
    return satisfaction


def list_responses(
    db: Session,
    auth_context: AuthContext | None = None,
    limit: int = 50,
    offset: int = 0,
) -> list[tuple[TicketSatisfaction, Ticket, str | None]]:
    stmt = (
        select(TicketSatisfaction, Ticket, User.first_name, User.last_name)
        .join(Ticket, TicketSatisfaction.ticket_id == Ticket.id)
        .outerjoin(User, User.id == Ticket.assigned_agent_id)
        .order_by(TicketSatisfaction.submitted_at.desc())
        .limit(limit)
        .offset(offset)
    )

    if auth_context is not None:
        if auth_context.active_role == Role.SUPPORT_AGENT:
            stmt = stmt.where(Ticket.assigned_agent_id == auth_context.user_id)
        elif auth_context.active_role == Role.TEAM_LEAD:
            scope = ticket_service._lead_scope(db, auth_context.user_id)
            if scope is None:
                return []
            department, agent_ids = scope
            stmt = stmt.where(
                or_(
                    Ticket.routing_department == department,
                    Ticket.assigned_agent_id.in_(agent_ids) if agent_ids else false(),
                )
            )

    results: list[tuple[TicketSatisfaction, Ticket, str | None]] = []
    for row in db.execute(stmt).all():
        satisfaction = row[0]
        ticket = row[1]
        first_name = row[2]
        last_name = row[3]
        assignee_name = f"{first_name} {last_name}" if first_name and last_name else None
        results.append((satisfaction, ticket, assignee_name))
    return results
