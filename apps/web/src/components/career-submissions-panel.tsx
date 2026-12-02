"use client";

import { useEffect, useState } from "react";

type Submission = {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  role_interest: string;
  portfolio_url: string | null;
  message: string;
  language: string;
  status: "new" | "reviewing" | "closed";
  created_at: string;
};

function apiError(payload: unknown) {
  return payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string"
    ? payload.detail
    : "The request could not be completed.";
}

export function CareerSubmissionsPanel() {
  const [rows, setRows] = useState<Submission[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/v1/website/careers", { cache: "no-store" });
        const body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(apiError(body));
        if (active) setRows(body as Submission[]);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load applications.");
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function changeStatus(id: number, status: Submission["status"]) {
    setBusyId(id);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/website/careers/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify({ status }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(apiError(body));
      setRows((current) => current.map((row) => row.id === id ? { ...row, status } : row));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update application status.");
    } finally {
      setBusyId(null);
    }
  }

  return <>
    <div><h1 className="page-title">Career applications</h1><p className="page-subtitle">Applicant details are restricted to users with career review access.</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    <section className="panel" style={{ marginTop: 24 }}><div className="panel-head"><h2>Applications</h2><span>{rows.length} records</span></div>
      {rows.length === 0 ? <div className="empty-state">No applications yet.</div> : <div className="career-submissions">{rows.map((row) => <article className="portal-card" key={row.id}>
        <div className="portal-card-top"><div><span className="portal-label">{row.language.toUpperCase()} · {new Date(row.created_at).toLocaleDateString()}</span><h2>{row.full_name}</h2></div><select aria-label={`Status for ${row.full_name}`} value={row.status} disabled={busyId === row.id} onChange={(event) => changeStatus(row.id, event.target.value as Submission["status"])}><option value="new">New</option><option value="reviewing">Reviewing</option><option value="closed">Closed</option></select></div>
        <p><a href={`mailto:${encodeURIComponent(row.email)}`}>{row.email}</a>{row.phone ? ` · ${row.phone}` : ""}</p>
        <p><strong>Interested in:</strong> {row.role_interest}</p>
        {row.portfolio_url && <p><a href={row.portfolio_url} target="_blank" rel="noreferrer">Portfolio or profile ↗</a></p>}
        <p className="career-submission-message">{row.message}</p>
      </article>)}</div>}
    </section>
  </>;
}
