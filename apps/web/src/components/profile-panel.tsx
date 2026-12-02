"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { OsShell } from "@/components/os-shell";

type Profile = {
  id: number;
  email: string;
  full_name: string;
  roles: string[];
  department_name: string | null;
  department_key: string | null;
  profile_photo_url: string | null;
  job_title: string | null;
  start_date: string | null;
};

const roleLabels: Record<string, string> = {
  CEO: "Founder & CEO",
  ADMIN: "System Administrator",
  FINANCE_MANAGER: "Finance Manager",
  DEPARTMENT_LEAD: "Department Lead",
  EMPLOYEE: "Team Member",
  CLIENT: "Client Portal User",
};

async function csrfRequest(url: string, method: string, body: object) {
  const csrf = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
  if (!csrf.ok) throw new Error("Could not start a secure profile update.");
  const { csrf_token } = await csrf.json();
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
    body: JSON.stringify(body),
  });
}

export function ProfilePanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(0);

  useEffect(() => {
    fetch("/api/v1/auth/profile", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.detail ?? "Could not load profile.");
        return payload as Profile;
      })
      .then(setProfile)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load profile."));
  }, []);

  async function updatePhoto(file: File) {
    setError("");
    setSaved("");
    setBusy(true);
    try {
      const csrf = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("Could not start a secure photo update.");
      const { csrf_token } = await csrf.json();
      const form = new FormData();
      form.append("photo", file);
      const response = await fetch("/api/v1/auth/profile/photo", {
        method: "POST",
        headers: { "X-CSRF-Token": csrf_token },
        body: form,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Could not update profile photo.");
      setProfile(payload as Profile);
      setPhotoVersion((value) => value + 1);
      setSaved("Profile photo updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update profile photo.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto() {
    setError("");
    setSaved("");
    setBusy(true);
    try {
      const csrf = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("Could not start a secure photo update.");
      const { csrf_token } = await csrf.json();
      const response = await fetch("/api/v1/auth/profile/photo", { method: "DELETE", headers: { "X-CSRF-Token": csrf_token } });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Could not remove profile photo.");
      setProfile(payload as Profile);
      setPhotoVersion((value) => value + 1);
      setSaved("Profile photo removed.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove profile photo.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const currentPassword = String(form.get("current_password") ?? "");
      const newPassword = String(form.get("new_password") ?? "");
      const confirmation = String(form.get("confirm_password") ?? "");
      if (newPassword !== confirmation) throw new Error("New passwords do not match.");
      const response = await csrfRequest("/api/v1/auth/password/change", "POST", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Could not change password.");
      event.currentTarget.reset();
      setSaved("Password changed. Other sessions were signed out.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not change password.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved("");
    setBusy(true);
    const values = new FormData(event.currentTarget);
    try {
      const response = await csrfRequest("/api/v1/auth/profile", "PATCH", {
        full_name: values.get("full_name"),
        job_title: values.get("job_title") || null,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Could not save profile.");
      setProfile(payload as Profile);
      setSaved("Profile updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <OsShell>
      <div>
        <h1 className="page-title">My profile</h1>
        <p className="page-subtitle">Personal and workplace details visible within SCAR OS.</p>
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {saved && <div className="form-success profile-success" role="status">{saved}</div>}
      {profile ? (
        (() => {
          return (
        <div className="profile-layout">
          <aside className="profile-summary profile-summary-pro">
            <div className="profile-cover" />
            {profile.profile_photo_url ? (
              <Image className="profile-avatar profile-avatar-pro profile-avatar-photo" src={`${profile.profile_photo_url}?v=${photoVersion}`} alt={profile.full_name} width={64} height={64} unoptimized />
            ) : (
              <span className="profile-avatar profile-avatar-pro" aria-hidden="true">
                {profile.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
              </span>
            )}
            <strong>{profile.full_name}</strong>
            <span>{profile.job_title ?? "SCAR team member"}</span>
            <div className="profile-photo-actions"><label className="button-dark button-small" htmlFor="profile-photo">{profile.profile_photo_url ? "Change photo" : "Add photo"}</label><input id="profile-photo" className="profile-photo-input" type="file" accept="image/png,image/jpeg" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void updatePhoto(file); }} />{profile.profile_photo_url && <button type="button" className="button-quiet button-small" disabled={busy} onClick={removePhoto}>Remove</button>}</div>
            <div className="profile-badges">
              {profile.roles.map((role) => <span className="role-badge" key={role}>{roleLabels[role] ?? role.replaceAll("_", " ")}</span>)}
            </div>
          </aside>
          <section className="panel profile-panel">
            <form onSubmit={save}>
              <div className="profile-fields">
                <div className="field">
                  <label htmlFor="full_name">Display name</label>
                  <input id="full_name" name="full_name" defaultValue={profile.full_name} minLength={2} maxLength={160} required />
                </div>
                <div className="field">
                  <label htmlFor="job_title">Job title</label>
                  <input id="job_title" name="job_title" defaultValue={profile.job_title ?? ""} minLength={2} maxLength={160} />
                </div>
                <div className="field">
                  <label htmlFor="profile-email">Email</label>
                  <input id="profile-email" value={profile.email} readOnly />
                </div>
                <div className="field">
                  <label htmlFor="profile-department">Department</label>
                  <input id="profile-department" value={profile.department_name ?? "Not assigned"} readOnly />
                </div>
                <div className="field">
                  <label htmlFor="profile-start">Start date</label>
                  <input id="profile-start" value={profile.start_date ?? "Not recorded"} readOnly />
                </div>
                <div className="field">
                  <label>Roles</label>
                  <div className="profile-roles">{profile.roles.map((role) => <span className="badge" key={role}>{role.replaceAll("_", " ")}</span>)}</div>
                </div>
              </div>
              <div className="profile-actions"><span>Only your name and job title are editable.</span><button className="button-dark" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div>
            </form>
          </section>
          <section className="panel password-panel"><div className="panel-head"><h2>Security</h2><span>Password</span></div><form className="profile-fields" onSubmit={changePassword}><div className="field"><label htmlFor="current_password">Current password</label><input id="current_password" name="current_password" type="password" autoComplete="current-password" required /></div><div className="field"><label htmlFor="new_password">New password</label><input id="new_password" name="new_password" type="password" autoComplete="new-password" minLength={14} maxLength={256} required /></div><div className="field"><label htmlFor="confirm_password">Confirm new password</label><input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" minLength={14} maxLength={256} required /></div><div className="profile-actions"><span>Other signed-in devices will be signed out.</span><button className="button-dark" type="submit" disabled={busy}>{busy ? "Updating…" : "Change password"}</button></div></form></section>
        </div>
          );
        })()
      ) : !error ? <div className="empty-state">Loading profile…</div> : null}
    </OsShell>
  );
}
