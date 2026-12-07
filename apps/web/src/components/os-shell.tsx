"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { ReactNode, useEffect, useState } from "react";
import { ScarLogo } from "@/components/scar-logo";
import { PreferencesButton } from "@/components/preferences-panel";

export type SignedInUser = { id: number; email: string; full_name: string; profile_photo_url: string | null; roles: string[]; permissions: string[] };

const navGroups = [
  { label: "WORKSPACE", items: [["overview", "Overview", "◫", "reports.read"], ["leads", "CRM & leads", "↗", "leads.read"], ["clients", "Clients", "◉", "clients.read"], ["projects", "Projects", "▤", "projects.read"], ["tasks", "Tasks", "✓", "tasks.read"], ["tickets", "Support tickets", "◌", "tickets.read"]] },
  { label: "COMPANY", items: [["team", "Team", "♙", "users.read"], ["departments", "Departments", "⌘", "departments.read"], ["employees", "Employees", "♧", "employees.read"], ["services", "Services", "◇", "services.read"], ["invoices", "Invoices", "¤", "invoices.read"], ["proposals", "Proposals", "▧", "proposals.read"], ["payments", "Payments", "$", "payments.read"], ["expenses", "Expenses", "−", "expenses.read"], ["meetings", "Meetings", "◷", "meetings.read"], ["communications", "Communications", "↗", "communications.read"], ["attendance", "Attendance", "◷", "attendance.read"]] },
  { label: "PLATFORM", items: [["automation", "Automation", "⟲", "automations.read"], ["ai", "AI assistant", "✳", "ai.use"], ["reports", "Reports", "▥", "reports.read"], ["notifications", "Notifications", "◉", "notifications.read"], ["files", "Files", "▤", "files.read"], ["case-studies", "Website content", "◈", "website.read"], ["careers", "Career applications", "♙", "careers.read"], ["settings", "Security & admin", "⚙", "security.read"]] },
] as const;

export function OsShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SignedInUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Not signed in");
        return response.json() as Promise<SignedInUser>;
      })
      .then((result) => {
        if (!active) return;
        setUser(result);
        if (result.roles.includes("CLIENT") && pathname.startsWith("/os")) router.replace("/portal");
      })
      .catch(() => { if (active) router.replace("/os/login"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pathname, router]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  async function signOut() {
    const csrfResponse = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
    if (csrfResponse.ok) {
      const { csrf_token } = await csrfResponse.json();
      await fetch("/api/v1/auth/logout", { method: "POST", headers: { "X-CSRF-Token": csrf_token } });
    }
    router.replace("/os/login");
  }

  if (loading || !user) {
    return (
      <main className="os-loading-screen" aria-busy="true">
        <section className="os-loading-card" role="status" aria-live="polite">
          <ScarLogo variant="stacked" tagline />
          <div className="os-loading-indicator" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p>Preparing your workspace</p>
          <small>Securely checking your SCAR OS session</small>
        </section>
      </main>
    );
  }

  const initials = user.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const roleLabel = user.roles.map((role) => role.replaceAll("_", " ")).join(", ");
  const photoUrl = user.profile_photo_url ? `${user.profile_photo_url}?t=${encodeURIComponent(user.full_name)}` : null;
  const title = pathname === "/os" ? "Overview" : pathname.split("/").at(-1)?.replaceAll("-", " ");

  return (
    <main className="os-body">
      <div className="os-layout">
        <aside id="os-sidebar" className={`os-sidebar${menuOpen ? " open" : ""}`} aria-label="SCAR OS navigation">
          <div className="sidebar-head">
            <Link className="brand" href="/os"><ScarLogo inverse /></Link>
            <button className="sidebar-close" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}>×</button>
          </div>
          <div className="sidebar-scroll">
            {navGroups.map((group) => {
              const visibleItems = group.items.filter(([, , , permission]) => user.permissions.includes(permission));
              return visibleItems.length ? <div className="sidebar-group" key={group.label}><div className="sidebar-label">{group.label}</div><nav className="sidebar-nav">{visibleItems.map(([slug, label, icon]) => <Link key={slug} className={pathname === "/os" && slug === "overview" || pathname === `/os/${slug}` ? "active" : ""} href={slug === "overview" ? "/os" : `/os/${slug}`} onClick={() => setMenuOpen(false)}><span className="nav-icon">{icon}</span>{label}</Link>)}</nav></div> : null;
            })}
          </div>
          <div className="sidebar-bottom"><Link className="sidebar-user" href="/os/profile">{photoUrl ? <Image className="avatar avatar-photo" src={photoUrl} alt="" width={36} height={36} unoptimized /> : <span className="avatar">{initials}</span>}<span>{user.full_name}<small>{roleLabel || user.email}</small></span></Link><button className="sidebar-logout" onClick={signOut}>Sign out ↗</button></div>
        </aside>
        {menuOpen && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
        <section className="os-main">
          <header className="os-topbar"><div style={{ display: "flex", alignItems: "center" }}><button className="mobile-menu-button" aria-label="Open menu" aria-expanded={menuOpen} aria-controls="os-sidebar" onClick={() => setMenuOpen(!menuOpen)}>☰</button><div><div className="breadcrumb">SCAR GROUP / OPERATIONS</div><strong style={{ textTransform: "capitalize" }}>{title}</strong></div></div><div className="topbar-actions"><PreferencesButton /><Link href="/os/profile" aria-label="Open my profile">{photoUrl ? <Image className="avatar avatar-photo" src={photoUrl} alt="" width={36} height={36} unoptimized /> : <span className="avatar">{initials}</span>}</Link></div></header>
          {children}
        </section>
      </div>
    </main>
  );
}
