"use client";

import { FormEvent, useEffect, useState } from "react";
import { SignedInUser } from "@/components/os-shell";

type FileRecord = { id: number; original_name: string; content_type: string; byte_size: number; client_id: number | null; is_client_shared: boolean; created_at: string };

export function FilesPanel({ user }: { user: SignedInUser | null }) {
  const [rows, setRows] = useState<FileRecord[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const canShare = Boolean(user?.roles.some((role) => ["CEO", "ADMIN"].includes(role)));

  async function fetchFiles(): Promise<FileRecord[]> {
    const response = await fetch("/api/v1/files", { cache: "no-store" });
    if (!response.ok) throw new Error("You do not have access to private files.");
    return response.json();
  }

  useEffect(() => {
    let active = true;
    fetchFiles()
      .then((data) => { if (active) setRows(data); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load files."); });
    return () => { active = false; };
  }, []);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch("/api/v1/files", {
        method: "POST",
        headers: { "X-CSRF-Token": csrf_token },
        body: new FormData(form),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.detail ?? "Upload failed.");
      form.reset();
      setRows(await fetchFiles());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function setShared(file: FileRecord) {
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch(`/api/v1/files/${file.id}/sharing`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify({ client_shared: !file.is_client_shared }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.detail ?? "Could not update file visibility.");
      setRows(await fetchFiles());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update file visibility.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div><h1 className="page-title">Private files</h1><p className="page-subtitle">Securely upload company files and manage client visibility.</p></div>
    {error && <div className="error-banner" role="alert">{error}</div>}
    {user?.permissions.includes("files.create") && <form className="module-form file-upload-form" onSubmit={upload}><div className="panel-head" style={{ gridColumn: "1/-1", marginBottom: 0 }}><h2>Upload a private file</h2><span>PDF, PNG, JPEG, TXT, or CSV · 100 MB limit</span></div><div className="field"><label htmlFor="file-upload">Choose file</label><input id="file-upload" type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv" required/></div><div className="field"><label htmlFor="file-client-id">Client ID (optional)</label><input id="file-client-id" name="client_id" type="number" min="1"/></div><div className="form-actions"><button className="button-dark" disabled={busy}>{busy ? "Uploading…" : "Upload file"}</button></div></form>}
    <section className="table-wrap"><table className="data-table"><thead><tr><th>File</th><th>Type</th><th>Size</th><th>Client ID</th><th>Client visibility</th><th>Uploaded</th><th>Download</th></tr></thead><tbody>{rows.map((file) => <tr key={file.id}><td>{file.original_name}</td><td>{file.content_type}</td><td>{Math.ceil(file.byte_size / 1024)} KB</td><td>{file.client_id ?? "—"}</td><td><span className="badge">{file.is_client_shared ? "Shared" : "Private"}</span>{canShare && file.client_id && <button className="button-quiet" disabled={busy} onClick={() => setShared(file)}>{file.is_client_shared ? "Revoke" : "Share"}</button>}</td><td>{new Date(file.created_at).toLocaleDateString()}</td><td><a href={`/api/v1/files/${file.id}/download`}>Download ↗</a></td></tr>)}</tbody></table>{rows.length === 0 && <div className="empty-state">Files will appear here after an authorized upload.</div>}</section>
  </>;
}
