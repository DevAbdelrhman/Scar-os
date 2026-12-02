"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { OsShell } from "@/components/os-shell";

type Summary = {
  active_clients: number; active_projects: number; pending_tasks: number; open_leads: number;
  active_team_members: number; paid_revenue_minor: number; expenses_minor: number; outstanding_invoices_minor: number;
};

const links = [
  ["leads", "CRM & leads", "Capture and follow up with prospects"],
  ["clients", "Client directory", "Profiles and engagement history"],
  ["projects", "Project delivery", "Milestones, owners, and deadlines"],
  ["tasks", "Task board", "Work assigned across the team"],
  ["team", "Team directory", "Accounts, roles, and staff profiles"],
  ["services", "Service catalog", "Offerings and pricing models"],
  ["invoices", "Finance", "Invoices, revenue, and receivables"],
  ["automation", "Automation center", "Workflow connections and runs"],
] as const;

function money(minor: number) {
  return new Intl.NumberFormat("en-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(minor / 100);
}

export function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [user, setUser] = useState<{ full_name: string; roles: string[] } | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/me", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then(setUser)
      .catch(() => setUser(null));

    fetch("/api/v1/dashboard/summary", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("You do not have access to dashboard reporting.");
        return response.json() as Promise<Summary>;
      })
      .then(setSummary)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load dashboard."));
  }, []);

  const cards = [
    ["Active clients", summary?.active_clients, "Current client records"],
    ["Active projects", summary?.active_projects, "Projects in delivery"],
    ["Pending tasks", summary?.pending_tasks, "To do, in progress, or blocked"],
    ["Open leads", summary?.open_leads, "Open sales pipeline records"],
    ["Team members", summary?.active_team_members, "Active user accounts"],
    ["Paid revenue", summary ? money(summary.paid_revenue_minor) : "—", "Recorded paid payments"],
    ["Expenses", summary ? money(summary.expenses_minor) : "—", "Recorded company expenses"],
    ["Receivables", summary ? money(summary.outstanding_invoices_minor) : "—", "Sent and outstanding invoices"],
  ] as const;

  const isFounder = user?.roles.includes("CEO") ?? false;

  return <OsShell>
    {isFounder ? <>
      <div className="founder-head"><div><span>FOUNDER CONTROL</span><h1 className="page-title">Good to see you, {user?.full_name.split(" ")[0] ?? "Founder"}.</h1><p className="page-subtitle">Company-wide direction, people, and operating signals.</p></div><Link className="button-dark" href="/os/team">Manage team ↗</Link></div>
      <div className="founder-grid"><article className="founder-hero"><span>SCAR GROUP</span><strong>{summary?.active_projects ?? "—"}</strong><p>active projects across connected divisions</p></article><article className="founder-signal"><span>Team</span><strong>{summary?.active_team_members ?? "—"}</strong><p>active accounts</p></article><article className="founder-signal"><span>Revenue</span><strong>{summary ? money(summary.paid_revenue_minor) : "—"}</strong><p>paid revenue</p></article><article className="founder-signal"><span>Receivables</span><strong>{summary ? money(summary.outstanding_invoices_minor) : "—"}</strong><p>outstanding invoices</p></article></div>
    </> : <div className="employee-welcome"><div><span className="employee-welcome-label">SCAR OS · WORKSPACE</span><h1 className="page-title">Good to see you{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}.</h1><p className="page-subtitle">Your team’s current work, priorities, and activity.</p></div><Link className="button-dark" href="/os/profile">My profile <span aria-hidden="true">↗</span></Link></div>}
    {error && <div className="error-banner" role="alert">{error}</div>}
    <div className="metric-grid">{cards.map(([label, value, help]) => <article className="metric-card" key={label}><span>{label}</span><strong>{value ?? "—"}</strong><small>{summary ? help : "Loading real records"}</small></article>)}</div>
    <section className="panel"><div className="panel-head"><h2>Operations workspace</h2><span>Live modules</span></div><div className="quick-grid">{links.map(([href, label, description]) => <Link className="quick-link" href={`/os/${href}`} key={href}><span>{label}<small>{description}</small></span><span aria-hidden="true">↗</span></Link>)}</div></section>
  </OsShell>;
}
