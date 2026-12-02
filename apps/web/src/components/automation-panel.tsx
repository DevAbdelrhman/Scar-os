"use client";

import { FormEvent, useEffect, useState } from "react";
import { SignedInUser } from "@/components/os-shell";

type Workflow = { id: number; name: string; trigger_type: string; is_active: boolean; requires_approval: boolean };
type Execution = { id: number; workflow_id: number; status: string; attempt_count: number; created_at: string; input_summary: Record<string, unknown>; error_summary: string | null };

async function csrfHeaders() {
  const response = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
  if (!response.ok) throw new Error("Your sign-in session has expired.");
  const { csrf_token } = await response.json();
  return { "Content-Type": "application/json", "X-CSRF-Token": csrf_token };
}

export function AutomationPanel({ user }: { user: SignedInUser | null }) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const canCreate = Boolean(user?.permissions.includes("automations.create"));
  const canExecute = Boolean(user?.permissions.includes("automations.execute"));
  const canApprove = Boolean(user?.permissions.includes("automations.approve"));

  async function fetchAutomationData(): Promise<[Workflow[], Execution[]]> {
    const [workflowResponse, executionResponse] = await Promise.all([
      fetch("/api/v1/automations", { cache: "no-store" }),
      fetch("/api/v1/workflow-executions", { cache: "no-store" }),
    ]);
    if (!workflowResponse.ok || !executionResponse.ok) throw new Error("You do not have access to automation records.");
    const [workflowData, executionData] = await Promise.all([workflowResponse.json(), executionResponse.json()]);
    return [workflowData, executionData];
  }

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const [workflowData, executionData] = await fetchAutomationData();
        if (active) {
          setWorkflows(workflowData);
          setExecutions(executionData);
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load automations.");
      }
    }
    void refresh();
    return () => { active = false; };
  }, [reload]);

  async function createWorkflow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/automations", {
        method: "POST",
        headers: await csrfHeaders(),
        body: JSON.stringify({
          name: data.get("name"),
          trigger_type: data.get("trigger_type"),
          external_id: data.get("external_id"),
          requires_approval: data.get("requires_approval") === "on",
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Could not create workflow.");
      form.reset();
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create workflow.");
    } finally {
      setBusy(false);
    }
  }

  async function mutate(url: string, body?: object) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, { method: url.includes("/execute") || url.includes("/decision") ? "POST" : "PATCH", headers: await csrfHeaders(), ...(body ? { body: JSON.stringify(body) } : {}) });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "The request could not be completed.");
      setReload((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div><h1 className="page-title">Automation center</h1><p className="page-subtitle">Connect approved workflows and review each execution.</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    {canCreate && <form className="module-form" onSubmit={createWorkflow}><div className="panel-head" style={{ gridColumn: "1/-1", marginBottom: 0 }}><h2>Register an n8n workflow</h2><span>New workflows start paused</span></div><div className="field"><label htmlFor="workflow-name">Workflow name</label><input id="workflow-name" name="name" required minLength={2} maxLength={200}/></div><div className="field"><label htmlFor="workflow-trigger">Trigger type</label><input id="workflow-trigger" name="trigger_type" required maxLength={100} placeholder="manual, lead-created"/></div><div className="field"><label htmlFor="workflow-webhook">n8n webhook ID</label><input id="workflow-webhook" name="external_id" required pattern="[A-Za-z0-9_-]{2,200}"/></div><label className="check-field"><input name="requires_approval" type="checkbox" defaultChecked/> Require CEO approval before running</label><div className="form-actions"><button className="button-dark" disabled={busy}>{busy ? "Saving…" : "Register workflow"}</button></div></form>}
    <section className="panel"><div className="panel-head"><h2>Workflows</h2><span>{workflows.length} registered</span></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Name</th><th>Trigger</th><th>Approval</th><th>Status</th><th>Actions</th></tr></thead><tbody>{workflows.map((workflow) => <tr key={workflow.id}><td>{workflow.name}</td><td>{workflow.trigger_type}</td><td>{workflow.requires_approval ? "Required" : "Not required"}</td><td><span className="badge">{workflow.is_active ? "Active" : "Paused"}</span></td><td className="row-actions">{user?.permissions.includes("automations.update") && <button className="button-quiet" disabled={busy} onClick={() => mutate(`/api/v1/automations/${workflow.id}/active?is_active=${!workflow.is_active}`)}>{workflow.is_active ? "Pause" : "Activate"}</button>}{canExecute && workflow.is_active && <button className="button-dark button-small" disabled={busy} onClick={() => mutate(`/api/v1/automations/${workflow.id}/execute`, { input_summary: { source: "SCAR OS" } })}>Run</button>}</td></tr>)}</tbody></table>{workflows.length === 0 && <div className="empty-state">No workflows registered yet.</div>}</div></section>
    <section className="panel"><div className="panel-head"><h2>Recent executions</h2><span>{executions.length} shown</span></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Run</th><th>Workflow</th><th>Status</th><th>Started</th><th>Decision</th></tr></thead><tbody>{executions.map((execution) => <tr key={execution.id}><td>#{execution.id}</td><td>{workflows.find((item) => item.id === execution.workflow_id)?.name ?? `Workflow ${execution.workflow_id}`}</td><td><span className="badge">{execution.status.replaceAll("_", " ")}</span>{execution.error_summary && <small className="error-text">{execution.error_summary}</small>}</td><td>{new Date(execution.created_at).toLocaleString()}</td>        <td>{canApprove && execution.status === "awaiting_approval" ? <div className="row-actions"><button className="button-dark button-small" disabled={busy} onClick={() => mutate(`/api/v1/workflow-executions/${execution.id}/decision`, { decision: "approved" })}>Approve</button><button className="button-quiet" disabled={busy} onClick={() => mutate(`/api/v1/workflow-executions/${execution.id}/decision`, { decision: "rejected" })}>Reject</button></div> : execution.status === "failed" && canExecute && execution.attempt_count < 3 ? <div className="row-actions"><button className="button-quiet button-small" disabled={busy} onClick={() => mutate(`/api/v1/workflow-executions/${execution.id}/retry`)}>Retry</button><small>{3 - execution.attempt_count} retries left</small></div> : execution.status === "failed" ? <span className="error-text">Retry limit reached</span> : "—"}</td></tr>)}</tbody></table>{executions.length === 0 && <div className="empty-state">No executions have been requested.</div>}</div></section>
  </>;
}
