// The eight SCAR divisions: one source for Home "Services" (what you get), Home "Departments"
// (who delivers it) and the Divisions page (decision 4, 03-DECISIONS.md). No wording is repeated
// between `service` and `unit`.
import { isolateArabic } from "@/i18n/config";
import type { Localized } from "@/i18n/config";

export type Division = {
  slug: string;
  /** Brand name, Latin in both languages. Also the value sent as the lead form's `service`. */
  name: string;
  service: { title: Localized; line: Localized };
  unit: Localized;
  capabilities: Localized<string[]>;
  /** Static case studies this division worked on. */
  work?: string[];
};

const rawDivisions: Division[] = [
  {
    slug: "digital",
    name: "SCAR Digital",
    service: {
      title: { en: "Digital products", ar: "المنتجات الرقمية" },
      line: { en: "Web, mobile, e-commerce, APIs and custom software.", ar: "مواقع وتطبيقات ومتاجر إلكترونية وواجهات برمجية وبرمجيات مخصّصة." },
    },
    unit: { en: "Engineers who design, build and maintain software end to end.", ar: "مهندسون يصمّمون البرمجيات ويبنونها ويصونونها من البداية إلى النهاية." },
    capabilities: {
      en: ["Websites and web apps", "Mobile apps", "E-commerce", "APIs and integrations", "Custom software"],
      ar: ["مواقع وتطبيقات ويب", "تطبيقات الجوال", "التجارة الإلكترونية", "واجهات برمجية وتكاملات", "برمجيات مخصّصة"],
    },
  },
  {
    slug: "ai",
    name: "SCAR AI",
    service: {
      title: { en: "AI and automation", ar: "الذكاء الاصطناعي والأتمتة" },
      line: { en: "Assistants, agents, chatbots and automated workflows.", ar: "مساعدون ووكلاء أذكياء وروبوتات محادثة ومسارات عمل مؤتمتة." },
    },
    unit: { en: "AI and automation engineers who put models to work inside real operations.", ar: "مهندسو ذكاء اصطناعي وأتمتة يُدخلون النماذج في صميم العمل اليومي." },
    capabilities: {
      en: ["AI assistants", "Intelligent agents", "Chatbots", "Workflow automation"],
      ar: ["مساعدون بالذكاء الاصطناعي", "وكلاء أذكياء", "روبوتات محادثة", "أتمتة مسارات العمل"],
    },
    work: ["scar-drone"],
  },
  {
    slug: "cyber",
    name: "SCAR Cyber",
    service: {
      title: { en: "Cybersecurity", ar: "الأمن السيبراني" },
      line: { en: "Authorized testing, security reviews and monitoring.", ar: "اختبارات مصرّح بها ومراجعات أمنية ومراقبة." },
    },
    unit: { en: "Security specialists on the defensive side: SOC, penetration testing and forensics.", ar: "متخصصو أمن في الجانب الدفاعي: مراكز العمليات الأمنية واختبار الاختراق والتحليل الجنائي الرقمي." },
    capabilities: {
      en: ["Authorized penetration testing", "Security reviews", "Monitoring and threat detection", "Incident investigation"],
      ar: ["اختبار اختراق مصرّح به", "مراجعات أمنية", "المراقبة وكشف التهديدات", "التحقيق في الحوادث"],
    },
    work: ["scar-drone"],
  },
  {
    slug: "creative",
    name: "SCAR Creative",
    service: {
      title: { en: "Brand and experience", ar: "الهوية والتجربة" },
      line: { en: "Identity, UI/UX, graphic design and presentations.", ar: "هوية بصرية وتصميم واجهات وتجربة مستخدم وتصميم جرافيكي وعروض تقديمية." },
    },
    unit: { en: "Designers who shape how a brand looks, reads and feels to use.", ar: "مصمّمون يحدّدون كيف تبدو العلامة وكيف تُقرأ وكيف تُستخدم." },
    capabilities: {
      en: ["Brand identity", "UI/UX design", "Graphic design", "Presentations"],
      ar: ["الهوية البصرية", "تصميم الواجهات وتجربة المستخدم", "التصميم الجرافيكي", "العروض التقديمية"],
    },
  },
  {
    slug: "marketing",
    name: "SCAR Marketing",
    service: {
      title: { en: "Growth marketing", ar: "التسويق والنمو" },
      line: { en: "SEO, content strategy, social and paid campaigns.", ar: "تحسين الظهور في محركات البحث واستراتيجية المحتوى والتواصل الاجتماعي والحملات المدفوعة." },
    },
    unit: { en: "Strategists who turn a product into a story people find and act on.", ar: "مختصّون يحوّلون المنتج إلى قصة يجدها الناس ويتفاعلون معها." },
    capabilities: {
      en: ["SEO", "Content strategy", "Social media", "Paid campaigns", "Lead generation"],
      ar: ["تحسين الظهور في محركات البحث", "استراتيجية المحتوى", "وسائل التواصل الاجتماعي", "الحملات المدفوعة", "جذب العملاء المحتملين"],
    },
  },
  {
    slug: "media",
    name: "SCAR Media",
    service: {
      title: { en: "Film and motion", ar: "الفيديو والموشن" },
      line: { en: "Product videos, editing, motion design and AI production.", ar: "فيديوهات المنتجات والمونتاج وتصميم الموشن والإنتاج بالذكاء الاصطناعي." },
    },
    unit: { en: "Producers and editors for film, motion and product launches.", ar: "منتجون ومحرّرون للأفلام والموشن وإطلاق المنتجات." },
    capabilities: {
      en: ["Product videos", "Editing", "Motion design", "AI-assisted production"],
      ar: ["فيديوهات المنتجات", "المونتاج", "تصميم الموشن", "الإنتاج بمساعدة الذكاء الاصطناعي"],
    },
  },
  {
    slug: "cloud",
    name: "SCAR Cloud",
    service: {
      title: { en: "Cloud and DevOps", ar: "السحابة وDevOps" },
      line: { en: "Infrastructure, deployment, server management and IT.", ar: "بنية تحتية ونشر وإدارة خوادم ودعم تقني." },
    },
    unit: { en: "Engineers who keep infrastructure secure, deployed and running.", ar: "مهندسون يُبقون البنية التحتية آمنة ومنشورة وتعمل دون توقف." },
    capabilities: {
      en: ["Cloud infrastructure", "Deployment and DevOps", "Server management", "IT support"],
      ar: ["البنية السحابية", "النشر وDevOps", "إدارة الخوادم", "الدعم التقني"],
    },
  },
  {
    slug: "labs",
    name: "SCAR Labs",
    service: {
      title: { en: "Research and tools", ar: "البحث والأدوات" },
      line: { en: "Experiments and tools built on emerging technology.", ar: "تجارب وأدوات مبنية على التقنيات الناشئة." },
    },
    unit: { en: "The research bench: prototypes, experiments and internal tools.", ar: "منصة البحث: نماذج أولية وتجارب وأدوات داخلية." },
    capabilities: {
      en: ["Research", "Prototypes", "Experiments", "Internal tools"],
      ar: ["البحث", "النماذج الأولية", "التجارب", "الأدوات الداخلية"],
    },
    work: ["scar-drone"],
  },
];
export const divisions: Division[] = isolateArabic(rawDivisions);

export const divisionNames = divisions.map((d) => d.name);
