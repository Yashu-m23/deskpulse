"""add ticket routing fields

Revision ID: 20260301_0003
Revises: 20260301_0002
Create Date: 2026-03-01 00:00:00.000000

"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20260301_0003"
down_revision: str | None = "20260301_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("tickets") as batch_op:
        batch_op.add_column(sa.Column("manager_id", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("routing_department", sa.String(length=100), nullable=True))
        batch_op.add_column(sa.Column("routing_reason", sa.String(length=100), nullable=True))
        batch_op.create_foreign_key(
            op.f("fk_tickets_manager_id_users"), "users", ["manager_id"], ["id"]
        )


def downgrade() -> None:
    with op.batch_alter_table("tickets") as batch_op:
        batch_op.drop_constraint(op.f("fk_tickets_manager_id_users"), type_="foreignkey")
        batch_op.drop_column("routing_reason")
        batch_op.drop_column("routing_department")
        batch_op.drop_column("manager_id")
