"use client";

import { useEffect, useState } from "react";
import { SignedInUser } from "@/components/os-shell";

type Report = Record<string, number>;
type WorkloadMember = {
  user_id: number;
  full_name: string;
  job_title: string | null;
  department: string | null;
  open_tasks: number;
  blocked_tasks: number;
  overdue_tasks: number;
  completed_last_30_days: number;
};
type ProgressReport = {
  projects: Array<{
    id: number;
    name: string;
    status: string;
    due_date: string | null;
    total_tasks: number;
    completed_tasks: number;
    completion_percent: number;
    milestones_completed: number;
    milestones_total: number;
  }>;
  departments: Array<{
    id: number;
    name: string;
    active_projects: number;
    open_tasks: number;
  }>;
};
type WorkloadReport = {
  scope: "company" | "department" | "personal";
  period_days: number;
  totals: {
    open_tasks: number;
    blocked_tasks: number;
    overdue_tasks: number;
    completed_last_30_days: number;
    unassigned_open_tasks: number;
  };
  members: WorkloadMember[];
};

const labels: Record<string, string> = {
  active_projects: "Active projects",
  open_tasks: "Open tasks",
  open_leads: "Open leads",
  my_active_projects: "My projects",
  my_open_tasks: "My tasks",
};

export function ReportsPanel({ user }: { user: SignedInUser | null }) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [workload, setWorkload] = useState<WorkloadReport | null>(null);
  const [workloadError, setWorkloadError] = useState("");
  const [progress, setProgress] = useState<ProgressReport | null>(null);
  const [progressError, setProgressError] = useState("");
  const canViewWorkload = Boolean(
    user?.roles.some((role) => ["CEO", "ADMIN", "DEPARTMENT_LEAD", "EMPLOYEE"].includes(role)),
  );

  useEffect(() => {
    fetch("/api/v1/reports/operations", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error("Your account cannot view reports.");
        return payload as Report;
      })
      .then(setReport)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load reports."));
  }, []);

  useEffect(() => {
    fetch("/api/v1/reports/progress", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error("Your account cannot view delivery progress.");
        return payload as ProgressReport;
      })
      .then(setProgress)
      .catch((reason) => setProgressError(reason instanceof Error ? reason.message : "Could not load delivery progress."));
  }, []);

  useEffect(() => {
    if (!canViewWorkload) return;
    let active = true;
    fetch("/api/v1/reports/workload", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error("Your account cannot view team workload.");
        return payload as WorkloadReport;
      })
      .then((payload) => { if (active) setWorkload(payload); })
      .catch((reason) => {
        if (active) setWorkloadError(reason instanceof Error ? reason.message : "Could not load workload.");
      });
    return () => { active = false; };
  }, [canViewWorkload]);

  const workloadScopeLabel = workload?.scope === "company"
    ? "Company-wide"
    : workload?.scope === "department"
      ? "Your department"
      : "Personal workload";
  const workloadMetrics = workload ? [
    ["Open tasks", workload.totals.open_tasks],
    ["Blocked", workload.totals.blocked_tasks],
    ["Overdue", workload.totals.overdue_tasks],
    [`Completed (${workload.period_days}d)`, workload.totals.completed_last_30_days],
    ...(workload.scope === "personal" ? [] : [["Unassigned", workload.totals.unassigned_open_tasks] as [string, number]]),
  ] as [string, number][] : [];

  return <>
    <div><h1 className="page-title">Reports</h1><p className="page-subtitle">Operational summaries based on your role.</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    <div className="metric-grid">{Object.entries(report ?? {}).map(([key, value]) => <article className="metric-card" key={key}><span>{labels[key] ?? key.replaceAll("_", " ")}</span><strong>{value}</strong><small>Current records</small></article>)}</div>
    <section className="panel progress-panel">
      <div className="panel-head"><h2>Delivery progress</h2><span>Projects and departments</span></div>
      {progressError && <div className="error-banner" role="alert">{progressError}</div>}
      {!progress && !progressError && <div className="empty-state">Loading delivery progress…</div>}
      {progress && <>
        <div className="progress-grid">
          {progress.projects.map((project) => <article className="progress-item" key={project.id}><div><strong>{project.name}</strong><span>{project.status.replaceAll("_", " ")}</span></div><div className="progress-track" aria-label={`${project.completion_percent}% task completion`}><span style={{ width: `${project.completion_percent}%` }} /></div><small>{project.completed_tasks}/{project.total_tasks} tasks · {project.milestones_completed}/{project.milestones_total} milestones · {project.completion_percent}%</small></article>)}
          {progress.projects.length === 0 && <div className="empty-state">No projects are visible in this account scope.</div>}
        </div>
        {progress.departments.length > 0 && <div className="department-progress-grid">{progress.departments.map((department) => <article className="department-progress-item" key={department.id}><span>{department.name}</span><strong>{department.active_projects}</strong><small>active projects · {department.open_tasks} open tasks</small></article>)}</div>}
      </>}
    </section>
    {canViewWorkload && <section className="panel workload-panel">
      <div className="panel-head"><div><h2>Team workload</h2><p className="page-subtitle">Assigned tasks, overdue work, and completions recorded in the last 30 days.</p></div><span>{workloadScopeLabel}</span></div>
      {workloadError && <div className="error-banner" role="alert">{workloadError}</div>}
      {!workload && !workloadError && <div className="empty-state">Loading workload…</div>}
      {workload && <>
        <div className="metric-grid workload-summary-grid">{workloadMetrics.map(([label, value]) => <article className="metric-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
        <div className="table-wrap workload-table-wrap"><table className="data-table workload-table">
          <thead><tr><th>Team member</th><th>Department</th><th>Open</th><th>Blocked</th><th>Overdue</th><th>Completed ({workload.period_days}d)</th></tr></thead>
          <tbody>{workload.members.length ? workload.members.map((member) => <tr key={member.user_id}><td>{member.full_name}<small className="table-secondary">{member.job_title ?? ""}</small></td><td>{member.department ?? "—"}</td><td>{member.open_tasks}</td><td>{member.blocked_tasks}</td><td>{member.overdue_tasks}</td><td>{member.completed_last_30_days}</td></tr>) : <tr><td className="empty-state" colSpan={6}>No active team profiles are available in this scope.</td></tr>}</tbody>
        </table></div>
      </>}
    </section>}
    {user?.permissions.includes("reports.export") && <section className="panel"><div className="panel-head"><h2>Finance export</h2><span>Restricted to finance roles</span></div><p className="page-subtitle">Download invoice totals, recorded payments, and outstanding balances as a CSV file.</p><a className="button-dark" href="/api/v1/reports/finance.csv">Download finance report ↗</a></section>}
  </>;
}
