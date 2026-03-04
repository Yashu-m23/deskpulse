"""merge heads 20260303_0004 and 20260304_0002

Revision ID: 20260304_0003
Revises: 20260303_0004, 20260304_0002
Create Date: 2026-03-04 00:00:00.000000

"""

from collections.abc import Sequence

# revision identifiers, used by Alembic.
revision: str = "20260304_0003"
down_revision: tuple[str, str] | None = ("20260303_0004", "20260304_0002")
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
