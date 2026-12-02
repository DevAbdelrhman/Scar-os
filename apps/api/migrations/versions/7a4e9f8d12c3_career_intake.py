"""add private career application intake

Revision ID: 7a4e9f8d12c3
Revises: ef61a0b2b61a
Create Date: 2026-11-19 22:05:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "7a4e9f8d12c3"
down_revision: str | None = "ef61a0b2b61a"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "career_submissions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(length=160), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("phone", sa.String(length=80), nullable=True),
        sa.Column("role_interest", sa.String(length=160), nullable=False),
        sa.Column("portfolio_url", sa.String(length=1000), nullable=True),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("language", sa.String(length=2), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("consented_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_career_submissions_email", "career_submissions", ["email"], unique=False)
    op.create_index("ix_career_submissions_status", "career_submissions", ["status"], unique=False)
    op.create_index(
        "ix_career_submissions_created_at", "career_submissions", ["created_at"], unique=False
    )


def downgrade() -> None:
    op.drop_index("ix_career_submissions_created_at", table_name="career_submissions")
    op.drop_index("ix_career_submissions_status", table_name="career_submissions")
    op.drop_index("ix_career_submissions_email", table_name="career_submissions")
    op.drop_table("career_submissions")
