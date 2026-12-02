"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { ScarLogo } from "@/components/scar-logo";
import { PreferencesButton } from "@/components/preferences-panel";

type CaseStudy = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
  language: "en" | "ar";
};

const navigation = [
  ["Home", "/"],
  ["About", "/about"],
  ["Divisions", "/divisions"],
  ["Projects", "/projects"],
  ["Insights", "/insights"],
  ["Contact", "/contact"],
];

const divisions = [
  ["SCAR Digital", "Web, mobile, commerce, APIs, and custom software."],
  ["SCAR AI", "AI assistants, agents, and business automation."],
  ["SCAR Cyber", "Authorized security assessment and defense."],
  ["SCAR Creative", "Brand identity, design, and digital experiences."],
  ["SCAR Marketing", "SEO, content, campaigns, and lead generation."],
  ["SCAR Media", "Video, motion, and product storytelling."],
  ["SCAR Cloud", "Cloud infrastructure, DevOps, and IT support."],
  ["SCAR Labs", "Research, experiments, and internal tools."],
];

export function PublicHeader({
  language,
  onToggleLanguage,
  labels,
  cta,
}: {
  language?: "en" | "ar";
  onToggleLanguage?: () => void;
  labels?: string[];
  cta?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header" id="site-top">
      <Link className="brand" href="/" aria-label="SCAR GROUP home"><ScarLogo /></Link>
      <button
        className="mobile-menu-button public-menu-button"
        type="button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
      </button>
      <nav className={`nav-links${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
        {navigation.map(([label, href], index) => <Link key={href} href={href} onClick={() => setMenuOpen(false)}>{labels?.[index] ?? label}</Link>)}
      </nav>
      <div className="header-actions">
        <PreferencesButton />
        {onToggleLanguage && <button className="lang-toggle" onClick={onToggleLanguage} aria-label="Change language">{language === "ar" ? "EN" : "عربي"}</button>}
        <Link className="button-primary" href="/contact">{cta ?? "Let’s Talk"} <span aria-hidden="true">↗</span></Link>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="public-footer-main">
        <div className="public-footer-brand">
          <Link className="brand" href="/" aria-label="SCAR GROUP home"><ScarLogo inverse /></Link>
          <p>Technology. Creativity. Intelligence.</p>
          <span>Connected expertise for meaningful business progress.</span>
        </div>
        <nav className="public-footer-links" aria-label="Explore SCAR GROUP">
          <div><span className="footer-label">Explore</span><Link href="/about">About SCAR</Link><Link href="/divisions">Our divisions</Link><Link href="/projects">Selected work</Link></div>
          <div><span className="footer-label">Discover</span><Link href="/insights">Insights</Link><Link href="/careers">Careers</Link><Link href="/os/login">Team access</Link></div>
          <div className="public-footer-contact"><span className="footer-label">Have a project in mind?</span><Link href="/contact">Start a conversation <span aria-hidden="true">↗</span></Link><small>Tell us what you want to make possible.</small></div>
        </nav>
      </div>
      <div className="public-footer-bottom">
        <span>© {new Date().getFullYear()} SCAR GROUP</span>
        <span>Built around people. Designed for what’s next.</span>
        <Link href="#site-top">Back to top ↑</Link>
      </div>
    </footer>
  );
}

function PageIntro({ number, eyebrow, title, text }: { number: string; eyebrow: string; title: string; text: string }) {
  return (
    <section className="public-page-intro">
      <span className="page-index">{number} / SCAR GROUP</span>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="public-page-lede">{text}</p>
    </section>
  );
}

export function PublicAboutPage() {
  return (
    <main className="public-page">
      <PublicHeader />
      <PageIntro number="01" eyebrow="About SCAR GROUP" title="Technology, built around people." text="We bring software, artificial intelligence, cybersecurity, creative, and cloud expertise together to solve real business problems." />
      <section className="about-feature">
        <div className="about-feature-image"><Image src="/images/scar/concrete-atrium.png" alt="Light-filled concrete atrium with sculptural staircases" fill sizes="(max-width: 700px) 100vw, 60vw" /></div>
        <div className="about-feature-copy"><span className="page-index">01 — HOW WE WORK</span><h2>One partner for your next stage.</h2><p>SCAR GROUP is a technology and digital agency serving businesses in Egypt and international markets. Our teams work across disciplines, from the first idea to delivery and ongoing support.</p><Link className="text-link" href="/divisions">Meet our divisions <span aria-hidden="true">↗</span></Link></div>
      </section>
      <section className="statement-band"><span className="page-index">OUR PRINCIPLE</span><h2>Technology. Creativity. Intelligence.</h2><p>Three connected capabilities, brought together around the work that matters.</p></section>
      <section className="process-section">
        <div><span className="page-index">02 — THE APPROACH</span><h2>From the first conversation to what comes next.</h2></div>
        <div className="process-list"><article><span>01</span><div><h3>Understand</h3><p>We listen to the business, the people, and the challenge before recommending a direction.</p></div></article><article><span>02</span><div><h3>Shape</h3><p>The right disciplines come together to define a clear plan and a useful first step.</p></div></article><article><span>03</span><div><h3>Deliver</h3><p>We build, review, and support the solution as it moves into real use.</p></div></article></div>
      </section>
      <section className="people-section"><div><span className="page-index">03 — PEOPLE</span><h2>A cross-functional team.</h2></div><p>Specialists across cybersecurity, AI, automation, software, and delivery work together across the full service journey.</p></section>
      <PublicFooter />
    </main>
  );
}

export function PublicDivisionsPage() {
  return (
    <main className="public-page">
      <PublicHeader />
      <PageIntro number="02" eyebrow="Our divisions" title="Specialists, working as one team." text="Eight connected disciplines cover the systems, experiences, and infrastructure businesses need to move forward." />
      <section className="division-page-list">
        {divisions.map(([name, detail], index) => <article key={name}><span className="page-index">0{index + 1}</span><div><h2>{name}</h2><p>{detail}</p></div><Link href="/contact" aria-label={`Discuss ${name}`} className="text-link">↗</Link></article>)}
      </section>
      <section className="public-cta"><span className="page-index">ONE CONNECTED TEAM</span><h2>Bring the right disciplines together.</h2><Link className="button-light" href="/contact">Tell us what you need <span aria-hidden="true">↗</span></Link></section>
      <PublicFooter />
    </main>
  );
}

export function PublicProjectsPage() {
  const [projects, setProjects] = useState<CaseStudy[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/v1/public/case-studies?language=en", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<CaseStudy[]> : [])
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoaded(true));
  }, []);

  return (
    <main className="public-page">
      <PublicHeader />
      <PageIntro number="03" eyebrow="Selected work" title="Made for the work that matters." text="A closer look at projects SCAR clients have approved for publication." />
      <section className="projects-list" aria-live="polite">
        {projects.map((project, index) => <Link className="project-row" href={`/projects/${project.slug}`} key={project.id}><span className="page-index">{String(index + 1).padStart(2, "0")}</span><div><h2>{project.title}</h2><p>{project.summary}</p></div><span aria-hidden="true">↗</span></Link>)}
        {loaded && projects.length === 0 && <div className="empty-editorial"><span className="page-index">CASE STUDIES</span><h2>Project stories will appear here.</h2><p>We publish case studies after our clients approve them. Until then, tell us what you are working on.</p><Link className="text-link" href="/contact">Start a conversation <span aria-hidden="true">↗</span></Link></div>}
      </section>
      <div className="projects-image"><Image src="/images/scar/server-room.png" alt="Monochrome server room corridor" fill sizes="100vw" /></div>
      <PublicFooter />
    </main>
  );
}

export function PublicCaseStudyPage({ slug }: { slug: string }) {
  const [project, setProject] = useState<CaseStudy | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch("/api/v1/public/case-studies?language=en", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<CaseStudy[]> : [])
      .then((items) => setProject(items.find((item) => item.slug === slug) ?? null))
      .catch(() => setProject(null))
      .finally(() => setLoaded(true));
  }, [slug]);
  return <main className="public-page"><PublicHeader />{project ? <><PageIntro number="03" eyebrow="Selected work" title={project.title} text={project.summary} /><article className="case-study-body"><span className="page-index">SCAR GROUP — CASE STUDY</span><p>{project.body}</p><Link className="text-link" href="/projects">Back to projects <span aria-hidden="true">↗</span></Link></article><div className="projects-image"><Image src="/images/scar/concrete-building.png" alt="Monochrome architectural structure" fill sizes="100vw" /></div></> : <section className="empty-editorial"><span className="page-index">{loaded ? "NOT FOUND" : "LOADING"}</span><h1>{loaded ? "This project is not available." : "Loading project."}</h1><p>{loaded ? "This story may not be published or the link may have changed." : "Please wait while the published story loads."}</p><Link className="text-link" href="/projects">View projects <span aria-hidden="true">↗</span></Link></section>}<PublicFooter /></main>;
}

export function PublicInsightsPage() {
  return (
    <main className="public-page">
      <PublicHeader />
      <PageIntro number="04" eyebrow="Insights" title="Ideas from across our disciplines." text="Notes on software, AI, cybersecurity, creative work, and the systems that help businesses grow." />
      <section className="insights-empty"><div className="insights-art"><Image src="/images/scar/coast-texture.png" alt="Monochrome detail of waves meeting a rocky coast" fill sizes="(max-width: 700px) 100vw, 50vw" /></div><div><span className="page-index">PUBLISHED WRITING</span><h2>No published articles yet.</h2><p>Insights will appear here when our team has content ready for publication.</p><Link className="text-link" href="/contact">Talk with our team <span aria-hidden="true">↗</span></Link></div></section>
      <PublicFooter />
    </main>
  );
}

export function PublicContactPage() {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setFeedback("");
    try {
      const response = await fetch("/api/v1/public/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...values, language: "en" }) });
      if (!response.ok) throw new Error("Request rejected");
      form.reset();
      setFeedback("Thank you. Your request has been sent to the SCAR team.");
    } catch {
      setFeedback("We could not send your request. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="public-page">
      <PublicHeader />
      <section className="contact-page-layout">
        <div><span className="page-index">05 / CONTACT</span><p className="eyebrow">Let’s talk</p><h1>Tell us what you want to make possible.</h1><p className="public-page-lede">Share a little about the challenge. The right SCAR team will follow up to understand your goals and next steps.</p><p className="contact-careers">Interested in working with us? <Link className="text-link" href="/careers">Explore careers <span aria-hidden="true">↗</span></Link></p></div>
        <form className="contact-form" onSubmit={submit}>
          <div className="field"><label htmlFor="lead-name">Your name</label><input id="lead-name" name="name" required minLength={2} maxLength={160} /></div>
          <div className="field"><label htmlFor="lead-company">Company</label><input id="lead-company" name="company" maxLength={200} /></div>
          <div className="field"><label htmlFor="lead-email">Work email</label><input id="lead-email" name="email" type="email" required maxLength={320} /></div>
          <div className="field"><label htmlFor="lead-phone">Phone (optional)</label><input id="lead-phone" name="phone" maxLength={80} /></div>
          <div className="field"><label htmlFor="lead-service">What do you need?</label><select id="lead-service" name="service"><option value="">Select a division</option>{divisions.map(([name]) => <option key={name} value={name}>{name}</option>)}</select></div>
          <div className="field"><label htmlFor="lead-message">Project details</label><textarea id="lead-message" name="message" required minLength={10} maxLength={5000} /></div>
          <div className="field honeypot" aria-hidden="true"><label htmlFor="lead-website">Leave this blank</label><input id="lead-website" name="website" tabIndex={-1} autoComplete="off" /></div>
          <p className="form-note">Your details are used only to respond to your inquiry.</p>
          {feedback && <p className={feedback.startsWith("Thank") ? "form-success" : "form-error"} role="status">{feedback}</p>}
          <button className="button-dark" type="submit" disabled={busy}>{busy ? "Sending…" : "Send request"} <span aria-hidden="true">↗</span></button>
        </form>
      </section>
      <PublicFooter />
    </main>
  );
}
