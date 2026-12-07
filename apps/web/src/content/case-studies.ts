// Case studies. SCAR Drone is the first, static case (decision 7, 03-DECISIONS.md). Every line below is
// taken from the SCAR Drone site (D:/Projects/scar-drone/messages/{en,ar}.json + content/status.json).
// Case studies published through the API are fetched by `src/content/case-studies-api.ts` and listed after
// the static ones; a static slug wins on collision.
import { isolateArabic } from "@/i18n/config";
import type { Localized } from "@/i18n/config";

type Item = { title: Localized; line: Localized };

export type StaticCaseStudy = {
  slug: string;
  title: string;
  tagline: Localized;
  summary: Localized;
  divisions: string[];
  year: string;
  stage: Localized;
  site: Localized;
  media: {
    image: string;
    imageAlt: Localized;
    poster: string;
    video: { webm: string; mp4: string };
    detail: string;
    detailAlt: Localized;
    /** Wide product image that closes the agents section (N-6). */
    exploded: string;
    explodedAlt: Localized;
  };
  problem: { heading: Localized; lead: Localized; items: Item[] };
  solution: { heading: Localized; items: Item[] };
  agents: { heading: Localized; lead: Localized; items: { name: Localized; role: Localized; gives: Localized }[] };
  mission: { heading: Localized; lead: Localized; steps: Item[]; note: Localized };
  zeroExploit: { heading: Localized; lead: Localized; does: Localized<string[]>; never: Localized<string[]> };
  status: { heading: Localized; lead: Localized; asOf: Localized; components: { label: Localized; done: boolean }[] };
};

const rawScarDrone: StaticCaseStudy = {
  slug: "scar-drone",
  title: "SCAR Drone",
  tagline: { en: "See the invisible airspace.", ar: "نكشف ما لا يُرى في الهواء." },
  summary: {
    en: "A drone collects wireless data passively inside an authorized area, and specialized software agents turn it into clear, location-based findings.",
    ar: "درون يجمع البيانات اللاسلكية بالرصد فقط داخل منطقة مصرّح بها، ووكلاء برمجيون متخصصون يحوّلونها إلى نتائج واضحة مرتبطة بالموقع.",
  },
  divisions: ["SCAR Cyber", "SCAR AI", "SCAR Labs"],
  year: "2026",
  stage: { en: "Late prototype, early MVP", ar: "نموذج أولي في مرحلته الأخيرة، وبدايات MVP" },
  site: { en: "https://scar-drone.vercel.app/en", ar: "https://scar-drone.vercel.app/ar" },
  media: {
    image: "/images/drone/drone-airspace-still.jpg",
    imageAlt: {
      en: "The SCAR drone hovering over a dark grid, green rings marking the wireless signals it detects",
      ar: "درون SCAR يحوم فوق شبكة داكنة، وحلقات خضراء تحدّد الإشارات اللاسلكية التي يرصدها",
    },
    poster: "/images/drone/drone-airspace-still.jpg",
    video: { webm: "/video/drone-airspace-loop.webm", mp4: "/video/drone-airspace-loop.mp4" },
    detail: "/images/drone/drone-hero-dark.jpg",
    detailAlt: {
      en: "The SCAR drone: four arms, two antennas, a GPS puck and the flight-controller board",
      ar: "درون SCAR: أربع أذرع وهوائيان ووحدة GPS ولوحة التحكم في الطيران",
    },
    exploded: "/images/drone/drone-exploded-dark.jpg",
    explodedAlt: {
      en: "Exploded view of the SCAR drone: frame, arms, propellers and electronics laid out apart",
      ar: "منظر مفكّك لدرون SCAR: الهيكل والأذرع والمراوح والإلكترونيات منفصلة",
    },
  },
  problem: {
    heading: { en: "Wireless leaks beyond the walls.", ar: "الإشارة اللاسلكية لا تقف عند الجدران." },
    lead: {
      en: "It opens gaps organizations cannot see. Traditional audits run into three limits.",
      ar: "فتفتح ثغرات لا تراها المؤسسات. والتدقيق التقليدي يصطدم بثلاثة قيود.",
    },
    items: [
      {
        title: { en: "Hard to reach", ar: "صعوبة الوصول" },
        line: {
          en: "Large warehouses, multi-acre campuses and hazardous zones are hard for auditors to cover.",
          ar: "المخازن الكبيرة والحُرُم الجامعية الممتدة والمناطق الخطرة يصعب على المدققين تغطيتها.",
        },
      },
      {
        title: { en: "Incomplete coverage", ar: "تغطية ناقصة" },
        line: {
          en: "Static sensors leave blind spots; human audits are slow and expensive.",
          ar: "الحساسات الثابتة تترك نقاطًا عمياء، والتدقيق اليدوي بطيء ومكلف.",
        },
      },
      {
        title: { en: "Data overload", ar: "غرق في البيانات" },
        line: {
          en: "Raw discovery logs overwhelm security teams that lack automated context.",
          ar: "سجلات الرصد الخام تُثقل فرق الأمن حين يغيب السياق الآلي.",
        },
      },
    ],
  },
  solution: {
    heading: { en: "One system, not three tools.", ar: "نظام واحد، لا ثلاث أدوات." },
    items: [
      {
        title: { en: "Autonomous drone", ar: "درون ذاتي الطيران" },
        line: {
          en: "Flies the planned path over the authorized area, carrying wireless adapters, GPS and proximity sensors.",
          ar: "يطير على المسار المخطط فوق المنطقة المصرّح بها، بمحوّلات لاسلكية وGPS وحساسات قرب.",
        },
      },
      {
        title: { en: "Passive data collection", ar: "رصد فقط، بلا تدخّل" },
        line: {
          en: "Monitors 802.11 and Bluetooth activity without interacting with the networks it surveys.",
          ar: "يرصد نشاط 802.11 وBluetooth دون أي تفاعل مع الشبكات التي يرصدها.",
        },
      },
      {
        title: { en: "Agent-based system", ar: "نظام الوكلاء البرمجيين" },
        line: {
          en: "Software agents coordinate the mission, discover devices, detect anomalies and report.",
          ar: "تنسّق المهمة، وتكتشف الأجهزة، وترصد الشذوذ، وتكتب التقرير.",
        },
      },
    ],
  },
  agents: {
    heading: { en: "Four agents. One assessment.", ar: "أربعة وكلاء. تقييم واحد." },
    lead: {
      en: "Splitting the work lets tasks run in parallel, and new agents can join later.",
      ar: "تقسيم العمل يتيح تشغيل المهام بالتوازي، وإضافة وكلاء جدد لاحقًا.",
    },
    items: [
      {
        name: { en: "Navigation / Coordination", ar: "الملاحة والتنسيق" },
        role: {
          en: "Manages the flight path and coordinates the other agents during a mission.",
          ar: "يدير مسار الطيران وينسّق بين باقي الوكلاء أثناء المهمة.",
        },
        gives: { en: "Reliable, repeatable coverage", ar: "تغطية موثوقة وقابلة للتكرار" },
      },
      {
        name: { en: "Wireless Discovery", ar: "الرصد اللاسلكي" },
        role: {
          en: "Passive discovery of wireless devices and signals; signal-strength mapping.",
          ar: "يرصد الأجهزة والإشارات اللاسلكية دون أي تدخّل، ويرسم خريطة لقوة الإشارة.",
        },
        gives: { en: "Complete wireless picture", ar: "صورة لاسلكية كاملة" },
      },
      {
        name: { en: "Anomaly Detection", ar: "كشف الشذوذ" },
        role: {
          en: "Highlights unusual or potentially unauthorized wireless activity.",
          ar: "يُبرز النشاط اللاسلكي غير المعتاد أو الذي قد يكون غير مصرّح به.",
        },
        gives: { en: "Findings, not raw logs", ar: "نتائج واضحة، لا سجلات خام" },
      },
      {
        name: { en: "Reporting", ar: "التقارير" },
        role: {
          en: "Correlates spatial data with wireless findings and builds the report.",
          ar: "يربط البيانات المكانية بنتائج الرصد اللاسلكي ويبني التقرير.",
        },
        gives: { en: "Location-based, readable output", ar: "مخرجات مقروءة مربوطة بالمكان" },
      },
    ],
  },
  mission: {
    heading: { en: "From authorization to report.", ar: "من التصريح إلى التقرير." },
    lead: {
      en: "Six steps. No flight without written authorization and a geo-fence.",
      ar: "ست خطوات. لا طيران دون تصريح مكتوب وسياج جغرافي.",
    },
    steps: [
      {
        title: { en: "Authorization", ar: "التصريح" },
        line: {
          en: "The customer defines the area and signs off in writing. A geo-fence is set before any flight.",
          ar: "يحدّد العميل المنطقة ويقدّم تصريحًا مكتوبًا، ويُضبط السياج الجغرافي قبل أي طيران.",
        },
      },
      {
        title: { en: "Planning", ar: "التخطيط" },
        line: {
          en: "The Navigation / Coordination Agent prepares the flight path over the authorized zone.",
          ar: "يجهّز وكيل الملاحة والتنسيق مسار الطيران فوق المنطقة المصرّح بها.",
        },
      },
      {
        title: { en: "Flight", ar: "الطيران" },
        line: {
          en: "The drone follows the path, with GPS and proximity sensors for safe, accurate movement.",
          ar: "يتبع الدرون المسار مستعينًا بـGPS وحساسات القرب لحركة آمنة ودقيقة.",
        },
      },
      {
        title: { en: "Passive discovery", ar: "رصد بلا تدخّل" },
        line: {
          en: "Wireless adapters record 802.11 and Bluetooth activity and signal strength, tied to location.",
          ar: "تسجّل المحوّلات اللاسلكية نشاط 802.11 وBluetooth وقوة الإشارة، مربوطةً بالموقع.",
        },
      },
      {
        title: { en: "Analysis", ar: "التحليل" },
        line: {
          en: "Agents process the data, flag anomalies and validate encryption standards.",
          ar: "يعالج الوكلاء البيانات، ويرصدون حالات الشذوذ، ويتحقّقون من معايير التشفير.",
        },
      },
      {
        title: { en: "Report", ar: "التقرير" },
        line: {
          en: "The Reporting Agent correlates spatial data with wireless findings into a report.",
          ar: "يربط وكيل التقارير البيانات المكانية بنتائج الرصد اللاسلكي، ويُعدّ تقريرًا للمؤسسة.",
        },
      },
    ],
    note: {
      en: "On-board processing keeps the agents working even if the telemetry link drops.",
      ar: "المعالجة على متن الدرون تُبقي الوكلاء يعملون حتى لو انقطعت وصلة البيانات مع الدرون.",
    },
  },
  zeroExploit: {
    heading: { en: "Strictly defensive.", ar: "دفاعي بالكامل." },
    lead: {
      en: "Trust is part of the product: customers and regulators need to know exactly what the system does, and what it will never do.",
      ar: "الثقة جزء من المنتج: يحتاج العملاء والجهات التنظيمية إلى معرفة ما يفعله النظام بالضبط، وما لن يفعله أبدًا.",
    },
    does: {
      en: [
        "Passive discovery of wireless devices and signals",
        "Signal-strength mapping",
        "Encryption-standard validation",
        "Security reporting to the customer",
      ],
      ar: [
        "رصد الأجهزة والإشارات اللاسلكية دون تدخّل",
        "رسم خرائط قوة الإشارة",
        "التحقّق من معايير التشفير",
        "تقديم تقارير أمنية للعميل",
      ],
    },
    never: {
      en: [
        "Exploit vulnerabilities",
        "Operate outside the authorized area",
        "Fly without written customer authorization",
        "Act as anything other than a passive observation and reporting tool",
      ],
      ar: [
        "استغلال الثغرات",
        "العمل خارج المنطقة المصرّح بها",
        "الطيران دون تصريح مكتوب من العميل",
        "العمل بأي صفة غير أداة رصد وإبلاغ بلا تدخّل",
      ],
    },
  },
  status: {
    heading: { en: "Late prototype, early MVP.", ar: "نموذج أولي في مرحلته الأخيرة، وبدايات MVP." },
    lead: {
      en: "One of three winning teams at TechHackathon, Assiut University — October 2026.",
      ar: "ضمن الفرق الثلاثة الفائزة في TechHackathon، جامعة أسيوط — أكتوبر 2026.",
    },
    asOf: { en: "November 2026", ar: "نوفمبر 2026" },
    components: [
      { label: { en: "Basic hardware integration", ar: "تكامل العتاد الأساسي" }, done: true },
      { label: { en: "Wireless discovery scripts (Python on Linux)", ar: "سكربتات الرصد اللاسلكي (Python على Linux)" }, done: true },
      { label: { en: "Initial agent task coordination", ar: "التنسيق الأوّلي لمهام الوكلاء" }, done: true },
      { label: { en: "Refined autonomous flight-path mapping", ar: "تحسين رسم مسارات الطيران الذاتي" }, done: false },
      { label: { en: "Advanced data visualization", ar: "تصوّر متقدّم للبيانات" }, done: false },
      { label: { en: "Reporting dashboard generation", ar: "توليد لوحة التقارير" }, done: false },
    ],
  },
};
export const scarDrone: StaticCaseStudy = isolateArabic(rawScarDrone);

export const staticCaseStudies: StaticCaseStudy[] = [scarDrone];

export function getStaticCase(slug: string): StaticCaseStudy | undefined {
  return staticCaseStudies.find((c) => c.slug === slug);
}
