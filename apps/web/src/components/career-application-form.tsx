"use client";

import { FormEvent, useState } from "react";
import { PublicFooter, PublicHeader } from "@/components/public-site";

const copy = {
  en: {
    title: "Build with SCAR.",
    intro: "Tell us where your experience fits. We review every application and reach out when there is a useful next step.",
    name: "Full name", email: "Email", phone: "Phone (optional)", role: "Role or team of interest", portfolio: "Portfolio or profile link (optional)", message: "A short introduction", consent: "I agree that SCAR GROUP may use these details to review and respond to this application.", send: "Send application", sending: "Sending…", success: "Your application has been received. Thank you.", error: "We could not send your application. Please try again shortly.", back: "Back to SCAR GROUP", language: "عربي", privacy: "Please share only information relevant to your application. File uploads are not accepted on this form.",
  },
  ar: {
    title: "ابنِ المستقبل مع SCAR.",
    intro: "أخبرنا كيف يمكن لخبرتك أن تضيف إلى فريقنا. نراجع كل طلب ونتواصل عند توفر خطوة مناسبة.",
    name: "الاسم الكامل", email: "البريد الإلكتروني", phone: "الهاتف (اختياري)", role: "المجال أو الفريق الذي تهتم به", portfolio: "رابط أعمالك أو ملفك المهني (اختياري)", message: "نبذة قصيرة عنك", consent: "أوافق على استخدام SCAR GROUP لهذه البيانات لمراجعة الطلب والرد عليه.", send: "إرسال الطلب", sending: "جارٍ الإرسال…", success: "تم استلام طلبك. شكرًا لك.", error: "تعذر إرسال طلبك. حاول مرة أخرى بعد قليل.", back: "العودة إلى SCAR GROUP", language: "English", privacy: "أرسل فقط المعلومات المرتبطة بطلبك. لا يقبل هذا النموذج رفع الملفات.",
  },
};

export function CareerApplicationForm() {
  const [language, setLanguage] = useState<"en" | "ar">("en");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const t = copy[language];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/v1/public/careers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, language, consent: values.consent === "on" }),
      });
      if (!response.ok) throw new Error("Application rejected");
      form.reset();
      setMessage(t.success);
    } catch {
      setMessage(t.error);
    } finally {
      setBusy(false);
    }
  }

  return <main className="public-page career-page" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
    <PublicHeader language={language} onToggleLanguage={() => setLanguage(language === "en" ? "ar" : "en")} labels={language === "ar" ? ["الرئيسية", "عن SCAR", "الأقسام", "المشاريع", "مقالات", "تواصل معنا"] : ["Home", "About", "Divisions", "Projects", "Insights", "Contact"]} cta={language === "ar" ? "تواصل معنا" : "Let’s Talk"} />
    <div className="career-content"><section className="portal-welcome"><p className="eyebrow">TECHNOLOGY. CREATIVITY. INTELLIGENCE.</p><h1>{t.title}</h1><p>{t.intro}</p></section>
    <section className="portal-card career-card"><form className="portal-form" onSubmit={submit}>
      <div className="field"><label htmlFor="career-name">{t.name}</label><input id="career-name" name="full_name" required minLength={2} maxLength={160}/></div>
      <div className="field"><label htmlFor="career-email">{t.email}</label><input id="career-email" name="email" type="email" required maxLength={320}/></div>
      <div className="field"><label htmlFor="career-phone">{t.phone}</label><input id="career-phone" name="phone" maxLength={80}/></div>
      <div className="field"><label htmlFor="career-role">{t.role}</label><input id="career-role" name="role_interest" required minLength={2} maxLength={160}/></div>
      <div className="field"><label htmlFor="career-portfolio">{t.portfolio}</label><input id="career-portfolio" name="portfolio_url" type="url" maxLength={1000}/></div>
      <div className="field"><label htmlFor="career-message">{t.message}</label><textarea id="career-message" name="message" required minLength={10} maxLength={5000}/></div>
      <div className="field" aria-hidden="true" style={{ position: "absolute", left: "-10000px" }}><label htmlFor="career-website">Leave this blank</label><input id="career-website" name="website" tabIndex={-1} autoComplete="off"/></div>
      <label className="career-consent"><input type="checkbox" name="consent" required/> <span>{t.consent}</span></label>
      <p className="form-note">{t.privacy}</p>
      {message && <p className={message === t.success ? "form-success" : "form-error"} role="status">{message}</p>}
      <button className="button-dark" disabled={busy}>{busy ? t.sending : t.send} <span aria-hidden="true">↗</span></button>
    </form></section></div>
    <PublicFooter />
  </main>;
}
