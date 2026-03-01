from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Role, TicketStatus
from app.core.schemas import TicketSatisfactionCreate
from app.db.models import Ticket, TicketSatisfaction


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

    if ticket.status != TicketStatus.CLOSED:
        raise TicketNotClosedError("Ticket must be CLOSED to submit satisfaction")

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
    return satisfaction


def get_summary(db: Session) -> list[tuple[int | None, float, int]]:
    stmt = (
        select(
            Ticket.assigned_agent_id,
            func.avg(TicketSatisfaction.rating),
            func.count(TicketSatisfaction.ticket_id),
        )
        .join(TicketSatisfaction, TicketSatisfaction.ticket_id == Ticket.id)
        .group_by(Ticket.assigned_agent_id)
        .order_by(Ticket.assigned_agent_id.asc())
    )
    return [(row[0], float(row[1]), int(row[2])) for row in db.execute(stmt).all()]
