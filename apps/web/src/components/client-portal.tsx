"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ScarLogo } from "@/components/scar-logo";
import { PreferencesButton } from "@/components/preferences-panel";

type ClientLink = { id: number; name: string; company_name: string | null };
type Profile = { full_name: string; email: string; clients: ClientLink[] };
type Project = { id: number; name: string; status: string; start_date: string | null; due_date: string | null };
type Invoice = { id: number; number: string; status: string; currency: string; total_minor: number; due_at: string | null };
type FileItem = { id: number; original_name: string; byte_size: number; created_at: string };
type Ticket = { id: number; subject: string; description: string; status: string; priority: string; created_at: string };
type Approval = { id: number; project_id: number; decision: string; message: string | null; decision_message: string | null; created_at: string };
type Comment = { id: number; body: string; created_at: string; author_user_id: number };
type PortalData = { profile: Profile; projects: Project[]; invoices: Invoice[]; files: FileItem[]; tickets: Ticket[]; approvals: Approval[] };

const tabs = ["Projects", "Invoices", "Files", "Support", "Approvals"] as const;
type Tab = (typeof tabs)[number];

function errorDetail(payload: unknown) {
  return payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string"
    ? payload.detail
    : "The request could not be completed.";
}

async function secureRequest(url: string, method: string, body?: object) {
  const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
  if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
  const { csrf_token } = await csrfResponse.json();
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorDetail(payload));
  return payload;
}

export function ClientPortal() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [tab, setTab] = useState<Tab>("Projects");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [clientId, setClientId] = useState("");
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentBody, setCommentBody] = useState("");

  async function fetchPortalData(): Promise<PortalData | null> {
    const meResponse = await fetch("/api/v1/portal/me", { cache: "no-store" });
    if (meResponse.status === 401) return null;
    if (!meResponse.ok) throw new Error("Client portal access is not available for this account.");
    const profileData = await meResponse.json() as Profile;
    const endpoints = ["projects", "invoices", "files", "tickets", "delivery-approvals"];
    const responses = await Promise.all(endpoints.map((path) => fetch(`/api/v1/portal/${path}`, { cache: "no-store" })));
    if (responses.some((response) => !response.ok)) throw new Error("Could not load all client portal records.");
    const data = await Promise.all(responses.map((response) => response.json()));
    return { profile: profileData, projects: data[0], invoices: data[1], files: data[2], tickets: data[3], approvals: data[4] } as PortalData;
  }

  function applyPortalData(data: PortalData) {
    setProfile(data.profile);
    setClientId((current) => current || (data.profile.clients.length === 1 ? String(data.profile.clients[0].id) : ""));
    setProjects(data.projects);
    setInvoices(data.invoices);
    setFiles(data.files);
    setTickets(data.tickets);
    setApprovals(data.approvals);
  }

  async function loadPortal() {
    const data = await fetchPortalData();
    if (!data) {
      router.replace("/os/login");
      return;
    }
    applyPortalData(data);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await fetchPortalData();
        if (!active) return;
        if (!data) {
          router.replace("/os/login");
          return;
        }
        applyPortalData(data);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load the portal.");
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      await secureRequest("/api/v1/portal/tickets", "POST", {
        subject: data.get("subject"),
        description: data.get("description"),
        priority: "normal",
        ...(clientId ? { client_id: Number(clientId) } : {}),
      });
      form.reset();
      await loadPortal();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not submit your ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function decideApproval(approvalId: number, decision: "approved" | "changes_requested") {
    setBusy(true);
    setError("");
    try {
      await secureRequest(`/api/v1/portal/delivery-approvals/${approvalId}/decision`, "POST", { decision });
      await loadPortal();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your decision.");
    } finally {
      setBusy(false);
    }
  }

  async function openComments(projectId: number) {
    setSelectedProject(projectId);
    setError("");
    try {
      const response = await fetch(`/api/v1/portal/projects/${projectId}/comments`, { cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(errorDetail(payload));
      setComments(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load project updates.");
    }
  }

  async function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProject) return;
    setBusy(true);
    try {
      await secureRequest(`/api/v1/portal/projects/${selectedProject}/comments`, "POST", { body: commentBody });
      setCommentBody("");
      await openComments(selectedProject);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not post your update.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFeedback(event: FormEvent<HTMLFormElement>, projectId: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      await secureRequest(`/api/v1/portal/projects/${projectId}/feedback`, "POST", {
        rating: Number(data.get("rating")),
        body: data.get("body"),
      });
      form.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send feedback.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await secureRequest("/api/v1/auth/logout", "POST").catch(() => undefined);
    router.replace("/");
  }

  return <main className="portal-page">
    <header className="portal-header"><Link href="/" aria-label="SCAR Group home"><ScarLogo /></Link><div><span className="portal-label">CLIENT WORKSPACE</span><strong>{profile?.full_name ?? "Client portal"}</strong></div><div className="portal-header-actions"><PreferencesButton /><button className="button-quiet" onClick={signOut}>Sign out ↗</button></div></header>
    <section className="portal-welcome"><p className="eyebrow">SCAR GROUP</p><h1>Your projects, together.</h1><p>See delivery updates, review invoices, share feedback, and talk with the SCAR team.</p></section>
    {error && <div className="error-banner" role="alert">{error}</div>}
    <nav className="portal-tabs" aria-label="Client portal sections">{tabs.map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</nav>

    {tab === "Projects" && <section className="portal-grid">{projects.map((project) => <article className="portal-card" key={project.id}><div className="portal-card-top"><span className="badge">{project.status.replaceAll("_", " ")}</span><span className="portal-date">Due {project.due_date ?? "To be agreed"}</span></div><h2>{project.name}</h2><p>Project timeline and updates shared by your SCAR team.</p><button className="button-quiet" onClick={() => openComments(project.id)}>View updates ↗</button><form className="portal-feedback" onSubmit={(event) => submitFeedback(event, project.id)}><label>Share project feedback<select name="rating" defaultValue="5"><option value="5">5 · Excellent</option><option value="4">4 · Good</option><option value="3">3 · Fair</option><option value="2">2 · Needs work</option><option value="1">1 · Poor</option></select></label><input name="body" maxLength={3000} placeholder="Optional note"/><button className="button-quiet" disabled={busy}>Send feedback</button></form></article>)}{projects.length === 0 && <div className="empty-state">Your project updates will appear here.</div>}</section>}

    {tab === "Invoices" && <section className="portal-grid">{invoices.map((invoice) => <article className="portal-card" key={invoice.id}><div className="portal-card-top"><span className="badge">{invoice.status.replaceAll("_", " ")}</span><span className="portal-date">{invoice.due_at ? `Due ${invoice.due_at}` : ""}</span></div><h2>{invoice.number}</h2><p className="portal-amount">{new Intl.NumberFormat(undefined, { style: "currency", currency: invoice.currency }).format(invoice.total_minor / 100)}</p></article>)}{invoices.length === 0 && <div className="empty-state">No issued invoices yet.</div>}</section>}

    {tab === "Files" && <section className="portal-card"><div className="panel-head"><h2>Files shared with you</h2><span>{files.length} files</span></div>{files.map((file) => <a className="portal-file" href={`/api/v1/portal/files/${file.id}/download`} key={file.id}><span>▤ {file.original_name}<small>{Math.ceil(file.byte_size / 1024)} KB · {new Date(file.created_at).toLocaleDateString()}</small></span><span>Download ↗</span></a>)}{files.length === 0 && <div className="empty-state">Files shared by your SCAR team will appear here.</div>}</section>}

    {tab === "Support" && <div className="portal-support-grid"><section className="portal-card"><h2>Start a conversation</h2>{profile && profile.clients.length > 1 && <div className="field"><label htmlFor="client-account">Client account</label><select id="client-account" value={clientId} onChange={(event) => setClientId(event.target.value)}><option value="">Choose an account</option>{profile.clients.map((item) => <option value={item.id} key={item.id}>{item.company_name || item.name}</option>)}</select></div>}<form className="portal-form" onSubmit={createTicket}><div className="field"><label htmlFor="ticket-subject">Subject</label><input id="ticket-subject" name="subject" minLength={3} maxLength={200} required/></div><div className="field"><label htmlFor="ticket-description">How can we help?</label><textarea id="ticket-description" name="description" minLength={5} maxLength={10000} required/></div><button className="button-dark" disabled={busy}>Send message</button></form></section><section className="portal-card"><h2>Your requests</h2>{tickets.map((ticket) => <article className="portal-ticket" key={ticket.id}><div className="portal-card-top"><strong>{ticket.subject}</strong><span className="badge">{ticket.status.replaceAll("_", " ")}</span></div><p>{ticket.description}</p></article>)}{tickets.length === 0 && <div className="empty-state">No support requests yet.</div>}</section></div>}

    {tab === "Approvals" && <section className="portal-grid">{approvals.map((approval) => <article className="portal-card" key={approval.id}><div className="portal-card-top"><span className="badge">{approval.decision.replaceAll("_", " ")}</span><span className="portal-date">{new Date(approval.created_at).toLocaleDateString()}</span></div><h2>{projects.find((project) => project.id === approval.project_id)?.name ?? `Delivery #${approval.id}`}</h2>{approval.message && <p>{approval.message}</p>}{approval.decision_message && <p className="portal-note">Your response: {approval.decision_message}</p>}{approval.decision === "pending" && <div className="row-actions"><button className="button-dark" disabled={busy} onClick={() => decideApproval(approval.id, "approved")}>Approve delivery</button><button className="button-quiet" disabled={busy} onClick={() => decideApproval(approval.id, "changes_requested")}>Request changes</button></div>}</article>)}{approvals.length === 0 && <div className="empty-state">Delivery reviews will appear here when a project is ready.</div>}</section>}

    {selectedProject && tab === "Projects" && <section className="portal-card portal-comments"><div className="panel-head"><h2>Project updates</h2><button className="button-quiet" onClick={() => setSelectedProject(null)}>Close</button></div>{comments.map((comment) => <article className="portal-comment" key={comment.id}><p>{comment.body}</p><small>{new Date(comment.created_at).toLocaleString()}</small></article>)}{comments.length === 0 && <p className="page-subtitle">No updates have been posted yet. Send a note to your team below.</p>}<form onSubmit={addComment} className="portal-form"><div className="field"><label htmlFor="project-comment">Your message</label><textarea id="project-comment" value={commentBody} onChange={(event) => setCommentBody(event.target.value)} minLength={1} maxLength={5000} required/></div><button className="button-dark" disabled={busy}>Post update</button></form></section>}
    <footer className="portal-footer"><ScarLogo inverse /><span>Technology. Creativity. Intelligence.</span><button className="sidebar-logout" onClick={signOut}>Sign out</button></footer>
  </main>;
}
