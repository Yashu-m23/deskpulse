"""Add password_hash to users.

Revision ID: 20260301_0002
Revises: 20260228_0001
Create Date: 2026-03-01 00:02:00
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op


revision = "20260301_0002"
down_revision = "20260228_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = {col["name"] for col in inspector.get_columns("users")}
    if "password_hash" in columns:
        return

    # Precomputed bcrypt hash for "changeme" (cost=12). Avoids passlib dependency in migrations.
    default_hash = "$2b$12$2QdD42Or8Y6nVv6t2e3lUe3x4S9o8jKQpR5E4bF7o4rj1Z7b2qI6u"
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(
            sa.Column(
                "password_hash",
                sa.String(length=255),
                nullable=False,
                server_default=default_hash,
            )
        )


def downgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_column("password_hash")
