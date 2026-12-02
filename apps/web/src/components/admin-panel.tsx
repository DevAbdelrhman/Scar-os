"use client";

import { useEffect, useState } from "react";
import { PreferencesPanel } from "@/components/preferences-panel";

type SecuritySummary = {
  environment: string;
  session_ttl_hours: number;
  secure_cookie: boolean;
  ai_configured: boolean;
  automation_configured: boolean;
  max_upload_bytes: number;
};
type AuditRow = { id: number; action: string; resource_type: string; resource_id: string | null; actor_user_id: number | null; created_at: string };

export function AdminPanel() {
  const [summary, setSummary] = useState<SecuritySummary | null>(null);
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      fetch("/api/v1/admin/security-summary", { cache: "no-store" }),
      fetch("/api/v1/admin/audit-logs?limit=25", { cache: "no-store" }),
    ]).then(async ([summaryResponse, auditResponse]) => {
      if (!summaryResponse.ok || !auditResponse.ok) throw new Error("Administrator access is required.");
      const [summaryData, auditData] = await Promise.all([summaryResponse.json(), auditResponse.json()]);
      setSummary(summaryData);
      setRows(auditData);
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load security records."));
  }, []);

  const settings = summary ? [
    ["Environment", summary.environment],
    ["Session lifetime", `${summary.session_ttl_hours} hours`],
    ["Secure session cookie", summary.secure_cookie ? "Enabled" : "Development only"],
    ["AI connection", summary.ai_configured ? "Configured" : "Not configured"],
    ["Automation connection", summary.automation_configured ? "Configured" : "Not configured"],
    ["Maximum file upload", `${Math.round(summary.max_upload_bytes / 1024 / 1024)} MB`],
  ] : [];

  return <>
    <div><h1 className="page-title">Security & administration</h1><p className="page-subtitle">Deployment settings and a recent audit trail. Secrets are never displayed here.</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    <PreferencesPanel />
    <section className="panel"><div className="panel-head"><h2>Platform settings</h2><span>Read only</span></div><div className="settings-grid">{settings.map(([label, value]) => <div className="setting-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section>
    <section className="panel"><div className="panel-head"><h2>Recent audit events</h2><span>{rows.length} shown</span></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Time</th><th>Action</th><th>Record</th><th>Actor</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{new Date(row.created_at).toLocaleString()}</td><td>{row.action}</td><td>{row.resource_type} {row.resource_id ?? ""}</td><td>{row.actor_user_id ?? "System"}</td></tr>)}</tbody></table></div></section>
  </>;
}
