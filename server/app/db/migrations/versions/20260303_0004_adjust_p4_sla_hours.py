"""adjust P4 SLA resolution hours

Revision ID: 20260303_0004
Revises: 20260301_0003
Create Date: 2026-03-03 00:00:00.000000

"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date

from alembic import op
import sqlalchemy as sa

from app.core.sla_clock import add_business_hours


# revision identifiers, used by Alembic.
revision: str = "20260303_0004"
down_revision: str | None = "20260301_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


OPEN_STATUSES = ("OPEN", "ASSIGNED", "IN_PROGRESS", "AWAITING_USER")


def _load_holidays(conn) -> set[date]:
    result = conn.execute(sa.text("SELECT date FROM holidays"))
    return {row[0] for row in result}


def _recompute_due_resolution(conn, hours: int) -> None:
    holidays = _load_holidays(conn)
    tickets = conn.execute(
        sa.text(
            """
            SELECT id, created_at
            FROM tickets
            WHERE priority = :priority
              AND status IN :statuses
            """
        ).bindparams(
            sa.bindparam("statuses", expanding=True),
        ),
        {"priority": "P4", "statuses": OPEN_STATUSES},
    ).fetchall()

    for row in tickets:
        ticket_id = row[0]
        created_at = row[1]
        new_due = add_business_hours(created_at, hours, holidays)
        conn.execute(
            sa.text("UPDATE tickets SET due_resolution_at = :due WHERE id = :id"),
            {"due": new_due, "id": ticket_id},
        )


def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        sa.text(
            """
            UPDATE sla_policies
            SET resolution_hours = 45
            WHERE priority = 'P4' AND resolution_hours = 168
            """
        )
    )
    _recompute_due_resolution(conn, hours=45)


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        sa.text(
            """
            UPDATE sla_policies
            SET resolution_hours = 168
            WHERE priority = 'P4' AND resolution_hours = 45
            """
        )
    )
    _recompute_due_resolution(conn, hours=168)
