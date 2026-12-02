from datetime import UTC, datetime
from decimal import ROUND_HALF_UP, Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.dependencies import require_csrf, require_permission
from app.models import (
    AttendanceRecord,
    Client,
    CommunicationRecord,
    Employee,
    Expense,
    Invoice,
    InvoiceLineItem,
    Lead,
    Meeting,
    Payment,
    Project,
    Proposal,
    ProposalLineItem,
    Service,
    User,
)
from app.schemas import (
    AttendanceCreate,
    AttendanceRead,
    CommunicationCreate,
    CommunicationRead,
    ExpenseCreate,
    ExpenseRead,
    InvoiceIssued,
    InvoiceLineItemCreate,
    InvoiceLineItemRead,
    MeetingCreate,
    MeetingRead,
    PaymentCreate,
    PaymentRead,
    PaymentUpdate,
    ProposalCreate,
    ProposalLineItemRead,
    ProposalRead,
)

router = APIRouter(tags=["finance and company operations"])


def _audit(
    db: Session,
    request: Request,
    actor: User,
    action: str,
    kind: str,
    record_id: int,
    fields: list[str],
):
    record_audit(
        db,
        request,
        action=action,
        resource_type=kind,
        resource_id=record_id,
        actor=actor,
        details={"changed_fields": fields},
    )


def _proposal_read(db: Session, proposal: Proposal) -> ProposalRead:
    items = db.scalars(
        select(ProposalLineItem)
        .where(ProposalLineItem.proposal_id == proposal.id)
        .order_by(ProposalLineItem.id)
    ).all()
    return ProposalRead(
        id=proposal.id,
        reference=proposal.reference,
        client_id=proposal.client_id,
        title=proposal.title,
        summary=proposal.summary,
        status=proposal.status,
        currency=proposal.currency,
        total_minor=proposal.total_minor,
        created_by=proposal.created_by,
        approved_by=proposal.approved_by,
        approved_at=proposal.approved_at,
        valid_until=proposal.valid_until,
        items=[ProposalLineItemRead.model_validate(item) for item in items],
        created_at=proposal.created_at,
    )


def _paid_amount(db: Session, invoice_id: int) -> int:
    return int(
        db.scalar(
            select(func.coalesce(func.sum(Payment.amount_minor), 0)).where(
                Payment.invoice_id == invoice_id, Payment.status == "paid"
            )
        )
        or 0
    )


def _sync_invoice_status(db: Session, invoice: Invoice) -> None:
    if invoice.status in {"draft", "void"}:
        return
    paid = _paid_amount(db, invoice.id)
    if paid >= invoice.total_minor:
        invoice.status = "paid"
    elif paid > 0:
        invoice.status = "partially_paid"
    else:
        invoice.status = (
            "overdue" if invoice.due_at and invoice.due_at < datetime.now(UTC).date() else "sent"
        )


@router.post("/invoices/{invoice_id}/issue", response_model=InvoiceIssued, status_code=200)
def issue_invoice(
    invoice_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("invoices.issue")),
    _csrf=Depends(require_csrf),
):
    invoice = db.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status != "draft":
        raise HTTPException(status_code=409, detail="Only draft invoices can be issued")
    if invoice.total_minor <= 0:
        raise HTTPException(
            status_code=409, detail="Add at least one positive invoice amount before issuing"
        )
    current_date = datetime.now(UTC).date()
    invoice.status = "overdue" if invoice.due_at and invoice.due_at < current_date else "sent"
    invoice.issued_at = invoice.issued_at or current_date
    _audit(db, request, actor, "invoices.issue", "invoice", invoice.id, ["status", "issued_at"])
    db.commit()
    db.refresh(invoice)
    # Email delivery is intentionally separate; this records a human-approved issue action.
    return InvoiceIssued(
        id=invoice.id,
        number=invoice.number,
        status=invoice.status,
        issued_at=invoice.issued_at,
    )


@router.get("/payments", response_model=list[PaymentRead])
def list_payments(
    invoice_id: int | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("payments.read")),
):
    statement = select(Payment).order_by(Payment.created_at.desc()).limit(limit).offset(offset)
    if invoice_id:
        statement = statement.where(Payment.invoice_id == invoice_id)
    return db.scalars(statement).all()


@router.post("/payments", response_model=PaymentRead, status_code=201)
def create_payment(
    payload: PaymentCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("payments.create")),
    _csrf=Depends(require_csrf),
):
    invoice = db.get(Invoice, payload.invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status in {"draft", "void", "paid"}:
        raise HTTPException(status_code=409, detail="This invoice cannot accept another payment")
    if (
        payload.status == "paid"
        and _paid_amount(db, invoice.id) + payload.amount_minor > invoice.total_minor
    ):
        raise HTTPException(status_code=409, detail="Payment exceeds the invoice balance")
    payment = Payment(
        invoice_id=invoice.id,
        amount_minor=payload.amount_minor,
        currency=invoice.currency,
        status=payload.status,
        reference=payload.reference,
        paid_at=datetime.now(UTC) if payload.status == "paid" else None,
    )
    db.add(payment)
    db.flush()
    _sync_invoice_status(db, invoice)
    _audit(
        db,
        request,
        actor,
        "payments.create",
        "payment",
        payment.id,
        ["invoice_id", "amount_minor", "status"],
    )
    db.commit()
    db.refresh(payment)
    return payment


@router.patch("/payments/{payment_id}", response_model=PaymentRead)
def update_payment(
    payment_id: int,
    payload: PaymentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("payments.update")),
    _csrf=Depends(require_csrf),
):
    payment = db.get(Payment, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    allowed = {
        "pending": {"paid", "failed"},
        "failed": set(),
        "paid": {"refunded"},
        "refunded": set(),
    }
    if payload.status != payment.status and payload.status not in allowed[payment.status]:
        raise HTTPException(status_code=409, detail="Invalid payment status transition")
    invoice = db.get(Invoice, payment.invoice_id)
    if (
        payload.status == "paid"
        and payment.status != "paid"
        and _paid_amount(db, payment.invoice_id) + payment.amount_minor > invoice.total_minor
    ):
        raise HTTPException(status_code=409, detail="Payment exceeds the invoice balance")
    payment.status = payload.status
    payment.reference = payload.reference
    if payload.status == "paid":
        payment.paid_at = datetime.now(UTC)
    _sync_invoice_status(db, invoice)
    _audit(
        db, request, actor, "payments.status.update", "payment", payment.id, ["status", "reference"]
    )
    db.commit()
    db.refresh(payment)
    return payment


@router.get("/expenses", response_model=list[ExpenseRead])
def list_expenses(
    project_id: int | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("expenses.read")),
):
    statement = (
        select(Expense)
        .order_by(Expense.incurred_at.desc(), Expense.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    if project_id:
        statement = statement.where(Expense.project_id == project_id)
    return db.scalars(statement).all()


@router.post("/expenses", response_model=ExpenseRead, status_code=201)
def create_expense(
    payload: ExpenseCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("expenses.create")),
    _csrf=Depends(require_csrf),
):
    if payload.project_id and not db.get(Project, payload.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    values = payload.model_dump()
    values["currency"] = payload.currency.upper()
    expense = Expense(**values, created_by=actor.id)
    db.add(expense)
    db.flush()
    _audit(
        db,
        request,
        actor,
        "expenses.create",
        "expense",
        expense.id,
        ["project_id", "category", "amount_minor"],
    )
    db.commit()
    db.refresh(expense)
    return expense


@router.post("/invoices/{invoice_id}/items", response_model=InvoiceLineItemRead, status_code=201)
def add_invoice_item(
    invoice_id: int,
    payload: InvoiceLineItemCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("invoices.update")),
    _csrf=Depends(require_csrf),
):
    invoice = db.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status != "draft":
        raise HTTPException(status_code=409, detail="Only draft invoices can be edited")
    line_total = int(
        (payload.quantity * Decimal(payload.unit_price_minor)).quantize(
            Decimal("1"), rounding=ROUND_HALF_UP
        )
    )
    item = InvoiceLineItem(
        invoice_id=invoice.id,
        description=payload.description.strip(),
        quantity=payload.quantity,
        unit_price_minor=payload.unit_price_minor,
        line_total_minor=line_total,
    )
    db.add(item)
    invoice.total_minor += line_total
    db.flush()
    _audit(db, request, actor, "invoices.items.create", "invoice", invoice.id, ["line_item"])
    db.commit()
    db.refresh(item)
    return item


@router.get("/proposals", response_model=list[ProposalRead])
def list_proposals(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("proposals.read")),
):
    items = db.scalars(
        select(Proposal).order_by(Proposal.created_at.desc()).limit(limit).offset(offset)
    ).all()
    return [_proposal_read(db, item) for item in items]


@router.post("/proposals", response_model=ProposalRead, status_code=201)
def create_proposal(
    payload: ProposalCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("proposals.create")),
    _csrf=Depends(require_csrf),
):
    if not db.get(Client, payload.client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    if db.scalar(select(Proposal.id).where(Proposal.reference == payload.reference)):
        raise HTTPException(status_code=409, detail="Proposal reference already exists")
    total_minor = 0
    line_items = []
    for item in payload.items:
        if item.service_id and not db.get(Service, item.service_id):
            raise HTTPException(status_code=404, detail="Service not found")
        line_total = int(
            (item.quantity * Decimal(item.unit_price_minor)).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )
        )
        total_minor += line_total
        line_items.append(
            ProposalLineItem(
                service_id=item.service_id,
                description=item.description.strip(),
                quantity=item.quantity,
                unit_price_minor=item.unit_price_minor,
                line_total_minor=line_total,
            )
        )
    proposal = Proposal(
        reference=payload.reference.strip(),
        client_id=payload.client_id,
        title=payload.title.strip(),
        summary=payload.summary,
        currency=payload.currency.upper(),
        status="draft",
        total_minor=total_minor,
        valid_until=payload.valid_until,
        created_by=actor.id,
    )
    db.add(proposal)
    db.flush()
    for item in line_items:
        item.proposal_id = proposal.id
        db.add(item)
    db.flush()
    _audit(
        db,
        request,
        actor,
        "proposals.create",
        "proposal",
        proposal.id,
        ["client_id", "total_minor", "items"],
    )
    db.commit()
    db.refresh(proposal)
    return _proposal_read(db, proposal)


@router.post("/proposals/{proposal_id}/approve", response_model=ProposalRead)
def approve_proposal(
    proposal_id: int,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("proposals.approve")),
    _csrf=Depends(require_csrf),
):
    proposal = db.get(Proposal, proposal_id)
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    if not any(role.key in {"CEO", "ADMIN"} for role in actor.roles):
        raise HTTPException(
            status_code=403,
            detail="Proposal pricing approval is restricted to CEO or system administrator",
        )
    if proposal.status != "draft":
        raise HTTPException(status_code=409, detail="Only draft proposals can be approved")
    proposal.status = "approved"
    proposal.approved_by = actor.id
    proposal.approved_at = datetime.now(UTC)
    _audit(
        db,
        request,
        actor,
        "proposals.approve",
        "proposal",
        proposal.id,
        ["status", "approved_by", "approved_at"],
    )
    db.commit()
    db.refresh(proposal)
    return _proposal_read(db, proposal)


@router.get("/meetings", response_model=list[MeetingRead])
def list_meetings(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("meetings.read")),
):
    return db.scalars(
        select(Meeting).order_by(Meeting.starts_at.desc()).limit(limit).offset(offset)
    ).all()


@router.post("/meetings", response_model=MeetingRead, status_code=201)
def create_meeting(
    payload: MeetingCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("meetings.create")),
    _csrf=Depends(require_csrf),
):
    if not any([payload.client_id, payload.lead_id, payload.project_id]):
        raise HTTPException(status_code=422, detail="A client, lead, or project must be linked")
    if payload.ends_at and payload.ends_at <= payload.starts_at:
        raise HTTPException(status_code=422, detail="Meeting end must be after its start")
    for value, model, label in (
        (payload.client_id, Client, "Client"),
        (payload.lead_id, Lead, "Lead"),
        (payload.project_id, Project, "Project"),
    ):
        if value and not db.get(model, value):
            raise HTTPException(status_code=404, detail=f"{label} not found")
    meeting = Meeting(**payload.model_dump(), created_by=actor.id)
    db.add(meeting)
    db.flush()
    _audit(db, request, actor, "meetings.create", "meeting", meeting.id, ["subject", "starts_at"])
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("/communications", response_model=list[CommunicationRead])
def list_communications(
    client_id: int | None = None,
    lead_id: int | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _actor: User = Depends(require_permission("communications.read")),
):
    statement = (
        select(CommunicationRecord)
        .order_by(CommunicationRecord.occurred_at.desc())
        .limit(limit)
        .offset(offset)
    )
    if client_id:
        statement = statement.where(CommunicationRecord.client_id == client_id)
    if lead_id:
        statement = statement.where(CommunicationRecord.lead_id == lead_id)
    return db.scalars(statement).all()


@router.post("/communications", response_model=CommunicationRead, status_code=201)
def create_communication(
    payload: CommunicationCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("communications.create")),
    _csrf=Depends(require_csrf),
):
    if bool(payload.client_id) == bool(payload.lead_id):
        raise HTTPException(
            status_code=422, detail="Link the communication to one client or one lead"
        )
    if payload.client_id and not db.get(Client, payload.client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    if payload.lead_id and not db.get(Lead, payload.lead_id):
        raise HTTPException(status_code=404, detail="Lead not found")
    record = CommunicationRecord(**payload.model_dump(), created_by=actor.id)
    db.add(record)
    db.flush()
    _audit(
        db,
        request,
        actor,
        "communications.create",
        "communication",
        record.id,
        ["channel", "summary"],
    )
    db.commit()
    db.refresh(record)
    return record


@router.get("/attendance", response_model=list[AttendanceRead])
def list_attendance(
    employee_id: int | None = None,
    limit: int = Query(default=100, ge=1, le=250),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("attendance.read")),
):
    statement = (
        select(AttendanceRecord)
        .order_by(AttendanceRecord.work_date.desc())
        .limit(limit)
        .offset(offset)
    )
    if employee_id:
        statement = statement.where(AttendanceRecord.employee_id == employee_id)
    roles = {role.key for role in actor.roles}
    if roles.intersection({"CEO", "ADMIN"}):
        pass
    elif "DEPARTMENT_LEAD" in roles:
        department_ids = select(Employee.department_id).where(
            Employee.user_id == actor.id,
            Employee.is_active.is_(True),
            Employee.department_id.is_not(None),
        )
        department_employee_ids = select(Employee.id).where(
            Employee.department_id.in_(department_ids), Employee.is_active.is_(True)
        )
        statement = statement.where(AttendanceRecord.employee_id.in_(department_employee_ids))
    else:
        own_employee = db.scalar(select(Employee.id).where(Employee.user_id == actor.id))
        statement = statement.where(AttendanceRecord.employee_id == own_employee or -1)
    return db.scalars(statement).all()


@router.post("/attendance", response_model=AttendanceRead, status_code=201)
def create_attendance(
    payload: AttendanceCreate,
    request: Request,
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("attendance.create")),
    _csrf=Depends(require_csrf),
):
    employee = db.get(Employee, payload.employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee profile not found")
    roles = {role.key for role in actor.roles}
    if not roles.intersection({"CEO", "ADMIN"}):
        if "DEPARTMENT_LEAD" in roles:
            lead_departments = select(Employee.department_id).where(
                Employee.user_id == actor.id,
                Employee.is_active.is_(True),
                Employee.department_id.is_not(None),
            )
            if (
                not employee.is_active
                or employee.department_id is None
                or employee.department_id not in db.scalars(lead_departments).all()
            ):
                raise HTTPException(status_code=403, detail="Employee is outside your department")
        elif employee.user_id != actor.id:
            raise HTTPException(status_code=403, detail="You can only record your own attendance")
    if payload.clock_in_at and payload.clock_out_at and payload.clock_out_at <= payload.clock_in_at:
        raise HTTPException(status_code=422, detail="Clock-out must be after clock-in")
    record = AttendanceRecord(**payload.model_dump(), recorded_by=actor.id)
    db.add(record)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Attendance for this employee and date already exists"
        ) from exc
    _audit(
        db,
        request,
        actor,
        "attendance.create",
        "attendance",
        record.id,
        ["employee_id", "work_date", "status"],
    )
    db.commit()
    db.refresh(record)
    return record
