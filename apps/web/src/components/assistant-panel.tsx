"use client";

import { FormEvent, useState } from "react";

function detail(payload: unknown) {
  return payload && typeof payload === "object" && "detail" in payload && typeof payload.detail === "string"
    ? payload.detail
    : "The assistant could not complete that request.";
}

export function AssistantPanel() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setAnswer("");
    try {
      const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Your sign-in session has expired.");
      const { csrf_token } = await csrfResponse.json();
      const response = await fetch("/api/v1/assistant/query", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
        body: JSON.stringify({ question }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(detail(payload));
      setAnswer(payload.answer);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The assistant could not complete that request.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div><h1 className="page-title">SCAR assistant</h1><p className="page-subtitle">Ask about operations using only the summary data your role can access.</p></div>
    <section className="panel assistant-panel">
      <form onSubmit={ask}>
        <div className="field"><label htmlFor="assistant-question">What would you like to understand?</label><textarea id="assistant-question" value={question} onChange={(event) => setQuestion(event.target.value)} minLength={3} maxLength={4000} required placeholder="For example: How many active projects are in delivery?" /></div>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <button className="button-dark" disabled={busy}>{busy ? "Thinking…" : "Ask SCAR assistant"}</button>
      </form>
      {answer && <article className="assistant-answer"><h2>Answer</h2><p>{answer}</p></article>}
      <p className="form-note">The assistant cannot make changes to records. It does not receive client names, credentials, or full project notes.</p>
    </section>
  </>;
}
