"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ScarLogo } from "@/components/scar-logo";

async function getCsrfToken(): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
  } catch {
    throw new Error("Sign-in service is unreachable. Please try again shortly.");
  }
  if (!response.ok) {
    if (response.status >= 500) {
      throw new Error("Sign-in service is temporarily unavailable. Please try again shortly.");
    }
    throw new Error("Could not start a secure sign-in session. Please reload and try again.");
  }
  const body = (await response.json()) as { csrf_token?: string };
  if (!body.csrf_token) throw new Error("Secure sign-in could not be initialized. Please try again.");
  return body.csrf_token;
}

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const csrf = await getCsrfToken();
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.detail ?? "Sign-in failed. Check your details and try again.");
      }
      router.replace("/os");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-wrap">
      <section className="login-card">
        <Link className="brand" href="/"><ScarLogo inverse /></Link>
        <h1>Welcome back.</h1>
        <p>Sign in with your SCAR GROUP account to access internal operations.</p>
        <form onSubmit={submit}>
          <div className="field"><label htmlFor="email">Work email</label><input id="email" name="email" type="email" autoComplete="username" required maxLength={320}/></div>
          <div className="field"><label htmlFor="password">Password</label><div className="password-input-wrap"><input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={256}/><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={(event) => { const input = event.currentTarget.parentElement?.querySelector<HTMLInputElement>("input"); const nextVisible = !showPassword; if (input) input.type = nextVisible ? "text" : "password"; setShowPassword(nextVisible); }}>{showPassword ? "Hide" : "Show"}</button></div></div>
          {error && <p className="error-banner" role="alert">{error}</p>}
          <button className="button-primary login-submit" type="submit" disabled={busy}><span aria-live="polite">{busy ? "Signing in…" : "Sign in"}</span>{busy && <span className="login-spinner" aria-hidden="true" />}</button>
        </form>
        <p className="login-footer">Account access is managed by a SCAR GROUP administrator.</p>
      </section>
    </main>
  );
}
