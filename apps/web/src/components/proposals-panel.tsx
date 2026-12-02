"use client";

import { FormEvent, useEffect, useState } from "react";
import { SignedInUser } from "@/components/os-shell";

type ProposalItem = { id: number; description: string; quantity: string; unit_price_minor: number; line_total_minor: number };
type Proposal = { id: number; reference: string; client_id: number; title: string; summary: string | null; status: string; currency: string; total_minor: number; valid_until: string | null; items: ProposalItem[] };
type ClientOption = { id: number; name: string; company_name: string | null };

function detail(payload: unknown) {
  return payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string"
    ? payload.detail
    : "The request could not be completed.";
}

async function csrfToken() {
  const response = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
  if (!response.ok) throw new Error("Your sign-in session has expired.");
  return (await response.json() as { csrf_token: string }).csrf_token;
}

export function ProposalsPanel({ user }: { user: SignedInUser | null }) {
  const [rows, setRows] = useState<Proposal[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const canCreate = Boolean(user?.permissions.includes("proposals.create"));
  const canApprove = Boolean(user?.permissions.includes("proposals.approve"));

  async function refresh() {
    const response = await fetch("/api/v1/proposals", { cache: "no-store" });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(detail(body));
    setRows(body as Proposal[]);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/v1/proposals", { cache: "no-store" });
        const body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(detail(body));
        if (active) {
          setRows(body as Proposal[]);
          const clientsResponse = await fetch("/api/v1/clients?limit=100", { cache: "no-store" });
          if (clientsResponse.ok) setClients(await clientsResponse.json() as ClientOption[]);
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load proposals.");
      }
    }
    void load();
    return () => { active = false; };
  }, [user]);

  async function createProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setError("");
    try {
      const token = await csrfToken();
      const response = await fetch("/api/v1/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
        body: JSON.stringify({
          reference: values.reference,
          client_id: Number(values.client_id),
          title: values.title,
          summary: values.summary || null,
          currency: values.currency,
          valid_until: values.valid_until || null,
          items: [{ description: values.item_description, quantity: Number(values.quantity), unit_price_minor: Number(values.unit_price_minor) }],
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(detail(body));
      form.reset();
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create proposal.");
    } finally {
      setBusy(false);
    }
  }

  async function approve(proposalId: number) {
    setBusy(true);
    setError("");
    try {
      const token = await csrfToken();
      const response = await fetch(`/api/v1/proposals/${proposalId}/approve`, { method: "POST", headers: { "X-CSRF-Token": token } });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(detail(body));
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not approve proposal.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div><h1 className="page-title">Proposals</h1><p className="page-subtitle">Prepare pricing for review. Only the CEO or administrator can approve a draft.</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    {canCreate && <form className="module-form" onSubmit={createProposal}>
      <div className="panel-head" style={{ gridColumn: "1/-1", marginBottom: 0 }}><h2>Prepare proposal</h2><span>Pricing stays in draft until approved</span></div>
      <div className="field"><label htmlFor="proposal-reference">Reference</label><input id="proposal-reference" name="reference" required minLength={2} maxLength={80}/></div>
      <div className="field"><label htmlFor="proposal-client">Client</label><select id="proposal-client" name="client_id" required defaultValue=""><option value="" disabled>Select a client</option>{clients.map((client) => <option value={client.id} key={client.id}>{client.company_name || client.name}</option>)}</select></div>
      <div className="field"><label htmlFor="proposal-title">Title</label><input id="proposal-title" name="title" required minLength={2} maxLength={200}/></div>
      <div className="field"><label htmlFor="proposal-currency">Currency</label><input id="proposal-currency" name="currency" defaultValue="EGP" required minLength={3} maxLength={3}/></div>
      <div className="field"><label htmlFor="proposal-item">First line item</label><input id="proposal-item" name="item_description" required minLength={2} maxLength={500}/></div>
      <div className="field"><label htmlFor="proposal-quantity">Quantity</label><input id="proposal-quantity" name="quantity" type="number" min="0.01" step="0.01" defaultValue="1" required/></div>
      <div className="field"><label htmlFor="proposal-unit-price">Unit price (minor units)</label><input id="proposal-unit-price" name="unit_price_minor" type="number" min="0" required/></div>
      <div className="field"><label htmlFor="proposal-valid-until">Valid until</label><input id="proposal-valid-until" name="valid_until" type="date"/></div>
      <div className="field" style={{ gridColumn: "1/-1" }}><label htmlFor="proposal-summary">Summary</label><textarea id="proposal-summary" name="summary" maxLength={5000}/></div>
      <div className="form-actions"><button className="button-dark" type="submit" disabled={busy}>{busy ? "Saving…" : "Save draft"}</button></div>
    </form>}
    <section className="panel" style={{ marginTop: 24 }}><div className="panel-head"><h2>Proposal register</h2><span>{rows.length} records</span></div>
      {rows.length === 0 ? <div className="empty-state">No proposals yet.</div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Reference</th><th>Proposal</th><th>Client ID</th><th>Status</th><th>Value</th><th>Valid until</th>{canApprove && <th>Action</th>}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.reference}</td><td>{row.title}<small style={{ display: "block", opacity: .7 }}>{row.items.length} line item{row.items.length === 1 ? "" : "s"}</small></td><td>{row.client_id}</td><td><span className="badge">{row.status.replaceAll("_", " ")}</span></td><td>{new Intl.NumberFormat("en-EG", { style: "currency", currency: row.currency }).format(row.total_minor / 100)}</td><td>{row.valid_until ?? "—"}</td>{canApprove && <td>{row.status === "draft" ? <button className="button-dark button-small" disabled={busy} onClick={() => approve(row.id)}>Approve pricing</button> : "—"}</td>}</tr>)}</tbody></table></div>}
    </section>
  </>;
}
