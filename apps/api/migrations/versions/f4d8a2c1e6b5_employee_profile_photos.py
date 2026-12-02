"""add employee profile photos

Revision ID: f4d8a2c1e6b5
Revises: c2a864ab3f91
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "f4d8a2c1e6b5"
down_revision: str | None = "c2a864ab3f91"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("profile_photo_key", sa.String(length=73), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "profile_photo_key")
