"""add sla breach notifications

Revision ID: 20260305_0001
Revises: 20260304_0003
Create Date: 2026-03-05 00:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql as pg


# revision identifiers, used by Alembic.
revision: str = "20260305_0001"
down_revision: str | None = "20260304_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    sla_breach_type = pg.ENUM(
        "response", "resolution", name="sla_breach_type_enum", create_type=False
    )
    sla_breach_status = pg.ENUM(
        "PENDING", "SENT", name="sla_breach_notification_status_enum", create_type=False
    )
    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            """
            DO $$
            BEGIN
                CREATE TYPE sla_breach_type_enum AS ENUM ('response', 'resolution');
            EXCEPTION
                WHEN duplicate_object THEN NULL;
            END $$;
            """
        )
        op.execute(
            """
            DO $$
            BEGIN
                CREATE TYPE sla_breach_notification_status_enum AS ENUM ('PENDING', 'SENT');
            EXCEPTION
                WHEN duplicate_object THEN NULL;
            END $$;
            """
        )

    op.create_table(
        "sla_breach_notifications",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("breach_type", sla_breach_type, nullable=False),
        sa.Column("status", sla_breach_status, nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"]),
        sa.UniqueConstraint("ticket_id", "breach_type", name="uq_sla_breach"),
    )
    op.create_index(
        op.f("ix_sla_breach_notifications_ticket_id"),
        "sla_breach_notifications",
        ["ticket_id"],
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_sla_breach_notifications_ticket_id"), table_name="sla_breach_notifications"
    )
    op.drop_table("sla_breach_notifications")

    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            """
            DO $$
            BEGIN
                DROP TYPE IF EXISTS sla_breach_notification_status_enum;
            END $$;
            """
        )
        op.execute(
            """
            DO $$
            BEGIN
                DROP TYPE IF EXISTS sla_breach_type_enum;
            END $$;
            """
        )
