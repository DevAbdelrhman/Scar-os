import hashlib
import hmac
import json
from datetime import UTC, datetime

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.config import settings
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import (
    AutomationWorkflow,
    Notification,
    Role,
    User,
    WorkflowApproval,
    WorkflowExecution,
    user_roles,
)
from app.schemas import (
    AutomationCreate,
    AutomationInput,
    AutomationRead,
    WorkflowApprovalDecision,
    WorkflowExecutionRead,
)

router = APIRouter(tags=["automations"])
MAX_AUTOMATION_ATTEMPTS = 3


def _notify_admins_of_failure(
    db: Session,
    workflow: AutomationWorkflow,
    execution: WorkflowExecution,
) -> None:
    approvers = (
        db.scalars(
            select(User)
            .join(user_roles, user_roles.c.user_id == User.id)
            .join(Role, Role.id == user_roles.c.role_id)
            .where(User.is_active.is_(True), Role.key.in_(["CEO", "ADMIN"]))
        )
        .unique()
        .all()
    )
    for approver in approvers:
        db.add(
            Notification(
                user_id=approver.id,
                title="Automation execution exhausted",
                body=f"{workflow.name} failed after {MAX_AUTOMATION_ATTEMPTS} attempts.",
                link=f"/os/automation?execution={execution.id}",
            )
        )


def _audit(
    db: Session,
    request: Request,
    actor: User,
    action: str,
    kind: str,
    record_id: int,
    details: dict | None = None,
) -> None:
    record_audit(
        db,
        request,
        action=action,
        resource_type=kind,
        resource_id=record_id,
        actor=actor,
        details=details or {},
    )


def _dispatch(
    db: Session,
    request: Request,
    actor: User,
    workflow: AutomationWorkflow,
    execution: WorkflowExecution,
) -> WorkflowExecution:
    if not settings.n8n_base_url or not settings.n8n_webhook_secret:
        raise HTTPException(status_code=503, detail="Automation service is not configured")
    if not workflow.external_id:
        raise HTTPException(status_code=409, detail="Workflow has no configured webhook")

    now = datetime.now(UTC)
    execution.status = "running"
    execution.started_at = now
    execution.attempt_count += 1
    db.flush()
    body = json.dumps(
        {
            "execution_id": execution.id,
            "workflow_id": workflow.id,
            "trigger_type": workflow.trigger_type,
            "requested_by": execution.requested_by,
            "input": execution.input_summary,
        },
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    signature = hmac.new(
        settings.n8n_webhook_secret.encode("utf-8"), body, hashlib.sha256
    ).hexdigest()
    endpoint = f"{settings.n8n_base_url.rstrip('/')}/webhook/{workflow.external_id}"
    try:
        response = httpx.post(
            endpoint,
            content=body,
            headers={
                "Content-Type": "application/json",
                "X-SCAR-Signature": signature,
                "X-SCAR-Execution-ID": str(execution.id),
            },
            timeout=15.0,
            follow_redirects=False,
        )
    except httpx.HTTPError as exc:
        execution.status = "failed"
        execution.error_summary = "Automation service could not be reached"
        execution.finished_at = datetime.now(UTC)
        if execution.attempt_count >= MAX_AUTOMATION_ATTEMPTS:
            _notify_admins_of_failure(db, workflow, execution)
        _audit(
            db,
            request,
            actor,
            "automations.execution.failed",
            "workflow_execution",
            execution.id,
        )
        db.commit()
        raise HTTPException(
            status_code=502, detail="Automation service could not be reached"
        ) from exc

    execution.finished_at = datetime.now(UTC)
    if response.is_success:
        execution.status = "completed"
        execution.output_summary = {"accepted": True, "http_status": response.status_code}
    else:
        execution.status = "failed"
        execution.error_summary = f"Automation service returned HTTP {response.status_code}"
        if execution.attempt_count >= MAX_AUTOMATION_ATTEMPTS:
            _notify_admins_of_failure(db, workflow, execution)
    _audit(
        db,
        request,
        actor,
        f"automations.execution.{execution.status}",
        "workflow_execution",
        execution.id,
        {"http_status": response.status_code},
    )
    db.commit()
    db.refresh(execution)
    if not response.is_success:
        raise HTTPException(status_code=502, detail="Automation service rejected the request")
    return execution


@router.get("/automations", response_model=list[AutomationRead])
def list_automations(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("automations.read")),
):
    return db.scalars(
        select(AutomationWorkflow).order_by(AutomationWorkflow.name).limit(limit).offset(offset)
    ).all()


@router.post("/automations", response_model=AutomationRead, status_code=201)
def create_automation(
    payload: AutomationCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("automations.create")),
    _csrf=Depends(require_csrf),
):
    workflow = AutomationWorkflow(
        name=payload.name.strip(),
        trigger_type=payload.trigger_type.strip(),
        external_id=payload.external_id,
        is_active=False,
        requires_approval=payload.requires_approval,
        created_by=actor.id,
    )
    db.add(workflow)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Workflow name or webhook ID already exists"
        ) from exc
    _audit(db, request, actor, "automations.create", "automation_workflow", workflow.id)
    db.commit()
    db.refresh(workflow)
    return workflow


@router.patch("/automations/{workflow_id}/active", response_model=AutomationRead)
def set_automation_active(
    workflow_id: int,
    is_active: bool,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("automations.update")),
    _csrf=Depends(require_csrf),
):
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403, detail="Only a CEO or system administrator can activate workflows"
        )
    workflow = db.get(AutomationWorkflow, workflow_id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if is_active and (not settings.n8n_base_url or not settings.n8n_webhook_secret):
        raise HTTPException(status_code=503, detail="Automation service is not configured")
    workflow.is_active = is_active
    _audit(
        db,
        request,
        actor,
        "automations.active.update",
        "automation_workflow",
        workflow.id,
        {"is_active": is_active},
    )
    db.commit()
    db.refresh(workflow)
    return workflow


@router.post(
    "/automations/{workflow_id}/execute",
    response_model=WorkflowExecutionRead,
    status_code=202,
)
def execute_automation(
    workflow_id: int,
    payload: AutomationInput,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("automations.execute")),
    _csrf=Depends(require_csrf),
):
    workflow = db.get(AutomationWorkflow, workflow_id)
    if not workflow or not workflow.is_active:
        raise HTTPException(status_code=404, detail="Active workflow not found")
    execution = WorkflowExecution(
        workflow_id=workflow.id,
        requested_by=actor.id,
        status="awaiting_approval" if workflow.requires_approval else "queued",
        input_summary=payload.input_summary,
        output_summary={},
    )
    db.add(execution)
    db.flush()
    if workflow.requires_approval:
        approval = WorkflowApproval(execution_id=execution.id, requested_by=actor.id)
        db.add(approval)
        approvers = (
            db.scalars(
                select(User)
                .join(user_roles, user_roles.c.user_id == User.id)
                .join(Role, Role.id == user_roles.c.role_id)
                .where(User.is_active.is_(True), Role.key.in_(["CEO", "ADMIN"]))
            )
            .unique()
            .all()
        )
        for approver in approvers:
            db.add(
                Notification(
                    user_id=approver.id,
                    title="Automation approval required",
                    body=f"{workflow.name} is waiting for approval.",
                    link=f"/os/automation?execution={execution.id}",
                )
            )
    _audit(db, request, actor, "automations.execute.request", "workflow_execution", execution.id)
    db.commit()
    db.refresh(execution)
    if workflow.requires_approval:
        return execution
    return _dispatch(db, request, actor, workflow, execution)


@router.get("/workflow-executions", response_model=list[WorkflowExecutionRead])
def list_workflow_executions(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("automations.read")),
):
    statement = select(WorkflowExecution).order_by(WorkflowExecution.created_at.desc())
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        statement = statement.where(WorkflowExecution.requested_by == actor.id)
    return db.scalars(statement.limit(limit).offset(offset)).all()


@router.post("/workflow-executions/{execution_id}/decision", response_model=WorkflowExecutionRead)
def decide_workflow_execution(
    execution_id: int,
    payload: WorkflowApprovalDecision,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("automations.approve")),
    _csrf=Depends(require_csrf),
):
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403, detail="Only a CEO or system administrator can approve workflows"
        )
    execution = db.get(WorkflowExecution, execution_id)
    approval = db.scalar(
        select(WorkflowApproval).where(WorkflowApproval.execution_id == execution_id)
    )
    if not execution or not approval:
        raise HTTPException(status_code=404, detail="Approval request not found")
    if approval.decision != "pending" or execution.status != "awaiting_approval":
        raise HTTPException(status_code=409, detail="This approval request is already complete")
    approval.decision = payload.decision
    approval.decided_by = actor.id
    approval.decided_at = datetime.now(UTC)
    approval.note = payload.note
    if payload.decision == "rejected":
        execution.status = "rejected"
        execution.finished_at = datetime.now(UTC)
        _audit(
            db, request, actor, "automations.execution.rejected", "workflow_execution", execution.id
        )
        db.commit()
        db.refresh(execution)
        return execution

    execution.status = "queued"
    workflow = db.get(AutomationWorkflow, execution.workflow_id)
    if not workflow or not workflow.is_active:
        raise HTTPException(status_code=409, detail="Workflow is no longer active")
    _audit(db, request, actor, "automations.execution.approved", "workflow_execution", execution.id)
    db.commit()
    db.refresh(execution)
    return _dispatch(db, request, actor, workflow, execution)


@router.post(
    "/workflow-executions/{execution_id}/retry",
    response_model=WorkflowExecutionRead,
    status_code=202,
)
def retry_workflow_execution(
    execution_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("automations.execute")),
    _csrf=Depends(require_csrf),
):
    execution = db.get(WorkflowExecution, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    if execution.status != "failed":
        raise HTTPException(status_code=409, detail="Only failed executions can be retried")
    if execution.attempt_count >= MAX_AUTOMATION_ATTEMPTS:
        raise HTTPException(
            status_code=409,
            detail=f"Execution reached the {MAX_AUTOMATION_ATTEMPTS}-attempt limit",
        )
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        if execution.requested_by != actor.id:
            raise HTTPException(status_code=403, detail="Cannot retry another user's execution")
    workflow = db.get(AutomationWorkflow, execution.workflow_id)
    if not workflow or not workflow.is_active:
        raise HTTPException(status_code=409, detail="Workflow is no longer active")

    execution.status = "queued"
    execution.error_summary = None
    execution.finished_at = None
    db.commit()
    db.refresh(execution)
    _audit(
        db,
        request,
        actor,
        "automations.execution.retry",
        "workflow_execution",
        execution.id,
    )
    db.commit()
    return _dispatch(db, request, actor, workflow, execution)
