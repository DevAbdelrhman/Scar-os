from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl, field_validator


class ReadModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserRead(ReadModel):
    id: int
    email: EmailStr
    full_name: str
    is_active: bool
    profile_photo_url: str | None = None
    department_id: int | None = None
    department_name: str | None = None
    roles: list[str] = Field(default_factory=list)
    permissions: list[str] = Field(default_factory=list)


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=14, max_length=256)
    roles: list[str] = Field(default_factory=lambda: ["EMPLOYEE"], max_length=10)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=256)
    new_password: str = Field(min_length=14, max_length=256)


class ProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    job_title: str | None = Field(default=None, min_length=2, max_length=160)


class ProfileRead(ReadModel):
    id: int
    email: EmailStr
    full_name: str
    roles: list[str]
    department_name: str | None
    department_key: str | None
    profile_photo_url: str | None
    job_title: str | None
    start_date: date | None


class UserStatusUpdate(BaseModel):
    is_active: bool


class UserRolesUpdate(BaseModel):
    roles: list[str] = Field(min_length=1, max_length=10)


class PasswordReset(BaseModel):
    new_password: str = Field(min_length=14, max_length=256)


class UserDepartmentUpdate(BaseModel):
    department_id: int | None = None
    make_department_lead: bool = False


class PortalClientSummary(ReadModel):
    id: int
    name: str
    company_name: str | None
    status: str


class PortalProfile(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    clients: list[PortalClientSummary]


class PortalProjectRead(BaseModel):
    id: int
    name: str
    status: str
    start_date: date | None
    due_date: date | None
    created_at: datetime
    updated_at: datetime


class RoleRead(ReadModel):
    id: int
    key: str
    label: str
    is_system: bool


class ServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    department_id: int | None = None
    description: str | None = Field(default=None, max_length=10000)
    pricing_model: str | None = Field(default=None, pattern="^(fixed|hourly|retainer|custom)$")
    price_minor: int | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    is_active: bool | None = None


class InvoiceUpdate(BaseModel):
    number: str | None = Field(default=None, min_length=1, max_length=80)
    client_id: int | None = None
    project_id: int | None = None
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    total_minor: int | None = Field(default=None, ge=0)
    due_at: date | None = None


class PaymentCreate(BaseModel):
    invoice_id: int
    amount_minor: int = Field(gt=0)
    status: str = Field(default="paid", pattern="^(pending|paid|failed)$")
    reference: str | None = Field(default=None, max_length=200)


class PaymentUpdate(BaseModel):
    status: str = Field(pattern="^(pending|paid|failed|refunded)$")
    reference: str | None = Field(default=None, max_length=200)


class PaymentRead(ReadModel):
    id: int
    invoice_id: int
    amount_minor: int
    currency: str
    status: str
    reference: str | None
    paid_at: datetime | None
    created_at: datetime


class InvoiceIssued(BaseModel):
    id: int
    number: str
    status: str
    issued_at: date | None


class InvoiceLineItemCreate(BaseModel):
    description: str = Field(min_length=2, max_length=500)
    quantity: Decimal = Field(default=Decimal("1"), gt=0, max_digits=12, decimal_places=2)
    unit_price_minor: int = Field(ge=0)


class InvoiceLineItemRead(ReadModel):
    id: int
    invoice_id: int
    description: str
    quantity: Decimal
    unit_price_minor: int
    line_total_minor: int


class ExpenseCreate(BaseModel):
    project_id: int | None = None
    category: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=2, max_length=500)
    amount_minor: int = Field(gt=0)
    currency: str = Field(default="EGP", min_length=3, max_length=3)
    incurred_at: date | None = None


class ExpenseRead(ReadModel):
    id: int
    project_id: int | None
    category: str
    description: str
    amount_minor: int
    currency: str
    incurred_at: date | None
    created_by: int
    created_at: datetime


class ProposalItemInput(BaseModel):
    service_id: int | None = None
    description: str = Field(min_length=2, max_length=500)
    quantity: Decimal = Field(default=Decimal("1"), gt=0, max_digits=12, decimal_places=2)
    unit_price_minor: int = Field(ge=0)


class ProposalCreate(BaseModel):
    reference: str = Field(min_length=2, max_length=80)
    client_id: int
    title: str = Field(min_length=2, max_length=200)
    summary: str | None = Field(default=None, max_length=5000)
    currency: str = Field(default="EGP", min_length=3, max_length=3)
    valid_until: date | None = None
    items: list[ProposalItemInput] = Field(min_length=1, max_length=100)


class ProposalLineItemRead(ReadModel):
    id: int
    service_id: int | None
    description: str
    quantity: Decimal
    unit_price_minor: int
    line_total_minor: int


class ProposalRead(ReadModel):
    id: int
    reference: str
    client_id: int
    title: str
    summary: str | None
    status: str
    currency: str
    total_minor: int
    created_by: int
    approved_by: int | None
    approved_at: datetime | None
    valid_until: date | None
    items: list[ProposalLineItemRead] = Field(default_factory=list)
    created_at: datetime


class MeetingCreate(BaseModel):
    client_id: int | None = None
    lead_id: int | None = None
    project_id: int | None = None
    subject: str = Field(min_length=2, max_length=200)
    starts_at: datetime
    ends_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=5000)


class MeetingRead(ReadModel):
    id: int
    client_id: int | None
    lead_id: int | None
    project_id: int | None
    created_by: int
    subject: str
    starts_at: datetime
    ends_at: datetime | None
    notes: str | None
    created_at: datetime


class CommunicationCreate(BaseModel):
    client_id: int | None = None
    lead_id: int | None = None
    channel: str = Field(pattern="^(email|phone|meeting|whatsapp|telegram|other)$")
    summary: str = Field(min_length=2, max_length=300)
    occurred_at: datetime


class CommunicationRead(ReadModel):
    id: int
    client_id: int | None
    lead_id: int | None
    created_by: int
    channel: str
    summary: str
    occurred_at: datetime
    created_at: datetime


class AttendanceCreate(BaseModel):
    employee_id: int
    work_date: date
    clock_in_at: datetime | None = None
    clock_out_at: datetime | None = None
    status: str = Field(default="present", pattern="^(present|absent|leave|remote)$")
    note: str | None = Field(default=None, max_length=500)


class AttendanceRead(ReadModel):
    id: int
    employee_id: int
    work_date: date
    clock_in_at: datetime | None
    clock_out_at: datetime | None
    status: str
    note: str | None
    recorded_by: int


class ProjectCommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)
    task_id: int | None = None
    visibility: str = Field(default="internal", pattern="^(internal|client)$")


class ProjectCommentRead(ReadModel):
    id: int
    project_id: int
    task_id: int | None
    author_user_id: int
    visibility: str
    body: str
    created_at: datetime


class TaskCommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


class TaskCommentRead(ReadModel):
    id: int
    task_id: int
    author_user_id: int
    body: str
    created_at: datetime


class FeedbackCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    body: str | None = Field(default=None, max_length=3000)


class FeedbackRead(ReadModel):
    id: int
    project_id: int
    client_id: int
    author_user_id: int
    rating: int
    body: str | None
    created_at: datetime


class DeliveryApprovalCreate(BaseModel):
    message: str | None = Field(default=None, max_length=3000)


class DeliveryApprovalDecision(BaseModel):
    decision: str = Field(pattern="^(approved|changes_requested)$")
    message: str | None = Field(default=None, max_length=3000)


class DeliveryApprovalRead(ReadModel):
    id: int
    project_id: int
    client_id: int
    requested_by: int
    decision: str
    message: str | None
    decision_message: str | None
    decided_by: int | None
    decided_at: datetime | None
    created_at: datetime


class TicketCreate(BaseModel):
    client_id: int | None = None
    subject: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=5, max_length=10000)
    priority: str = Field(default="normal", pattern="^(low|normal|high|urgent)$")


class TicketRead(ReadModel):
    id: int
    client_id: int
    opened_by: int | None
    subject: str
    description: str
    status: str
    priority: str
    assigned_to: int | None
    created_at: datetime
    updated_at: datetime


class TicketUpdate(BaseModel):
    status: str | None = Field(
        default=None, pattern="^(open|in_progress|waiting_for_client|resolved|closed)$"
    )
    priority: str | None = Field(default=None, pattern="^(low|normal|high|urgent)$")
    assigned_to: int | None = None


class NotificationRead(ReadModel):
    id: int
    user_id: int
    title: str
    body: str
    link: str | None
    read_at: datetime | None
    created_at: datetime


class FileRead(ReadModel):
    id: int
    original_name: str
    content_type: str
    byte_size: int
    client_id: int | None
    is_client_shared: bool
    created_at: datetime


class FileSharingUpdate(BaseModel):
    client_shared: bool


class NotificationMarkRead(BaseModel):
    read: bool = True


class ClientPortalUserAssign(BaseModel):
    user_id: int


class AutomationCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    trigger_type: str = Field(min_length=2, max_length=100)
    external_id: str = Field(pattern="^[A-Za-z0-9_-]{2,200}$")
    requires_approval: bool = True


class AutomationRead(ReadModel):
    id: int
    name: str
    trigger_type: str
    external_id: str | None
    is_active: bool
    requires_approval: bool
    created_by: int
    created_at: datetime


class AutomationInput(BaseModel):
    input_summary: dict[str, str | int | bool | None] = Field(default_factory=dict, max_length=50)


class WorkflowExecutionRead(ReadModel):
    id: int
    workflow_id: int
    status: str
    attempt_count: int
    input_summary: dict
    output_summary: dict
    error_summary: str | None
    started_at: datetime | None
    finished_at: datetime | None
    created_at: datetime


class WorkflowApprovalDecision(BaseModel):
    decision: str = Field(pattern="^(approved|rejected)$")
    note: str | None = Field(default=None, max_length=1000)


class CaseStudyUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    summary: str | None = Field(default=None, min_length=10, max_length=1000)
    body: str | None = Field(default=None, min_length=20, max_length=20000)
    language: str | None = Field(default=None, pattern="^(en|ar)$")
    published: bool | None = None


class AssistantQuery(BaseModel):
    question: str = Field(min_length=3, max_length=4000)


class AssistantResponse(BaseModel):
    answer: str
    context_items: int


class CaseStudyCreate(BaseModel):
    slug: str = Field(pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=180)
    title: str = Field(min_length=3, max_length=200)
    summary: str = Field(min_length=10, max_length=1000)
    body: str = Field(min_length=20, max_length=20000)
    language: str = Field(default="en", pattern="^(en|ar)$")


class CaseStudyRead(ReadModel):
    id: int
    slug: str
    title: str
    summary: str
    body: str
    language: str
    published: bool
    created_at: datetime


class CareerSubmissionCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=80)
    role_interest: str = Field(min_length=2, max_length=160)
    portfolio_url: HttpUrl | None = Field(default=None, max_length=1000)
    message: str = Field(min_length=10, max_length=5000)
    language: str = Field(default="en", pattern="^(en|ar)$")
    consent: bool
    website: str | None = Field(default=None, max_length=500)


class CareerSubmissionRead(ReadModel):
    id: int
    full_name: str
    email: EmailStr
    phone: str | None
    role_interest: str
    portfolio_url: str | None
    message: str
    language: str
    status: str
    consented_at: datetime
    created_at: datetime


class CareerSubmissionStatusUpdate(BaseModel):
    status: str = Field(pattern="^(new|reviewing|closed)$")


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class PublicLeadSubmission(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    company: str | None = Field(default=None, max_length=200)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=80)
    service: str | None = Field(default=None, max_length=200)
    message: str = Field(min_length=10, max_length=5000)
    language: str = Field(default="en", pattern="^(en|ar)$")
    website: str | None = Field(default=None, max_length=500)


class CsrfResponse(BaseModel):
    csrf_token: str


class MessageResponse(BaseModel):
    message: str


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=3000)
    is_active: bool = True


class DepartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=3000)
    is_active: bool | None = None


class DepartmentRead(ReadModel):
    id: int
    name: str
    description: str | None
    is_active: bool
    created_at: datetime


class EmployeeCreate(BaseModel):
    user_id: int
    department_id: int | None = None
    job_title: str = Field(min_length=2, max_length=160)
    start_date: date | None = None
    is_active: bool = True


class EmployeeRead(ReadModel):
    id: int
    user_id: int
    department_id: int | None
    job_title: str
    start_date: date | None
    is_active: bool
    created_at: datetime


class ClientCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    company_name: str | None = Field(default=None, max_length=200)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=80)
    website: str | None = Field(default=None, max_length=500)
    status: str = Field(default="active", pattern="^(active|inactive|prospect)$")
    notes: str | None = Field(default=None, max_length=10000)


class ClientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    company_name: str | None = Field(default=None, max_length=200)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=80)
    website: str | None = Field(default=None, max_length=500)
    status: str | None = Field(default=None, pattern="^(active|inactive|prospect)$")
    notes: str | None = Field(default=None, max_length=10000)


class ClientRead(ReadModel):
    id: int
    name: str
    company_name: str | None
    email: EmailStr | None
    phone: str | None
    website: str | None
    status: str
    notes: str | None
    created_at: datetime
    updated_at: datetime


class LeadCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    company_name: str | None = Field(default=None, max_length=200)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=80)
    source: str | None = Field(default=None, max_length=120)
    status: str = Field(default="new", pattern="^(new|contacted|qualified|proposal|won|lost)$")
    assigned_to: int | None = None
    notes: str | None = Field(default=None, max_length=10000)
    next_follow_up_at: datetime | None = None


class LeadUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    company_name: str | None = Field(default=None, max_length=200)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=80)
    source: str | None = Field(default=None, max_length=120)
    status: str | None = Field(
        default=None, pattern="^(new|contacted|qualified|proposal|won|lost)$"
    )
    assigned_to: int | None = None
    notes: str | None = Field(default=None, max_length=10000)
    next_follow_up_at: datetime | None = None


class LeadRead(ReadModel):
    id: int
    name: str
    company_name: str | None
    email: EmailStr | None
    phone: str | None
    source: str | None
    status: str
    assigned_to: int | None
    notes: str | None
    next_follow_up_at: datetime | None
    converted_client_id: int | None
    created_at: datetime
    updated_at: datetime


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    client_id: int | None = None
    department_id: int | None = None
    manager_user_id: int | None = None
    status: str = Field(default="planned", pattern="^(planned|active|on_hold|completed|cancelled)$")
    priority: str = Field(default="normal", pattern="^(low|normal|high|urgent)$")
    start_date: date | None = None
    due_date: date | None = None
    budget_minor: int | None = Field(default=None, ge=0)
    currency: str = Field(default="EGP", min_length=3, max_length=3)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.upper()


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    client_id: int | None = None
    department_id: int | None = None
    manager_user_id: int | None = None
    status: str | None = Field(
        default=None, pattern="^(planned|active|on_hold|completed|cancelled)$"
    )
    priority: str | None = Field(default=None, pattern="^(low|normal|high|urgent)$")
    start_date: date | None = None
    due_date: date | None = None
    budget_minor: int | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, min_length=3, max_length=3)


class ProjectRead(ReadModel):
    id: int
    name: str
    description: str | None
    client_id: int | None
    department_id: int | None
    manager_user_id: int | None
    status: str
    priority: str
    start_date: date | None
    due_date: date | None
    budget_minor: int | None
    currency: str
    created_at: datetime
    updated_at: datetime


class MilestoneCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    due_date: date | None = None


class MilestoneUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    status: str | None = Field(default=None, pattern="^(planned|active|completed|cancelled)$")
    due_date: date | None = None


class MilestoneRead(ReadModel):
    id: int
    project_id: int
    name: str
    status: str
    due_date: date | None
    created_at: datetime


class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    project_id: int | None = None
    milestone_id: int | None = None
    assigned_to: int | None = None
    parent_task_id: int | None = None
    depends_on_task_id: int | None = None
    priority: str = Field(default="normal", pattern="^(low|normal|high|urgent)$")
    status: str = Field(default="todo", pattern="^(todo|in_progress|blocked|done|cancelled)$")
    due_at: datetime | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=10000)
    project_id: int | None = None
    milestone_id: int | None = None
    assigned_to: int | None = None
    parent_task_id: int | None = None
    depends_on_task_id: int | None = None
    priority: str | None = Field(default=None, pattern="^(low|normal|high|urgent)$")
    status: str | None = Field(default=None, pattern="^(todo|in_progress|blocked|done|cancelled)$")
    due_at: datetime | None = None


class TaskRead(ReadModel):
    id: int
    title: str
    description: str | None
    project_id: int | None
    milestone_id: int | None
    assigned_to: int | None
    created_by: int
    parent_task_id: int | None
    depends_on_task_id: int | None
    priority: str
    status: str
    due_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ServiceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    department_id: int | None = None
    description: str | None = Field(default=None, max_length=10000)
    pricing_model: str = Field(default="custom", pattern="^(fixed|hourly|retainer|custom)$")
    price_minor: int | None = Field(default=None, ge=0)
    currency: str = Field(default="EGP", min_length=3, max_length=3)
    is_active: bool = True


class ServiceRead(ReadModel):
    id: int
    name: str
    department_id: int | None
    description: str | None
    pricing_model: str
    price_minor: int | None
    currency: str
    is_active: bool
    created_at: datetime


class InvoiceCreate(BaseModel):
    number: str = Field(min_length=1, max_length=80)
    client_id: int
    project_id: int | None = None
    currency: str = Field(default="EGP", min_length=3, max_length=3)
    total_minor: int = Field(default=0, ge=0)
    issued_at: date | None = None
    due_at: date | None = None


class InvoiceRead(ReadModel):
    id: int
    number: str
    client_id: int
    project_id: int | None
    status: str
    currency: str
    total_minor: int
    issued_at: date | None
    due_at: date | None
    created_at: datetime


class Page(BaseModel):
    items: list[dict]
    total: int
    limit: int
    offset: int
