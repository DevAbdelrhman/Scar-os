"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { PublicFooter, PublicHeader } from "@/components/public-site";

type Language = "en" | "ar";
type CaseStudy = { id: number; slug: string; title: string; summary: string; language: Language };

const departments = [
  ["SCAR Digital", "Software, web, mobile, commerce, and APIs"],
  ["SCAR AI", "AI assistants, agents, and business automation"],
  ["SCAR Cyber", "Authorized security assessment and defense"],
  ["SCAR Creative", "Brand identity, design, and digital experiences"],
  ["SCAR Marketing", "SEO, content, campaigns, and lead generation"],
  ["SCAR Media", "Video, motion, and product storytelling"],
  ["SCAR Cloud", "Cloud infrastructure, DevOps, and IT support"],
  ["SCAR Labs", "Research, experiments, and internal tools"],
];

const team = [
  ["Abdelrhman Elshnawy", "Founder & CEO"],
  ["Omar Abdulaziz", "Cybersecurity Lead"],
  ["Amir", "Cybersecurity Engineer"],
  ["Samuel", "Security Analyst"],
  ["Zenab Gamal", "AI & Automation Lead"],
  ["Menna Allah Ahmed", "Automation Engineer"],
  ["Ahmed Ashraf", "Backend & Python Developer"],
  ["Amr Hussain Saleh", "QA & Python Developer"],
  ["Manar", "Python Developer"],
  ["Mohamed Wahid", "Web Development Lead"],
];

const copy = {
  en: {
    nav: ["Home", "About", "Divisions", "Projects", "Insights", "Contact"],
    cta: "Start a project",
    access: "Team access",
    eyebrow: "Technology. Creativity. Intelligence.",
    headline: <>Build what <em>moves</em> business forward.</>,
    intro: "SCAR GROUP brings software, AI, cybersecurity, creative, and cloud expertise together to solve real business problems.",
    explore: "Explore our work",
    trusted: ["Software", "Artificial intelligence", "Cybersecurity", "Creative", "Cloud"],
    aboutTitle: "One partner for your next stage.",
    aboutCopy: "We are a technology and digital agency serving businesses in Egypt and international markets. Our teams work across disciplines, from the first idea to delivery and ongoing support.",
    aboutMetric: "Connected disciplines",
    servicesTitle: "Useful technology, thoughtfully delivered.",
    servicesCopy: "A connected team for the systems, experiences, and infrastructure your business needs.",
    serviceTitles: ["Digital products", "AI & automation", "Cybersecurity", "Brand & experience", "Growth marketing", "Film & motion", "Cloud & DevOps", "Research & tools"],
    serviceCopy: ["Web, mobile, ecommerce, APIs, and custom software.", "AI assistants, agents, chatbots, and business workflows.", "Authorized testing, security reviews, and monitoring.", "Identity, UI/UX, graphic design, and presentations.", "SEO, content strategy, social, and paid campaigns.", "Product videos, editing, motion, and AI production.", "Infrastructure, deployment, server management, and IT.", "Experiments and tools built around emerging technology."],
    deptTitle: "Specialists, working as one team.",
    deptCopy: "Our eight departments share context and collaborate across the full service journey.",
    workTitle: "Work built around the brief.",
    workCopy: "We share project stories when clients approve publication. Tell us what you are building and we will shape the right team around it.",
    teamTitle: "People behind the work.",
    teamCopy: "A cross-functional team spanning security, AI, automation, software, and delivery.",
    contactTitle: "Tell us what you want to make possible.",
    contactCopy: "Share a little about the challenge. The right SCAR team will follow up to understand your goals and next steps.",
    formName: "Your name", formCompany: "Company", formEmail: "Work email", formPhone: "Phone (optional)", formService: "What do you need?", formMessage: "Project details", send: "Send request", sending: "Sending…", formSuccess: "Thanks. Your request has been sent to the SCAR team.", formError: "We could not send that request. Please try again shortly.", choose: "Select a service", footer: "Technology. Creativity. Intelligence.", careers: "Careers: interested in working with us? Send a note through the project form.",
  },
  ar: {
    nav: ["الرئيسية", "عن SCAR", "الأقسام", "المشاريع", "مقالات", "تواصل معنا"],
    cta: "ابدأ مشروعًا", access: "دخول الفريق", eyebrow: "تكنولوجيا. إبداع. ذكاء.",
    headline: <>نبني ما <em>يدفع</em> أعمالك للأمام.</>,
    intro: "تجمع SCAR GROUP خبرات البرمجيات والذكاء الاصطناعي والأمن السيبراني والإبداع والسحابة لحل تحديات الأعمال.",
    explore: "اكتشف خدماتنا", trusted: ["البرمجيات", "الذكاء الاصطناعي", "الأمن السيبراني", "الإبداع", "السحابة"],
    aboutTitle: "شريك واحد لمرحلتك القادمة.", aboutCopy: "نحن وكالة تكنولوجيا وخدمات رقمية نخدم الشركات في مصر والأسواق الدولية. تعمل فرقنا عبر تخصصات متعددة، من الفكرة الأولى وحتى التسليم والدعم المستمر.", aboutMetric: "تخصصات مترابطة",
    servicesTitle: "تكنولوجيا مفيدة، بتنفيذ مدروس.", servicesCopy: "فريق متكامل للأنظمة والتجارب والبنية التحتية التي يحتاجها عملك.",
    serviceTitles: ["المنتجات الرقمية", "الذكاء والأتمتة", "الأمن السيبراني", "الهوية والتجربة", "التسويق والنمو", "الفيديو والحركة", "السحابة وDevOps", "البحث والأدوات"],
    serviceCopy: ["مواقع وتطبيقات ومتاجر إلكترونية وواجهات برمجية وبرمجيات مخصصة.", "مساعدون ووكلاء ذكاء اصطناعي وروبوتات محادثة وسير عمل.", "اختبارات مصرح بها ومراجعات أمنية ومراقبة.", "هوية بصرية وتجربة مستخدم وتصميم وعروض تقديمية.", "تحسين محركات البحث والمحتوى والتواصل والحملات.", "فيديوهات المنتجات والمونتاج والموشن وإنتاج الذكاء الاصطناعي.", "بنية تحتية ونشر وإدارة خوادم ودعم تقني.", "تجارب وأدوات مبنية على التقنيات الحديثة."],
    deptTitle: "متخصصون يعملون كفريق واحد.", deptCopy: "تتشارك أقسامنا الثمانية المعرفة وتتعاون خلال رحلة الخدمة كاملة.",
    workTitle: "حلول تبدأ من احتياجك.", workCopy: "ننشر قصص المشاريع بعد موافقة العملاء. أخبرنا بما تعمل عليه وسنكوّن الفريق المناسب.",
    teamTitle: "الأشخاص وراء العمل.", teamCopy: "فريق متعدد التخصصات في الأمن والذكاء الاصطناعي والأتمتة والبرمجيات والتنفيذ.",
    contactTitle: "أخبرنا بما تريد تحقيقه.", contactCopy: "شاركنا التحدي، وسيتواصل معك فريق SCAR المناسب لفهم أهدافك والخطوات التالية.",
    formName: "الاسم", formCompany: "الشركة", formEmail: "البريد الإلكتروني", formPhone: "الهاتف (اختياري)", formService: "ما الخدمة التي تحتاجها؟", formMessage: "تفاصيل المشروع", send: "إرسال الطلب", sending: "جارٍ الإرسال…", formSuccess: "شكرًا لك. تم إرسال طلبك إلى فريق SCAR.", formError: "تعذر إرسال الطلب. حاول مرة أخرى بعد قليل.", choose: "اختر الخدمة", footer: "تكنولوجيا. إبداع. ذكاء.", careers: "الوظائف: مهتم بالعمل معنا؟ أرسل لنا رسالة عبر نموذج المشروع.",
  },
};

export function PublicHome() {
  const [language, setLanguage] = useState<Language>("en");
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const t = copy[language];
  const rtl = language === "ar";

  useEffect(() => {
    fetch(`/api/v1/public/case-studies?language=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<CaseStudy[]> : [])
      .then(setCaseStudies)
      .catch(() => setCaseStudies([]));
  }, [language]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSending(true);
    setFormMessage("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/v1/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, language }),
      });
      if (!response.ok) throw new Error("Request rejected");
      form.reset();
      setFormMessage(t.formSuccess);
    } catch {
      setFormMessage(t.formError);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <main lang={language} dir={rtl ? "rtl" : "ltr"}>
      <PublicHeader language={language} onToggleLanguage={() => setLanguage(rtl ? "en" : "ar")} labels={t.nav} cta={t.cta} />

      <section id="top" className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{t.headline}</h1>
          <p className="hero-description">{t.intro}</p>
          <div className="hero-cta"><Link className="button-primary" href="/contact">{t.cta} <span aria-hidden="true">↗</span></Link><Link className="hero-link" href="/divisions">{t.explore} <span aria-hidden="true">→</span></Link></div>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="orbit"><span className="orbit-dot one"/><span className="orbit-dot two"/><span className="orbit-dot three"/><span className="orbit-core">S</span></div></div>
      </section>

      <div className="trust-strip">{t.trusted.map((label) => <span key={label}>{label}</span>)}</div>

      <section id="about" className="section">
        <div className="about-grid">
          <div><p className="eyebrow">SCAR GROUP</p><h2 className="page-title" style={{ fontSize: "clamp(36px,5vw,58px)" }}>{t.aboutTitle}</h2><div className="about-stat" style={{ marginTop: 36 }}><strong>8</strong><span>{t.aboutMetric}</span></div></div>
          <p className="about-copy">{t.aboutCopy}</p>
        </div>
        <div className="home-editorial-image"><Image src="/images/scar/concrete-atrium.png" alt="Light-filled concrete atrium with sculptural staircases" fill sizes="(max-width: 700px) 100vw, 86vw" /></div>
      </section>

      <section id="services" className="section soft">
        <div className="section-heading"><div><p className="eyebrow">OUR SERVICES</p><h2>{t.servicesTitle}</h2></div><p>{t.servicesCopy}</p></div>
        <div className="service-grid">{t.serviceTitles.map((title, index) => <article className="service-card" key={title}><span className="service-number">0{index + 1}</span><h3>{title}</h3><p>{t.serviceCopy[index]}</p></article>)}</div>
      </section>

      <section id="departments" className="section dark">
        <div className="section-heading"><div><p className="eyebrow">OUR DEPARTMENTS</p><h2>{t.deptTitle}</h2></div><p>{t.deptCopy}</p></div>
        <div className="department-list">{departments.map(([name, detail], index) => <article className="department-row" key={name}><span className="department-index">0{index + 1}</span><div><h3>{name}</h3><p>{detail}</p></div><span className="department-arrow" aria-hidden="true">↗</span></article>)}</div>
      </section>

      <section id="work" className="section">
        <div className="section-heading"><div><p className="eyebrow">SELECTED WORK</p><h2>{t.workTitle}</h2></div><p>{t.workCopy}</p></div>
        {caseStudies.length > 0 && <div className="case-study-grid">{caseStudies.map((story) => <Link className="case-study-card" href={`/projects/${story.slug}`} key={story.id}><span>{story.language.toUpperCase()}</span><h3>{story.title}</h3><p>{story.summary}</p></Link>)}</div>}
        <div className="home-work-image"><Image src="/images/scar/server-room.png" alt="Monochrome server room corridor" fill sizes="(max-width: 700px) 100vw, 86vw" /></div>
        <Link className="button-dark" href="/projects">{t.cta} <span aria-hidden="true">↗</span></Link>
      </section>

      <section id="team" className="section dark">
        <div className="section-heading"><div><p className="eyebrow">THE TEAM</p><h2>{t.teamTitle}</h2></div><p>{t.teamCopy}</p></div>
        <div className="team-grid">{team.map(([name, role]) => <article className="team-card" key={name}><span>{role}</span><h3>{name}</h3><p>SCAR GROUP</p></article>)}</div>
      </section>

      <section id="contact" className="section">
        <div className="contact-section">
          <div className="contact-copy"><p className="eyebrow">LET’S TALK</p><h2>{t.contactTitle}</h2><p>{t.contactCopy}</p><p><Link href="/careers">{t.careers} ↗</Link></p></div>
          <form onSubmit={submitRequest}>
            <div className="form-grid">
              <div className="field"><label htmlFor="name">{t.formName}</label><input id="name" name="name" required minLength={2} maxLength={160}/></div>
              <div className="field"><label htmlFor="company">{t.formCompany}</label><input id="company" name="company" maxLength={200}/></div>
              <div className="field"><label htmlFor="email">{t.formEmail}</label><input id="email" name="email" type="email" required maxLength={320}/></div>
              <div className="field"><label htmlFor="phone">{t.formPhone}</label><input id="phone" name="phone" maxLength={80}/></div>
              <div className="field full"><label htmlFor="service">{t.formService}</label><select id="service" name="service"><option value="">{t.choose}</option>{departments.map(([name]) => <option key={name} value={name}>{name}</option>)}</select></div>
              <div className="field full"><label htmlFor="message">{t.formMessage}</label><textarea id="message" name="message" required minLength={10} maxLength={5000}/></div>
              <div className="field" aria-hidden="true" style={{ position: "absolute", left: "-10000px" }}><label htmlFor="website">Leave this blank</label><input id="website" name="website" tabIndex={-1} autoComplete="off"/></div>
              <div className="field full"><button className="button-dark" type="submit" disabled={isSending}>{isSending ? t.sending : t.send} <span aria-hidden="true">↗</span></button></div>
              {formMessage && <p className={formMessage === t.formSuccess ? "form-success" : "form-error"} role="status">{formMessage}</p>}
              <p className="form-note field full">Your details are used only to respond to your inquiry.</p>
            </div>
          </form>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}
