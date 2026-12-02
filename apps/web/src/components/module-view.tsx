"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { OsShell, SignedInUser } from "@/components/os-shell";
import { AdminPanel } from "@/components/admin-panel";
import { AssistantPanel } from "@/components/assistant-panel";
import { AutomationPanel } from "@/components/automation-panel";
import { CareerSubmissionsPanel } from "@/components/career-submissions-panel";
import { FilesPanel } from "@/components/files-panel";
import { ProposalsPanel } from "@/components/proposals-panel";
import { ReportsPanel } from "@/components/reports-panel";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "number" | "date" | "datetime-local" | "select";
  required?: boolean;
  options?: string[];
  defaultValue?: string;
};
type Column = { key: string; label: string };
type ModuleConfig = {
  title: string;
  subtitle: string;
  endpoint: string;
  permission: string;
  createPermission?: string;
  columns: Column[];
  fields?: Field[];
  extraPermission?: string;
};
type TaskComment = { id: number; task_id: number; author_user_id: number; body: string; created_at: string };

const modules: Record<string, ModuleConfig> = {
  leads: { title: "CRM & leads", subtitle: "Manage prospective clients, follow-ups, and pipeline status.", endpoint: "leads", permission: "leads.read", createPermission: "leads.create", columns: [{ key: "name", label: "Contact" }, { key: "company_name", label: "Company" }, { key: "email", label: "Email" }, { key: "source", label: "Source" }, { key: "status", label: "Status" }, { key: "next_follow_up_at", label: "Next follow-up" }], fields: [{ name: "name", label: "Contact name", required: true }, { name: "company_name", label: "Company" }, { name: "email", label: "Email", type: "email" }, { name: "source", label: "Source" }, { name: "status", label: "Status", type: "select", defaultValue: "new", options: ["new", "contacted", "qualified", "proposal", "won", "lost"] }] },
  clients: { title: "Clients", subtitle: "Client profiles, contact information, and engagement status.", endpoint: "clients", permission: "clients.read", createPermission: "clients.create", columns: [{ key: "name", label: "Client" }, { key: "company_name", label: "Company" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }, { key: "status", label: "Status" }, { key: "created_at", label: "Added" }], fields: [{ name: "name", label: "Client name", required: true }, { name: "company_name", label: "Company" }, { name: "email", label: "Email", type: "email" }, { name: "phone", label: "Phone" }, { name: "status", label: "Status", type: "select", defaultValue: "active", options: ["active", "inactive", "prospect"] }] },
  projects: { title: "Projects", subtitle: "Project owners, deadlines, budgets, and delivery status.", endpoint: "projects", permission: "projects.read", createPermission: "projects.create", columns: [{ key: "name", label: "Project" }, { key: "client_id", label: "Client ID" }, { key: "status", label: "Status" }, { key: "priority", label: "Priority" }, { key: "due_date", label: "Due date" }, { key: "budget_minor", label: "Budget (minor units)" }], fields: [{ name: "name", label: "Project name", required: true }, { name: "client_id", label: "Client ID", type: "number" }, { name: "status", label: "Status", type: "select", defaultValue: "planned", options: ["planned", "active", "on_hold", "completed", "cancelled"] }, { name: "priority", label: "Priority", type: "select", defaultValue: "normal", options: ["low", "normal", "high", "urgent"] }, { name: "due_date", label: "Due date", type: "date" }, { name: "budget_minor", label: "Budget (minor units)", type: "number" }] },
  tasks: { title: "Tasks", subtitle: "Track assignments, priorities, subtasks, dependencies, and deadlines.", endpoint: "tasks", permission: "tasks.read", createPermission: "tasks.create", columns: [{ key: "title", label: "Task" }, { key: "project_id", label: "Project ID" }, { key: "parent_task_id", label: "Parent task" }, { key: "assigned_to", label: "Assignee ID" }, { key: "depends_on_task_id", label: "Depends on task" }, { key: "priority", label: "Priority" }, { key: "status", label: "Status" }, { key: "due_at", label: "Due" }], fields: [{ name: "title", label: "Task title", required: true }, { name: "project_id", label: "Project ID", type: "number" }, { name: "parent_task_id", label: "Parent task ID", type: "number" }, { name: "assigned_to", label: "Assignee user ID", type: "number" }, { name: "depends_on_task_id", label: "Depends on task ID", type: "number" }, { name: "priority", label: "Priority", type: "select", defaultValue: "normal", options: ["low", "normal", "high", "urgent"] }, { name: "status", label: "Status", type: "select", defaultValue: "todo", options: ["todo", "in_progress", "blocked", "done", "cancelled"] }, { name: "due_at", label: "Due date and time", type: "datetime-local" }] },
  departments: { title: "Departments", subtitle: "SCAR GROUP departments and their purpose.", endpoint: "departments", permission: "departments.read", createPermission: "departments.create", columns: [{ key: "name", label: "Department" }, { key: "description", label: "Description" }, { key: "is_active", label: "Active" }, { key: "created_at", label: "Created" }], fields: [{ name: "name", label: "Department name", required: true }, { name: "description", label: "Description" }] },
  employees: { title: "Team profiles", subtitle: "Employee profiles, roles, and department assignments.", endpoint: "employees", permission: "employees.read", createPermission: "employees.create", columns: [{ key: "user_id", label: "User ID" }, { key: "department_id", label: "Department ID" }, { key: "job_title", label: "Job title" }, { key: "start_date", label: "Start date" }, { key: "is_active", label: "Active" }], fields: [{ name: "user_id", label: "User ID", type: "number", required: true }, { name: "department_id", label: "Department ID", type: "number" }, { name: "job_title", label: "Job title", required: true }, { name: "start_date", label: "Start date", type: "date" }] },
  team: { title: "Team accounts", subtitle: "Manage SCAR OS user accounts and role assignments.", endpoint: "users", permission: "users.read", createPermission: "users.create", extraPermission: "users.manage_roles", columns: [{ key: "full_name", label: "Name" }, { key: "email", label: "Email" }, { key: "roles", label: "Roles" }, { key: "is_active", label: "Active" }], fields: [{ name: "full_name", label: "Full name", required: true }, { name: "email", label: "Work email", type: "email", required: true }, { name: "password", label: "Initial password (14+ characters)", type: "password", required: true }, { name: "roles", label: "Role keys (comma separated)", defaultValue: "EMPLOYEE" }] },
  services: { title: "Services", subtitle: "Service catalog, pricing models, and department ownership.", endpoint: "services", permission: "services.read", createPermission: "services.create", columns: [{ key: "name", label: "Service" }, { key: "pricing_model", label: "Pricing" }, { key: "price_minor", label: "Price (minor units)" }, { key: "currency", label: "Currency" }, { key: "is_active", label: "Active" }], fields: [{ name: "name", label: "Service name", required: true }, { name: "pricing_model", label: "Pricing model", type: "select", defaultValue: "custom", options: ["fixed", "hourly", "retainer", "custom"] }, { name: "price_minor", label: "Price (minor units)", type: "number" }, { name: "currency", label: "Currency", defaultValue: "EGP" }] },
  invoices: { title: "Finance & invoices", subtitle: "Track invoice status, due dates, and recorded receivables.", endpoint: "invoices", permission: "invoices.read", createPermission: "invoices.create", columns: [{ key: "number", label: "Invoice" }, { key: "client_id", label: "Client ID" }, { key: "status", label: "Status" }, { key: "total_minor", label: "Total (minor units)" }, { key: "currency", label: "Currency" }, { key: "due_at", label: "Due date" }], fields: [{ name: "number", label: "Invoice number", required: true }, { name: "client_id", label: "Client ID", type: "number", required: true }, { name: "total_minor", label: "Total (minor units)", type: "number", required: true }, { name: "currency", label: "Currency", defaultValue: "EGP" }, { name: "status", label: "Status", type: "select", defaultValue: "draft", options: ["draft", "sent", "partially_paid", "paid", "overdue", "void"] }, { name: "due_at", label: "Due date", type: "date" }] },
  payments: { title: "Payments", subtitle: "Record and reconcile payments against issued invoices.", endpoint: "payments", permission: "payments.read", createPermission: "payments.create", columns: [{ key: "invoice_id", label: "Invoice ID" }, { key: "amount_minor", label: "Amount" }, { key: "currency", label: "Currency" }, { key: "status", label: "Status" }, { key: "reference", label: "Reference" }, { key: "paid_at", label: "Paid date" }], fields: [{ name: "invoice_id", label: "Invoice ID", type: "number", required: true }, { name: "amount_minor", label: "Amount in minor units", type: "number", required: true }, { name: "status", label: "Status", type: "select", defaultValue: "paid", options: ["paid", "pending", "failed"] }, { name: "reference", label: "Payment reference" }] },
  expenses: { title: "Expenses", subtitle: "Record approved company and project costs.", endpoint: "expenses", permission: "expenses.read", createPermission: "expenses.create", columns: [{ key: "category", label: "Category" }, { key: "description", label: "Description" }, { key: "amount_minor", label: "Amount" }, { key: "currency", label: "Currency" }, { key: "incurred_at", label: "Date" }, { key: "project_id", label: "Project ID" }], fields: [{ name: "category", label: "Category", required: true }, { name: "description", label: "Description", required: true }, { name: "amount_minor", label: "Amount in minor units", type: "number", required: true }, { name: "currency", label: "Currency", defaultValue: "EGP" }, { name: "incurred_at", label: "Date incurred", type: "date" }, { name: "project_id", label: "Project ID", type: "number" }] },
  proposals: { title: "Proposals", subtitle: "Create commercial proposals and route pricing for approval.", endpoint: "proposals", permission: "proposals.read", columns: [{ key: "reference", label: "Reference" }, { key: "title", label: "Proposal" }, { key: "client_id", label: "Client ID" }, { key: "status", label: "Status" }, { key: "total_minor", label: "Total" }, { key: "valid_until", label: "Valid until" }] },
  meetings: { title: "Meetings", subtitle: "Schedule client, prospect, and project meetings.", endpoint: "meetings", permission: "meetings.read", createPermission: "meetings.create", columns: [{ key: "subject", label: "Subject" }, { key: "client_id", label: "Client ID" }, { key: "lead_id", label: "Lead ID" }, { key: "starts_at", label: "Start" }, { key: "ends_at", label: "End" }], fields: [{ name: "subject", label: "Subject", required: true }, { name: "client_id", label: "Client ID", type: "number" }, { name: "lead_id", label: "Lead ID", type: "number" }, { name: "project_id", label: "Project ID", type: "number" }, { name: "starts_at", label: "Starts at", type: "datetime-local", required: true }, { name: "ends_at", label: "Ends at", type: "datetime-local" }] },
  communications: { title: "Communications", subtitle: "Keep a searchable log of client and lead interactions.", endpoint: "communications", permission: "communications.read", createPermission: "communications.create", columns: [{ key: "channel", label: "Channel" }, { key: "summary", label: "Summary" }, { key: "client_id", label: "Client ID" }, { key: "lead_id", label: "Lead ID" }, { key: "occurred_at", label: "Occurred" }], fields: [{ name: "channel", label: "Channel", type: "select", defaultValue: "email", options: ["email", "phone", "meeting", "chat", "other"] }, { name: "client_id", label: "Client ID", type: "number" }, { name: "lead_id", label: "Lead ID", type: "number" }, { name: "summary", label: "Interaction summary", required: true }, { name: "occurred_at", label: "Occurred at", type: "datetime-local", required: true }] },
  attendance: { title: "Attendance", subtitle: "Review workday attendance and clock-in records.", endpoint: "attendance", permission: "attendance.read", createPermission: "attendance.create", columns: [{ key: "employee_id", label: "Employee ID" }, { key: "work_date", label: "Work date" }, { key: "clock_in_at", label: "Clock in" }, { key: "clock_out_at", label: "Clock out" }, { key: "status", label: "Status" }], fields: [{ name: "employee_id", label: "Employee ID", type: "number", required: true }, { name: "work_date", label: "Work date", type: "date", required: true }, { name: "clock_in_at", label: "Clock in", type: "datetime-local" }, { name: "clock_out_at", label: "Clock out", type: "datetime-local" }, { name: "status", label: "Status", type: "select", defaultValue: "present", options: ["present", "absent", "leave", "remote"] }] },
  tickets: { title: "Support tickets", subtitle: "Review and respond to client support requests.", endpoint: "tickets", permission: "tickets.read", columns: [{ key: "subject", label: "Subject" }, { key: "client_id", label: "Client ID" }, { key: "priority", label: "Priority" }, { key: "status", label: "Status" }, { key: "assigned_to", label: "Assignee" }, { key: "created_at", label: "Opened" }] },
  notifications: { title: "Notifications", subtitle: "Your private SCAR OS activity feed.", endpoint: "notifications", permission: "notifications.read", columns: [{ key: "title", label: "Notification" }, { key: "body", label: "Details" }, { key: "read_at", label: "Read" }, { key: "created_at", label: "Received" }] },
  files: { title: "Private files", subtitle: "Files are private by default. Client visibility is controlled by administrators.", endpoint: "files", permission: "files.read", columns: [{ key: "original_name", label: "File" }, { key: "content_type", label: "Type" }, { key: "byte_size", label: "Size (bytes)" }, { key: "client_id", label: "Client ID" }, { key: "is_client_shared", label: "Client shared" }, { key: "created_at", label: "Uploaded" }] },
  "case-studies": { title: "Website content", subtitle: "Draft bilingual client stories and publish them after approval.", endpoint: "website/case-studies", permission: "website.read", createPermission: "website.create", columns: [{ key: "title", label: "Story" }, { key: "slug", label: "Slug" }, { key: "language", label: "Language" }, { key: "published", label: "Published" }, { key: "created_at", label: "Created" }], fields: [{ name: "title", label: "Story title", required: true }, { name: "slug", label: "URL slug", required: true }, { name: "summary", label: "Summary", required: true }, { name: "body", label: "Story body", required: true }, { name: "language", label: "Language", type: "select", defaultValue: "en", options: ["en", "ar"] }, { name: "published", label: "Published", type: "select", defaultValue: "false", options: ["false", "true"] }] },
  careers: { title: "Career applications", subtitle: "Review applications submitted through the public careers form.", endpoint: "website/careers", permission: "careers.read", columns: [{ key: "full_name", label: "Applicant" }, { key: "email", label: "Email" }, { key: "role_interest", label: "Team of interest" }, { key: "language", label: "Language" }, { key: "status", label: "Status" }, { key: "created_at", label: "Received" }] },
};

const updatePermissions: Record<string, string> = {
  clients: "clients.update",
  leads: "leads.update",
  projects: "projects.update",
  tasks: "tasks.update",
  departments: "departments.update",
  services: "services.update",
  "case-studies": "website.update",
  invoices: "invoices.update",
};

function cellValue(row: Record<string, unknown>, key: string) {
  const value = row[key];
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && key.endsWith("_minor")) {
    const currency = typeof row.currency === "string" ? row.currency : "EGP";
    return new Intl.NumberFormat("en-EG", { style: "currency", currency, maximumFractionDigits: 2 }).format(value / 100);
  }
  if (typeof value === "number" && key === "byte_size") return `${Math.ceil(value / 1024)} KB`;
  if (typeof value === "string" && (key.endsWith("_at") || key.endsWith("_date"))) return value.slice(0, 10);
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function friendlyError(payload: unknown) {
  if (payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string") return payload.detail;
  return "The request could not be completed.";
}

export function ModuleView({ moduleId }: { moduleId: string }) {
  const [user, setUser] = useState<SignedInUser | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 25;
  const [reload, setReload] = useState(0);
  const [editRow, setEditRow] = useState<Record<string, unknown> | null>(null);
  const [commentTask, setCommentTask] = useState<Record<string, unknown> | null>(null);
  const [taskComments, setTaskComments] = useState<TaskComment[]>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [accountAction, setAccountAction] = useState<Record<string, unknown> | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [departments, setDepartments] = useState<Record<string, unknown>[]>([]);
  const [roles, setRoles] = useState<Record<string, unknown>[]>([]);
  const config = modules[moduleId];

  useEffect(() => {
    fetch("/api/v1/auth/me", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then(setUser);
  }, []);

  useEffect(() => {
    if (moduleId !== "team") return;
    fetch("/api/v1/departments", { cache: "no-store" }).then((response) => response.json()).then(setDepartments).catch(() => setDepartments([]));
    fetch("/api/v1/roles", { cache: "no-store" }).then((response) => response.json()).then(setRoles).catch(() => setRoles([]));
  }, [moduleId]);

  useEffect(() => {
    if (!config) return;
    let active = true;
    const url = new URL(`/api/v1/${config.endpoint}`, window.location.origin);
    if (search) url.searchParams.set("q", search);
    url.searchParams.set("limit", String(pageSize));
    url.searchParams.set("offset", String(page * pageSize));
    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store" });
        const body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(friendlyError(body));
        if (active) {
          setRows(body as Record<string, unknown>[]);
          setError("");
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load records.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [config, reload, search, page]);

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const values: Record<string, unknown> = {};
    for (const field of config.fields ?? []) {
      const raw = String(formData.get(field.name) ?? "").trim();
      if (raw === "") continue;
      if (field.name === "roles") values[field.name] = raw.split(",").map((value) => value.trim()).filter(Boolean);
      else if (field.type === "number") values[field.name] = Number(raw);
      else if (field.type === "datetime-local") values[field.name] = new Date(raw).toISOString();
      else values[field.name] = raw;
    }
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/${config.endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify(values),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));
      form.reset();
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save record.");
    } finally {
      setBusy(false);
    }
  }

  async function updateRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config || !editRow || typeof editRow.id !== "number") return;
    const formData = new FormData(event.currentTarget);
    const values: Record<string, unknown> = {};
    for (const field of config.fields ?? []) {
      const raw = String(formData.get(field.name) ?? "").trim();
      if (raw === "") {
        if (!field.required) values[field.name] = null;
        continue;
      }
      if (field.name === "roles") values[field.name] = raw.split(",").map((value) => value.trim()).filter(Boolean);
      else if (field.type === "number") values[field.name] = Number(raw);
      else if (field.type === "datetime-local") values[field.name] = new Date(raw).toISOString();
      else values[field.name] = raw;
    }
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/${config.endpoint}/${editRow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify(values),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));
      setEditRow(null);
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update record.");
    } finally {
      setBusy(false);
    }
  }

  async function openTaskComments(row: Record<string, unknown>) {
    if (typeof row.id !== "number") return;
    setCommentTask(row);
    setTaskComments([]);
    setError("");
    try {
      const response = await fetch(`/api/v1/tasks/${row.id}/comments`, { cache: "no-store" });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));
      setTaskComments(body as TaskComment[]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load task comments.");
    }
  }

  async function addTaskComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentTask || typeof commentTask.id !== "number" || !commentDraft.trim()) return;
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/tasks/${commentTask.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify({ body: commentDraft }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));
      setTaskComments((current) => [...current, body as TaskComment]);
      setCommentDraft("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not post your comment.");
    } finally {
      setBusy(false);
    }
  }

  async function updateNotification(id: number) {
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/notifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify({ read: true }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not mark notification as read.");
    } finally {
      setBusy(false);
    }
  }

  async function issueInvoice(id: number) {
    if (!window.confirm("Issue this invoice? It will be prepared for client delivery.")) return;
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/invoices/${id}/issue`, {
        method: "POST",
        headers: { "X-CSRF-Token": csrf_token },
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not issue invoice.");
    } finally {
      setBusy(false);
    }
  }

  async function deactivateAccount() {
    if (!accountAction || typeof accountAction.id !== "number") return;
    setBusy(true);
    setAccountError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/users/${accountAction.id}`, {
        method: "DELETE",
        headers: { "X-CSRF-Token": csrf_token },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(friendlyError(body));
      }
      setConfirmDeleteAccount(false);
      setAccountAction(null);
      setReload((value) => value + 1);
    } catch (reason) {
      setAccountError(reason instanceof Error ? reason.message : "Could not deactivate account.");
    } finally {
      setBusy(false);
    }
  }

  async function saveAccountAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountAction || typeof accountAction.id !== "number") return;
    const form = new FormData(event.currentTarget);
    const selectedRoles = String(form.get("account_roles") ?? "EMPLOYEE").split(",").map((value) => value.trim()).filter(Boolean);
    const departmentIdRaw = String(form.get("account_department") ?? "");
    const newPassword = String(form.get("new_password") ?? "");
    setBusy(true);
    setAccountError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const csrfHeaders = { "Content-Type": "application/json", "X-CSRF-Token": csrf_token };

      let response = await fetch(`/api/v1/users/${accountAction.id}/roles`, {
        method: "PUT", headers: csrfHeaders,
        body: JSON.stringify({ roles: selectedRoles }),
      });
      let body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));

      response = await fetch(`/api/v1/users/${accountAction.id}/department`, {
        method: "PATCH", headers: csrfHeaders,
        body: JSON.stringify({ department_id: departmentIdRaw ? Number(departmentIdRaw) : null, make_department_lead: form.get("department_lead") === "on" }),
      });
      body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(friendlyError(body));

      if (newPassword) {
        response = await fetch(`/api/v1/users/${accountAction.id}/password-reset`, {
          method: "POST", headers: csrfHeaders,
          body: JSON.stringify({ new_password: newPassword }),
        });
        body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(friendlyError(body));
      }

      setAccountAction(null);
      setAccountError("");
      setReload((value) => value + 1);
    } catch (reason) {
      setAccountError(reason instanceof Error ? reason.message : "Could not update account access.");
    } finally {
      setBusy(false);
    }
  }

  const canCreate = useMemo(() => Boolean(config?.createPermission && user?.permissions.includes(config.createPermission) && (!config.extraPermission || user?.permissions.includes(config.extraPermission))), [config, user]);
  const updatePermission = updatePermissions[moduleId];
  const canUpdate = Boolean(updatePermission && user?.permissions.includes(updatePermission));
  const hasRowActions = canUpdate || moduleId === "team" || moduleId === "invoices" || moduleId === "notifications" || moduleId === "tasks";
  const displayTitle = config?.title ?? moduleId.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

  if (moduleId === "ai") return <OsShell><AssistantPanel /></OsShell>;
  if (moduleId === "automation") return <OsShell><AutomationPanel user={user} /></OsShell>;
  if (moduleId === "reports") return <OsShell><ReportsPanel user={user} /></OsShell>;
  if (moduleId === "settings") return <OsShell><AdminPanel /></OsShell>;
  if (moduleId === "files") return <OsShell><FilesPanel user={user} /></OsShell>;
  if (moduleId === "proposals") return <OsShell><ProposalsPanel user={user} /></OsShell>;
  if (moduleId === "careers") return <OsShell><CareerSubmissionsPanel /></OsShell>;

  return <OsShell>
    <div className={moduleId === "case-studies" ? "module-page-heading website-content-heading" : "module-page-heading"}><h1 className="page-title">{displayTitle}</h1><p className="page-subtitle">{config?.subtitle ?? "This module is part of the SCAR OS roadmap. Its workflows are being built in sequence."}</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    {!config ? <section className="panel" style={{ marginTop: 28 }}><div className="empty-state">No operational records are exposed for this module yet. Its database foundation is being prepared; no demo data is shown.</div></section> : <>
      {canCreate && config.fields && <form className="module-form" onSubmit={createRecord}><div className="panel-head" style={{ gridColumn: "1/-1", marginBottom: 0 }}><h2>Add record</h2><span>Validated by SCAR OS permissions</span></div>{config.fields.map((field) => <div className="field" key={field.name}><label htmlFor={field.name}>{field.label}</label>{field.type === "select" ? <select id={field.name} name={field.name} required={field.required} defaultValue={field.defaultValue}>{field.options?.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}</select> : <input id={field.name} name={field.name} type={field.type ?? "text"} required={field.required} defaultValue={field.defaultValue} min={field.type === "number" ? "0" : undefined} minLength={field.type === "text" ? 2 : undefined} maxLength={field.type === "text" || field.type === "email" ? 500 : undefined}/>}</div>)}<div className="form-actions"><button className="button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : "Create record"}</button></div></form>}
      <div className="toolbar"><input value={search} onChange={(event) => { setPage(0); setSearch(event.target.value); }} placeholder="Search records…" aria-label="Search records"/><span className="badge">{loading ? "Loading" : `${rows.length} records`}</span><div className="pagination-controls"><button type="button" className="button-quiet" disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))}>← Previous</button><span>Page {page + 1}</span><button type="button" className="button-quiet" disabled={loading || rows.length < pageSize} onClick={() => setPage((value) => value + 1)}>Next →</button></div></div>
      <div className="table-wrap"><table className="data-table"><thead><tr>{config.columns.map((column) => <th key={column.key}>{column.label}</th>)}{hasRowActions && <th>Action</th>}</tr></thead><tbody>{rows.map((row, index) => <tr key={String(row.id ?? index)}>{config.columns.map((column) => <td key={column.key}>{column.key === "status" ? <span className="badge">{cellValue(row, column.key)}</span> : moduleId === "files" && column.key === "original_name" ? <a href={`/api/v1/files/${row.id}/download`}>{cellValue(row, column.key)} ↗</a> : moduleId === "notifications" && column.key === "read_at" ? <span className="badge">{row.read_at ? "Read" : "Unread"}</span> : cellValue(row, column.key)}</td>)}{hasRowActions && <td>{moduleId === "team" && user?.roles.includes("CEO") && row.id !== undefined &&       <button className="button-dark button-small" disabled={busy} onClick={() => { setAccountError(""); setConfirmDeleteAccount(false); setAccountAction(row); }}>Account access</button>}{canUpdate && row.id !== undefined && <button className="button-quiet" disabled={busy} onClick={() => setEditRow(row)}>Edit</button>}{moduleId === "tasks" && row.id !== undefined && <button className="button-quiet" onClick={() => openTaskComments(row)}>Comments</button>}{moduleId === "invoices" && row.status === "draft" && user?.permissions.includes("invoices.issue") && <button className="button-dark button-small" disabled={busy} onClick={() => issueInvoice(Number(row.id))}>Issue invoice</button>}{moduleId === "notifications" && !row.read_at && <button className="button-quiet" disabled={busy} onClick={() => updateNotification(Number(row.id))}>Mark read</button>}{!canUpdate && moduleId !== "tasks" && !(moduleId === "invoices" && row.status === "draft" && user?.permissions.includes("invoices.issue")) && !(moduleId === "notifications" && !row.read_at) && "—"}</td>}</tr>)}</tbody></table>{!loading && rows.length === 0 && <div className="empty-state">No records yet. Add a record above or wait for a public inquiry to arrive.</div>}</div>
      {moduleId === "team" && user?.roles.includes("CEO") && accountAction && <div role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setAccountAction(null); }} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,.58)", display: "grid", placeItems: "center", padding: 20 }}><section className="panel account-access-modal" role="dialog" aria-modal="true" aria-labelledby="account-access-title"><div className="panel-head"><h2 id="account-access-title">Account access · {String(accountAction.full_name ?? "Employee")}</h2><button type="button" className="button-quiet" onClick={() => { setAccountError(""); setAccountAction(null); }}>Close</button></div><form className="module-form" onSubmit={saveAccountAccess}><div className="field"><label htmlFor="account_roles">Roles</label><select id="account_roles" name="account_roles" defaultValue={String((accountAction.roles as string[] | undefined)?.[0] ?? "EMPLOYEE")}>{roles.map((role) => <option key={String(role.key)} value={String(role.key)}>{String(role.label ?? role.key)}</option>)}</select></div><div className="field"><label htmlFor="account_department">Department</label><select id="account_department" name="account_department" defaultValue={String(accountAction.department_id ?? "")}><option value="">No department</option>{departments.map((department) => <option key={String(department.id)} value={String(department.id)}>{String(department.name)}</option>)}</select></div><label className="check-field"><input type="checkbox" name="department_lead" defaultChecked={(accountAction.roles as string[] | undefined)?.includes("DEPARTMENT_LEAD")}/><span>Department lead</span></label><div className="field full"><label htmlFor="new_password">Reset password</label><input id="new_password" name="new_password" type="password" minLength={14} maxLength={256} placeholder="Leave blank to keep current password" /></div>{accountError && <div className="error-banner account-modal-error" role="alert">{accountError}</div>}<div className="form-actions account-delete-actions" style={{ gridColumn: "1/-1" }}>{confirmDeleteAccount ? <div className="delete-confirmation"><strong>Deactivate this account?</strong><span>This revokes access and hides the account from active team views. Its database record and history are retained.</span><div><button type="button" className="button-quiet" onClick={() => { setAccountError(""); setConfirmDeleteAccount(false); }}>Keep account</button><button type="button" className="button-danger" disabled={busy} onClick={deactivateAccount}>{busy ? "Deactivating…" : "Confirm deactivation"}</button></div></div> : <button type="button" className="button-danger-quiet" disabled={busy} onClick={() => { setAccountError(""); setConfirmDeleteAccount(true); }}>Deactivate account</button>}<div><button type="button" className="button-quiet" onClick={() => { setConfirmDeleteAccount(false); setAccountError(""); setAccountAction(null); }}>Cancel</button><button className="button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : "Save account access"}</button></div></div></form></section></div>}
      {editRow && config.fields && <div role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setEditRow(null); }} style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,.58)", display: "grid", placeItems: "center", padding: 20 }}><section className="panel" role="dialog" aria-modal="true" aria-labelledby="edit-record-title" style={{ width: "min(720px, 100%)", maxHeight: "90vh", overflow: "auto", background: "var(--surface, #fff)" }}><div className="panel-head"><h2 id="edit-record-title">Edit {displayTitle.toLowerCase()}</h2><button type="button" className="button-quiet" onClick={() => setEditRow(null)}>Close</button></div><form className="module-form" onSubmit={updateRecord}>{config.fields.map((field) => {
        const rawValue = editRow[field.name];
        const initialValue = typeof rawValue === "string" ? (field.type === "datetime-local" ? rawValue.slice(0, 16) : field.type === "date" ? rawValue.slice(0, 10) : rawValue) : typeof rawValue === "number" ? String(rawValue) : "";
        return <div className="field" key={field.name}><label htmlFor={`edit-${field.name}`}>{field.label}</label>{field.type === "select" ? <select id={`edit-${field.name}`} name={field.name} required={field.required} defaultValue={initialValue || field.defaultValue}>{field.options?.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}</select> : <input id={`edit-${field.name}`} name={field.name} type={field.type ?? "text"} required={field.required} defaultValue={initialValue} min={field.type === "number" ? "0" : undefined} minLength={field.type === "text" ? 2 : undefined}/>}</div>;
      })}<div className="form-actions" style={{ gridColumn: "1/-1" }}><button type="button" className="button-quiet" onClick={() => setEditRow(null)}>Cancel</button><button className="button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div></form></section></div>}
      {moduleId === "tasks" && commentTask && <section className="panel" style={{ marginTop: 24 }}><div className="panel-head"><h2>Task comments · {String(commentTask.title ?? "Task")}</h2><button className="button-quiet" onClick={() => setCommentTask(null)}>Close</button></div>{taskComments.map((comment) => <article className="portal-comment" key={comment.id}><p>{comment.body}</p><small>User {comment.author_user_id} · {new Date(comment.created_at).toLocaleString()}</small></article>)}{taskComments.length === 0 && <p className="page-subtitle">No comments yet.</p>}{user?.permissions.includes("tasks.update") && <form className="portal-form" onSubmit={addTaskComment}><div className="field"><label htmlFor="task-comment-body">Add a comment</label><textarea id="task-comment-body" value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} minLength={1} maxLength={5000} required/></div><button className="button-dark" disabled={busy}>Post comment</button></form>}</section>}
    </>}
  </OsShell>;
}
