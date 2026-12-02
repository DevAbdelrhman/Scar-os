from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Permission, Role, User

PERMISSION_LABELS = {
    f"{resource}.{action}": f"{action.title()} {resource.replace('.', ' ')}"
    for resource in (
        "users",
        "roles",
        "departments",
        "employees",
        "leads",
        "clients",
        "projects",
        "tasks",
        "services",
        "proposals",
        "invoices",
        "payments",
        "expenses",
        "files",
        "tickets",
        "reports",
        "automations",
        "ai",
        "security",
        "api_keys",
        "website",
        "attendance",
        "meetings",
        "communications",
        "notifications",
        "client_portal",
        "careers",
    )
    for action in ("read", "create", "update", "delete")
}
PERMISSION_LABELS.update(
    {
        "automations.execute": "Execute automations",
        "automations.approve": "Approve automation actions",
        "reports.export": "Export reports",
        "proposals.approve": "Approve proposals",
        "invoices.issue": "Issue client invoices",
        "projects.publish": "Publish client-visible project content",
        "security.audit.read": "Read security audit logs",
        "users.manage_roles": "Assign user roles",
        "ai.use": "Use the internal AI assistant",
    }
)

ROLE_DEFINITIONS = {
    "CEO": {
        "label": "Founder & CEO",
        "permissions": set(PERMISSION_LABELS),
    },
    "ADMIN": {
        "label": "System Administrator",
        "permissions": set(PERMISSION_LABELS) - {"roles.delete", "security.delete"},
    },
    "FINANCE_MANAGER": {
        "label": "Finance Manager",
        "permissions": {
            "clients.read",
            "projects.read",
            "services.read",
            "proposals.read",
            "proposals.create",
            "invoices.read",
            "invoices.create",
            "invoices.update",
            "invoices.issue",
            "payments.read",
            "payments.create",
            "payments.update",
            "expenses.read",
            "expenses.create",
            "reports.read",
            "reports.export",
            "ai.use",
        },
    },
    "DEPARTMENT_LEAD": {
        "label": "Department Lead",
        "permissions": {
            "departments.read",
            "employees.read",
            "leads.read",
            "leads.update",
            "clients.read",
            "projects.read",
            "projects.update",
            "tasks.read",
            "tasks.create",
            "tasks.update",
            "services.read",
            "reports.read",
            "files.read",
            "tickets.read",
            "tickets.update",
            "meetings.read",
            "meetings.create",
            "communications.read",
            "communications.create",
            "attendance.read",
            "automations.read",
            "automations.execute",
            "ai.use",
        },
    },
    "EMPLOYEE": {
        "label": "Employee",
        "permissions": {
            "reports.read",
            "projects.read",
            "tasks.read",
            "tasks.update",
            "files.read",
            "tickets.read",
            "attendance.read",
            "attendance.create",
            "notifications.read",
            "notifications.update",
            "ai.use",
        },
    },
    "CLIENT": {
        "label": "Client Portal User",
        "permissions": {"client_portal.read", "client_portal.create", "client_portal.update"},
    },
}


def seed_roles(db: Session) -> None:
    permissions: dict[str, Permission] = {}
    for key, label in PERMISSION_LABELS.items():
        item = db.scalar(select(Permission).where(Permission.key == key))
        if item is None:
            item = Permission(key=key, label=label)
            db.add(item)
        permissions[key] = item
    db.flush()

    for key, definition in ROLE_DEFINITIONS.items():
        role = db.scalar(select(Role).where(Role.key == key))
        if role is None:
            role = Role(key=key, label=definition["label"], is_system=True)
            db.add(role)
        else:
            role.label = definition["label"]
            role.is_system = True
        role.permissions = [permissions[name] for name in sorted(definition["permissions"])]
    db.commit()


def assign_role(db: Session, user: User, role_key: str) -> None:
    role = db.scalar(select(Role).where(Role.key == role_key))
    if role is None:
        raise ValueError(f"Role {role_key} has not been seeded")
    if role not in user.roles:
        user.roles.append(role)
