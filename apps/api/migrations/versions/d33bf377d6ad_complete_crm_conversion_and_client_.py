"""complete CRM conversion and client approval details

Revision ID: d33bf377d6ad
Revises: 9b7dbecb2638
Create Date: 2026-11-19 20:09:03.658100
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d33bf377d6ad"
down_revision: str | None = "9b7dbecb2638"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("delivery_approvals", sa.Column("decision_message", sa.Text(), nullable=True))
    with op.batch_alter_table("leads") as batch_op:
        batch_op.add_column(sa.Column("converted_client_id", sa.Integer(), nullable=True))
        batch_op.create_foreign_key(
            "fk_leads_converted_client_id_clients",
            "clients",
            ["converted_client_id"],
            ["id"],
            ondelete="SET NULL",
        )
        batch_op.create_unique_constraint("uq_leads_converted_client_id", ["converted_client_id"])


def downgrade() -> None:
    with op.batch_alter_table("leads") as batch_op:
        batch_op.drop_constraint("fk_leads_converted_client_id_clients", type_="foreignkey")
        batch_op.drop_constraint("uq_leads_converted_client_id", type_="unique")
        batch_op.drop_column("converted_client_id")
    op.drop_column("delivery_approvals", "decision_message")
