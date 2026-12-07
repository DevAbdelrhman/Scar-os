"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { Field, Honeypot, type Rule, focusFirstError, useFormStatus, validate } from "./form-parts";
import { ArrowForward } from "./icons";

const RULES: Record<string, Rule> = {
  name: { required: true, min: 2 },
  email: { required: true, email: true },
  message: { required: true, min: 10 },
};

/**
 * The one project form (Home + /contact). Same endpoint and payload as before:
 * POST /api/v1/public/leads { name, company, email, phone, service, message, website, language }.
 * `language` follows the page. `?service=<division slug>` preselects the division (client-side only).
 */
export function LeadForm({
  locale,
  t,
  divisions,
  idPrefix,
  privacyHref,
}: {
  locale: Locale;
  t: Dictionary["forms"];
  divisions: { slug: string; name: string }[];
  idPrefix: string;
  privacyHref: string;
}) {
  const { status, setStatus, errors, setErrors, attempted, setAttempted } = useFormStatus();
  const [service, setService] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const id = (name: string) => `${idPrefix}-${name}`;

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("service");
    const match = divisions.find((d) => d.slug === wanted || d.name === wanted);
    // Reading the URL is only possible after mount (the page is static).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (match) setService(match.name);
  }, [divisions]);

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
      const response = await fetch("/api/v1/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, language: locale }),
      });
      if (!response.ok) throw new Error("Request rejected");
      form.reset();
      setService("");
      setAttempted(false);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="ps-form-success" ref={successRef} tabIndex={-1} role="status">
        <p className="ps-h3">{t.lead.successTitle}</p>
        <p className="ps-muted">{t.lead.successBody}</p>
        <button className="ps-link" type="button" onClick={() => setStatus("idle")}>
          {t.lead.another}
        </button>
      </div>
    );
  }

  const busy = status === "sending";
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <form ref={formRef} className="ps-form" onSubmit={submit} noValidate aria-busy={busy} onChange={revalidate}>
      <fieldset className="ps-form-grid" disabled={busy}>
        <Field id={id("name")} name="name" label={t.lead.name} error={errors.name}>
          {(p) => <input {...p} autoComplete="name" required minLength={2} maxLength={160} />}
        </Field>
        <Field id={id("email")} name="email" label={t.lead.email} error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" inputMode="email" dir="ltr" required maxLength={320} />}
        </Field>
        <Field id={id("company")} name="company" label={t.lead.company} optionalLabel={t.optional}>
          {(p) => <input {...p} autoComplete="organization" maxLength={200} />}
        </Field>
        <Field id={id("phone")} name="phone" label={t.lead.phone} optionalLabel={t.optional}>
          {(p) => <input {...p} type="tel" autoComplete="tel" inputMode="tel" dir="ltr" maxLength={80} />}
        </Field>
        <Field id={id("service")} name="service" label={t.lead.service} optionalLabel={t.optional} className="ps-field--full">
          {(p) => (
            <select {...p} value={service} onChange={(e) => setService(e.target.value)}>
              <option value="">{t.lead.servicePlaceholder}</option>
              {divisions.map((d) => (
                <option key={d.slug} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id={id("message")} name="message" label={t.lead.message} hint={t.lead.messageHint} error={errors.message} className="ps-field--full">
          {(p) => <textarea {...p} rows={5} required minLength={10} maxLength={5000} />}
        </Field>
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
            {t.lead.note}{" "}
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
              {t.lead.submit}
              <ArrowForward />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
