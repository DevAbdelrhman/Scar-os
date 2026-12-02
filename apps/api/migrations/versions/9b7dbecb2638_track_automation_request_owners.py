"""track automation request owners

Revision ID: 9b7dbecb2638
Revises: b30cb8b65927
Create Date: 2026-11-19 19:58:11.370365
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "9b7dbecb2638"
down_revision: str | None = "b30cb8b65927"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    column_names = {column["name"] for column in inspector.get_columns("workflow_executions")}
    index_names = {index["name"] for index in inspector.get_indexes("workflow_executions")}
    foreign_keys = inspector.get_foreign_keys("workflow_executions")
    with op.batch_alter_table("workflow_executions") as batch_op:
        if "requested_by" not in column_names:
            batch_op.add_column(sa.Column("requested_by", sa.Integer(), nullable=True))
        if not any(
            key.get("name") == "fk_workflow_executions_requested_by_users" for key in foreign_keys
        ):
            batch_op.create_foreign_key(
                "fk_workflow_executions_requested_by_users",
                "users",
                ["requested_by"],
                ["id"],
                ondelete="SET NULL",
            )
        if "ix_workflow_executions_requested_by" not in index_names:
            batch_op.create_index("ix_workflow_executions_requested_by", ["requested_by"])


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    column_names = {column["name"] for column in inspector.get_columns("workflow_executions")}
    index_names = {index["name"] for index in inspector.get_indexes("workflow_executions")}
    foreign_keys = inspector.get_foreign_keys("workflow_executions")
    with op.batch_alter_table("workflow_executions") as batch_op:
        if "ix_workflow_executions_requested_by" in index_names:
            batch_op.drop_index("ix_workflow_executions_requested_by")
        if any(
            key.get("name") == "fk_workflow_executions_requested_by_users" for key in foreign_keys
        ):
            batch_op.drop_constraint(
                "fk_workflow_executions_requested_by_users", type_="foreignkey"
            )
        if "requested_by" in column_names:
            batch_op.drop_column("requested_by")
