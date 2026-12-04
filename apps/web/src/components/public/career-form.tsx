"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Field, Honeypot, type Rule, focusFirstError, useFormStatus, validate } from "./form-parts";
import { ArrowForward } from "./icons";

const RULES: Record<string, Rule> = {
  full_name: { required: true, min: 2 },
  email: { required: true, email: true },
  role_interest: { required: true, min: 2 },
  portfolio_url: { url: true },
  message: { required: true, min: 10 },
  consent: { checked: true },
};

/**
 * Careers application. Same endpoint and fields as before:
 * POST /api/v1/public/careers { full_name, email, phone, role_interest, portfolio_url, message, website,
 * consent (boolean), language }. An empty optional portfolio link is sent as null (the API validates it as a URL).
 */
export function CareerForm({ locale, t, privacyHref }: { locale: Locale; t: Dictionary["forms"]; privacyHref: string }) {
  const { status, setStatus, errors, setErrors, attempted, setAttempted } = useFormStatus();
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const id = (name: string) => `career-${name}`;

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  function revalidate() {
    if (attempted && formRef.current) setErrors(validate(formRef.current, RULES, t.errors));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setAttempted(true);
    const found = validate(form, RULES, t.errors);
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      focusFirstError(form, found);
      return;
    }
    const values = Object.fromEntries(new FormData(form).entries());
    setStatus("sending");
    try {
      const response = await fetch("/api/v1/public/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          portfolio_url: typeof values.portfolio_url === "string" && values.portfolio_url.trim() ? values.portfolio_url.trim() : null,
          language: locale,
          consent: values.consent === "on",
        }),
      });
      if (!response.ok) throw new Error("Application rejected");
      form.reset();
      setAttempted(false);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="ps-form-success" ref={successRef} tabIndex={-1} role="status">
        <p className="ps-h3">{t.career.successTitle}</p>
        <p className="ps-muted">{t.career.successBody}</p>
        <button className="ps-link" type="button" onClick={() => setStatus("idle")}>
          {t.career.another}
        </button>
      </div>
    );
  }

  const busy = status === "sending";
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <form ref={formRef} className="ps-form" onSubmit={submit} noValidate aria-busy={busy} onChange={revalidate}>
      <fieldset className="ps-form-grid" disabled={busy}>
        <Field id={id("name")} name="full_name" label={t.career.name} error={errors.full_name}>
          {(p) => <input {...p} autoComplete="name" required minLength={2} maxLength={160} />}
        </Field>
        <Field id={id("email")} name="email" label={t.career.email} error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" inputMode="email" dir="ltr" required maxLength={320} />}
        </Field>
        <Field id={id("phone")} name="phone" label={t.career.phone} optionalLabel={t.optional}>
          {(p) => <input {...p} type="tel" autoComplete="tel" inputMode="tel" dir="ltr" maxLength={80} />}
        </Field>
        <Field id={id("role")} name="role_interest" label={t.career.role} error={errors.role_interest}>
          {(p) => <input {...p} required minLength={2} maxLength={160} />}
        </Field>
        <Field id={id("portfolio")} name="portfolio_url" label={t.career.portfolio} optionalLabel={t.optional} error={errors.portfolio_url} className="ps-field--full">
          {(p) => <input {...p} type="url" inputMode="url" autoComplete="url" dir="ltr" placeholder="https://" maxLength={1000} />}
        </Field>
        <Field id={id("message")} name="message" label={t.career.message} error={errors.message} className="ps-field--full">
          {(p) => <textarea {...p} rows={5} required minLength={10} maxLength={5000} />}
        </Field>
        <div className={`ps-check ps-field--full${errors.consent ? " has-error" : ""}`}>
          <input
            id={id("consent")}
            type="checkbox"
            name="consent"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? `${id("consent")}-error` : undefined}
          />
          <label htmlFor={id("consent")}>{t.career.consent}</label>
          {errors.consent ? (
            <p className="ps-field-error" id={`${id("consent")}-error`}>
              {errors.consent}
            </p>
          ) : null}
        </div>
        <Honeypot id={id("website")} label={t.honeypot} />
      </fieldset>

      <div className="ps-form-foot">
        <div className="ps-form-messages" aria-live="polite">
          {errorCount > 0 ? <p className="ps-form-alert">{t.errors.summary}</p> : null}
          {status === "error" ? (
            <p className="ps-form-alert" role="alert">
              {t.errors.server}
            </p>
          ) : null}
          <p className="ps-form-note">
            {t.career.note}{" "}
            <Link className="ps-inline-link" href={privacyHref}>
              {t.lead.privacy}
            </Link>
          </p>
        </div>
        <button className="ps-btn ps-btn--signal ps-form-submit" type="submit" disabled={busy}>
          {busy ? (
            <>
              <span className="ps-spinner" aria-hidden="true" />
              {t.sending}
            </>
          ) : (
            <>
              {t.career.submit}
              <ArrowForward />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
