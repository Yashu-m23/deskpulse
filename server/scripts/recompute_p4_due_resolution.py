from __future__ import annotations

from datetime import date

from sqlalchemy import select

from app.core.enums import Priority, TicketStatus
from app.core.sla_clock import add_business_hours
from app.db.models import Holiday, SlaPolicy, Ticket
from app.db.session import SessionLocal
from app.services import automation

OPEN_STATUSES = (
    TicketStatus.OPEN,
    TicketStatus.ASSIGNED,
    TicketStatus.IN_PROGRESS,
    TicketStatus.AWAITING_USER,
)


def _load_holidays(db) -> set[date]:
    return {row[0] for row in db.query(Holiday.date).all()}


def main() -> None:
    db = SessionLocal()
    try:
        policy = db.get(SlaPolicy, Priority.P4)
        if policy is None:
            print("No P4 SLA policy found; nothing to update.")
            return

        holidays = _load_holidays(db)
        tickets = (
            db.execute(
                select(Ticket).where(
                    Ticket.priority == Priority.P4,
                    Ticket.status.in_(OPEN_STATUSES),
                )
            )
            .scalars()
            .all()
        )

        updated: list[Ticket] = []
        for ticket in tickets:
            new_due = add_business_hours(ticket.created_at, policy.resolution_hours, holidays)
            if ticket.due_resolution_at != new_due:
                ticket.due_resolution_at = new_due
                updated.append(ticket)

        if not updated:
            print("No P4 tickets needed resolution due updates.")
            return

        db.commit()
        for ticket in updated:
            automation.reschedule_resolution_breach(db, ticket)

        print(f"Updated {len(updated)} P4 ticket(s) and rescheduled resolution breach workflows.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
