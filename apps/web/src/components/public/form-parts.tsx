"use client";

import { useState } from "react";

export type FieldErrors = Record<string, string | undefined>;

type FieldProps = {
  id: string;
  name: string;
  label: string;
  error?: string;
  hint?: string;
  optionalLabel?: string;
  className?: string;
  children: (props: {
    id: string;
    name: string;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
  }) => React.ReactNode;
};

/** Label + control + hint + inline error, wired with aria-describedby / aria-invalid. */
export function Field({ id, name, label, error, hint, optionalLabel, className = "", children }: FieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`ps-field${error ? " has-error" : ""} ${className}`}>
      <label htmlFor={id}>
        {label}
        {optionalLabel ? <span className="ps-field-optional"> ({optionalLabel})</span> : null}
      </label>
      {children({ id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint ? (
        <p className="ps-field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="ps-field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Hidden anti-spam field (`website`), kept from the original forms. */
export function Honeypot({ id, label }: { id: string; label: string }) {
  return (
    <div className="ps-honeypot" aria-hidden="true">
      <label htmlFor={id}>{label}</label>
      <input id={id} name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Rule = { required?: boolean; min?: number; email?: boolean; url?: boolean; checked?: boolean };

export type ErrorStrings = {
  required: string;
  email: string;
  short2: string;
  short10: string;
  url: string;
  consent: string;
};

export function validate(form: HTMLFormElement, rules: Record<string, Rule>, t: ErrorStrings): FieldErrors {
  const errors: FieldErrors = {};
  for (const [name, rule] of Object.entries(rules)) {
    const el = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el) continue;
    if (rule.checked) {
      if (!(el as HTMLInputElement).checked) errors[name] = t.consent;
      continue;
    }
    const value = el.value.trim();
    if (!value) {
      if (rule.required) errors[name] = t.required;
      continue;
    }
    if (rule.email && !EMAIL.test(value)) errors[name] = t.email;
    else if (rule.url && !/^https?:\/\/\S+\.\S+/.test(value)) errors[name] = t.url;
    else if (rule.min && value.length < rule.min) errors[name] = rule.min >= 10 ? t.short10 : t.short2;
  }
  return errors;
}

/** Form status shared by both forms. */
export function useFormStatus() {
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "success">("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attempted, setAttempted] = useState(false);
  return { status, setStatus, errors, setErrors, attempted, setAttempted };
}

export function focusFirstError(form: HTMLFormElement, errors: FieldErrors) {
  const first = Object.keys(errors).find((k) => errors[k]);
  if (!first) return;
  const el = form.elements.namedItem(first) as HTMLElement | null;
  el?.focus();
}
