"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "scar-os-preferences";

type Preferences = {
  density: "comfortable" | "compact";
  motion: "full" | "reduced";
  contrast: "standard" | "high";
  language: "en" | "ar";
};

const defaults: Preferences = {
  density: "comfortable",
  motion: "full",
  contrast: "standard",
  language: "en",
};

function applyPreferences(preferences: Preferences) {
  document.documentElement.dataset.density = preferences.density;
  document.documentElement.dataset.motion = preferences.motion;
  document.documentElement.dataset.contrast = preferences.contrast;
  document.documentElement.lang = preferences.language;
  document.documentElement.dir = preferences.language === "ar" ? "rtl" : "ltr";
}

export function loadPreferences(): Preferences {
  if (typeof window === "undefined") return defaults;
  try {
    return { ...defaults, ...JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return defaults;
  }
}

export function PreferencesButton() {
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(loadPreferences);

  useEffect(() => {
    applyPreferences(preferences);
  }, [preferences]);

  function update(next: Preferences) {
    setPreferences(next);
    applyPreferences(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  return (
    <div className="preferences-button-wrap">
      <button type="button" className="preferences-button" aria-label="Display preferences" aria-expanded={open} onClick={() => setOpen((value) => !value)}>⚙</button>
      {open && <div className="preferences-popover" role="dialog" aria-label="Display preferences">
        <div className="preferences-popover-head"><strong>Display</strong><button type="button" className="button-quiet" aria-label="Close preferences" onClick={() => setOpen(false)}>×</button></div>
        <label className="field"><span>Density</span><select value={preferences.density} onChange={(event) => update({ ...preferences, density: event.target.value as Preferences["density"] })}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
        <label className="field"><span>Motion</span><select value={preferences.motion} onChange={(event) => update({ ...preferences, motion: event.target.value as Preferences["motion"] })}><option value="full">Full</option><option value="reduced">Reduced</option></select></label>
        <label className="field"><span>Contrast</span><select value={preferences.contrast} onChange={(event) => update({ ...preferences, contrast: event.target.value as Preferences["contrast"] })}><option value="standard">Standard</option><option value="high">High</option></select></label>
      </div>}
    </div>
  );
}

export function PreferencesPanel() {
  const [preferences, setPreferences] = useState<Preferences>(loadPreferences);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    applyPreferences(preferences);
  }, [preferences]);

  function update(next: Preferences) {
    setPreferences(next);
    applyPreferences(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(true);
  }

  function reset() {
    update(defaults);
  }

  return (
    <section className="panel preferences-panel">
      <div className="panel-head">
        <h2>Display preferences</h2>
        <span>{saved ? "Saved" : "Stored on this device"}</span>
      </div>
      <div className="preferences-grid">
        <label className="field">
          <span>Interface density</span>
          <select value={preferences.density} onChange={(event) => update({ ...preferences, density: event.target.value as Preferences["density"] })}>
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </label>
        <label className="field">
          <span>Motion</span>
          <select value={preferences.motion} onChange={(event) => update({ ...preferences, motion: event.target.value as Preferences["motion"] })}>
            <option value="full">Full motion</option>
            <option value="reduced">Reduce motion</option>
          </select>
        </label>
        <label className="field">
          <span>Contrast</span>
          <select value={preferences.contrast} onChange={(event) => update({ ...preferences, contrast: event.target.value as Preferences["contrast"] })}>
            <option value="standard">Standard</option>
            <option value="high">High contrast</option>
          </select>
        </label>
        <label className="field">
          <span>Display language</span>
          <select value={preferences.language} onChange={(event) => update({ ...preferences, language: event.target.value as Preferences["language"] })}>
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
        </label>
      </div>
      <div className="preferences-actions">
        <button type="button" className="button-quiet" onClick={reset}>Reset to defaults</button>
      </div>
    </section>
  );
}
