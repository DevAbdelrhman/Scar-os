// The SCAR team (owner decision 1, 03-DECISIONS.md). Copied verbatim from the SCAR Drone site
// (D:/Projects/scar-drone/content/team/*.json, ordered by its "order" field). Edit there first, then mirror here.
import { isolateArabic } from "@/i18n/config";
import type { Localized } from "@/i18n/config";

export type PlatformId =
  | "portfolio" | "website" | "linkedin" | "github" | "behance" | "tryhackme"
  | "whatsapp" | "email" | "phone" | "facebook" | "instagram" | "x" | "tiktok";

export type TeamMember = {
  slug: string;
  name: Localized;
  role: Localized;
  tagline: Localized;
  background: Localized;
  contribution: Localized;
  focus: Localized[];
  toolkit: string[];
  photo: string;
  photoAlt?: string;
  highlights: { title: Localized; description: Localized; url?: string }[];
  links: Partial<Record<PlatformId, string>>;
  customLinks: { label: Localized; url: string }[];
  /** Shown in the Contact page directory: what to ask this person about. */
  contactFor?: Localized;
};

const rawTeam: TeamMember[] = [
  {
    "slug": "abdelrhman-elshnawy",
    "name": {
      "en": "Abdelrhman Elshnawy",
      "ar": "عبدالرحمن الشناوي"
    },
    "role": {
      "en": "Founder & CEO – SCAR Group",
      "ar": "المؤسس والرئيس التنفيذي – SCAR Group"
    },
    "tagline": {
      "en": "Founder and developer, building technology across AI, cybersecurity and embedded systems.",
      "ar": "مؤسس ومطوّر، يبني حلولًا تقنية في الذكاء الاصطناعي والأمن السيبراني والأنظمة المدمجة."
    },
    "background": {
      "en": "A developer and creative technologist with a background in computer science, focusing on web development, artificial intelligence, cybersecurity and embedded systems — passionate about building innovative technology solutions and turning ideas into real-world projects.",
      "ar": "مطوّر وتقني مبدع بخلفية في علوم الحاسب، يركّز على تطوير الويب والذكاء الاصطناعي والأمن السيبراني والأنظمة المدمجة، وشغوف ببناء حلول تقنية مبتكرة وتحويل الأفكار إلى مشروعات واقعية."
    },
    "contribution": {
      "en": "Founded SCAR and led it from the initial idea to building the team and defining its vision. Involved in product development, technical architecture, drone design and integration, strategic planning, and leading the team.",
      "ar": "أسّس SCAR وقاده من الفكرة الأولى إلى بناء الفريق وتحديد رؤيته، ويشارك في تطوير المنتج والبنية التقنية وتصميم الدرون وتكامله والتخطيط الاستراتيجي وقيادة الفريق."
    },
    "focus": [
      {
        "en": "Cybersecurity",
        "ar": "الأمن السيبراني"
      },
      {
        "en": "Web development",
        "ar": "تطوير الويب"
      },
      {
        "en": "Artificial intelligence",
        "ar": "الذكاء الاصطناعي"
      },
      {
        "en": "Embedded systems & IoT",
        "ar": "الأنظمة المدمجة وإنترنت الأشياء"
      },
      {
        "en": "UI/UX design",
        "ar": "تصميم الواجهات وتجربة المستخدم"
      }
    ],
    "toolkit": [
      "JavaScript",
      "Python",
      "SQL",
      "React",
      "Remix",
      "Three.js",
      "Framer Motion",
      "Figma",
      "VS Code",
      "Git",
      "GitHub"
    ],
    "photo": "/images/team/abdelrhman-elshnawy.webp",
    "highlights": [
      {
        "title": {
          "en": "THOTH AI",
          "ar": "THOTH AI"
        },
        "description": {
          "en": "A self-hosted AI platform he builds and develops.",
          "ar": "منصة ذكاء اصطناعي ذاتية الاستضافة يبنيها ويطوّرها."
        },
        "url": "https://github.com/DevAbdelrhman/THOTH-AI"
      }
    ],
    "links": {
      "portfolio": "https://elshnawy.thothai.cc",
      "linkedin": "https://www.linkedin.com/in/abdelrhman-elshnawy/",
      "github": "https://github.com/DevAbdelrhman"
    },
    "customLinks": [],
    "contactFor": {
      "en": "Partnerships, investment and the company",
      "ar": "الشراكات والاستثمار وشؤون الشركة"
    }
  },
  {
    "slug": "omar-khalifa",
    "name": {
      "en": "Omar Abdulaziz Khalifa",
      "ar": "عمر عبد العزيز خليفة"
    },
    "role": {
      "en": "Co-Founder · Cloud & Cybersecurity",
      "ar": "شريك مؤسس · الحوسبة السحابية والأمن السيبراني"
    },
    "tagline": {
      "en": "Cybersecurity and cloud enthusiast, Python and C++ developer, building secure systems and intelligent solutions.",
      "ar": "مهتم بالأمن السيبراني والحوسبة السحابية، ومطوّر Python وC++، يبني أنظمة آمنة وحلولًا ذكية."
    },
    "background": {
      "en": "A cybersecurity engineer focused on cybersecurity and cloud computing, familiar with Linux environments, computer networking and penetration testing, with a focus on identifying security vulnerabilities and building secure, scalable infrastructure.",
      "ar": "مهندس أمن سيبراني يركّز على الأمن السيبراني والحوسبة السحابية، ويعرف بيئات Linux وشبكات الحاسب واختبار الاختراق، مع تركيز على اكتشاف الثغرات الأمنية وبناء بنية تحتية آمنة وقابلة للتوسّع."
    },
    "contribution": {
      "en": "Works on the cloud infrastructure and cybersecurity of SCAR Drone: managing the cloud infrastructure, penetration-testing the platform, identifying and analysing its security vulnerabilities, and contributing to its overall security.",
      "ar": "يعمل على البنية السحابية والأمن السيبراني في SCAR Drone: إدارة البنية السحابية، واختبار اختراق المنصة نفسها، واكتشاف ثغراتها الأمنية وتحليلها، والمساهمة في أمانها العام."
    },
    "focus": [
      {
        "en": "Cybersecurity",
        "ar": "الأمن السيبراني"
      },
      {
        "en": "Cloud computing",
        "ar": "الحوسبة السحابية"
      },
      {
        "en": "Machine learning",
        "ar": "تعلّم الآلة"
      },
      {
        "en": "Network security",
        "ar": "أمن الشبكات"
      },
      {
        "en": "Linux administration",
        "ar": "إدارة أنظمة Linux"
      },
      {
        "en": "Python & C++ development",
        "ar": "التطوير بلغتَي Python وC++"
      }
    ],
    "toolkit": [
      "Python",
      "C++",
      "Scikit-learn",
      "Pandas",
      "NumPy",
      "Kali Linux",
      "Linux",
      "AWS",
      "Docker",
      "Git",
      "GitHub",
      "VirtualBox"
    ],
    "photo": "/images/team/omar-khalifa.webp",
    "highlights": [
      {
        "title": {
          "en": "MediPredict",
          "ar": "MediPredict"
        },
        "description": {
          "en": "Led the team behind an AI system that predicts the risk of kidney disease, heart disease and diabetes.",
          "ar": "قاد الفريق الذي يقف وراء نظام ذكاء اصطناعي يتنبأ بخطر الإصابة بأمراض الكلى والقلب والسكري."
        }
      }
    ],
    "links": {
      "linkedin": "https://www.linkedin.com/in/omar-abdulaziz-a092b8373",
      "github": "https://github.com/omar-alhelaly",
      "tryhackme": "https://tryhackme.com/p/omaralhelaly",
      "facebook": "https://www.facebook.com/share/19tFVsuFM1/",
      "tiktok": "https://www.tiktok.com/@omar_zezo3",
      "instagram": "https://www.instagram.com/moctaep"
    },
    "customLinks": [],
    "photoAlt": "/images/team/omar-khalifa-alt.webp",
    "contactFor": {
      "en": "Security and cloud questions",
      "ar": "أسئلة الأمن والحوسبة السحابية"
    }
  },
  {
    "slug": "mohamed-wahid",
    "name": {
      "en": "Mohamed Wahid",
      "ar": "محمد وحيد"
    },
    "role": {
      "en": "Co-Founder · Web Developer Lead – SCAR Group",
      "ar": "شريك مؤسس · قائد تطوير الويب – SCAR Group"
    },
    "tagline": {
      "en": "Front-end developer building modern, responsive and user-friendly web experiences.",
      "ar": "مطوّر واجهات أمامية يبني تجارب ويب حديثة ومتجاوبة وسهلة الاستخدام."
    },
    "background": {
      "en": "A web developer building fast, modern and fully responsive web platforms from concept to launch, combining strong engineering with a sharp eye for UI/UX.",
      "ar": "مطوّر ويب يبني منصات ويب سريعة وحديثة ومتجاوبة بالكامل من الفكرة إلى الإطلاق، يجمع بين هندسة قوية وعين دقيقة لتصميم الواجهات وتجربة المستخدم."
    },
    "contribution": {
      "en": "Leads the design and development of all SCAR Drone websites and is responsible for their maintenance, updates and continuous improvement.",
      "ar": "يقود تصميم مواقع SCAR Drone كلها وتطويرها، وهو مسؤول عن صيانتها وتحديثها وتحسينها المستمر."
    },
    "focus": [
      {
        "en": "Front-end development",
        "ar": "تطوير الواجهات الأمامية"
      },
      {
        "en": "React development",
        "ar": "التطوير بـ React"
      },
      {
        "en": "Responsive web design",
        "ar": "تصميم الويب المتجاوب"
      },
      {
        "en": "UI/UX design",
        "ar": "تصميم الواجهات وتجربة المستخدم"
      }
    ],
    "toolkit": [
      "HTML5",
      "CSS3",
      "JavaScript",
      "TypeScript",
      "React",
      "Next.js",
      "Tailwind CSS",
      "GSAP",
      "Three.js",
      "React Three Fiber",
      "Framer Motion",
      "Git",
      "Figma",
      "pnpm"
    ],
    "photo": "/images/team/mohamed-wahid.webp",
    "highlights": [],
    "links": {
      "portfolio": "https://medocode-templates.vercel.app/",
      "linkedin": "https://www.linkedin.com/in/mohamed-wahid-11469a3b8",
      "github": "https://github.com/MohamedWahid777",
      "whatsapp": "201063841779",
      "facebook": "https://www.facebook.com/share/1JB9o1RnkA/"
    },
    "customLinks": [],
    "photoAlt": "/images/team/mohamed-wahid-alt.webp",
    "contactFor": {
      "en": "This website",
      "ar": "هذا الموقع"
    }
  },
  {
    "slug": "ahmed-ashraf",
    "name": {
      "en": "Ahmed Ashraf Hamdan",
      "ar": "أحمد أشرف حمدان"
    },
    "role": {
      "en": "Python Developer & Cybersecurity Contributor",
      "ar": "مطوّر Python ومساهم في الأمن السيبراني"
    },
    "tagline": {
      "en": "Python developer interested in cybersecurity, machine learning and computer vision, building intelligent, secure and reliable systems.",
      "ar": "مطوّر Python مهتم بالأمن السيبراني وتعلّم الآلة والرؤية الحاسوبية، يبني أنظمة ذكية وآمنة وموثوقة."
    },
    "background": {
      "en": "A Python developer focused on Python development and cybersecurity, experienced in writing Python scripts and familiar with programming fundamentals, Linux environments and cybersecurity concepts.",
      "ar": "مطوّر Python يركّز على التطوير بلغة Python والأمن السيبراني، وله خبرة في كتابة سكربتات Python، ويعرف أساسيات البرمجة وبيئات Linux ومفاهيم الأمن السيبراني."
    },
    "contribution": {
      "en": "Contributes to Python development and to developing and testing the platform's security capabilities as part of the SCAR Drone team.",
      "ar": "يساهم في التطوير بلغة Python وفي تطوير واختبار القدرات الأمنية للمنصة ضمن فريق SCAR Drone."
    },
    "focus": [
      {
        "en": "Python development",
        "ar": "التطوير بلغة Python"
      },
      {
        "en": "Cybersecurity",
        "ar": "الأمن السيبراني"
      },
      {
        "en": "Machine learning",
        "ar": "تعلّم الآلة"
      },
      {
        "en": "Computer vision",
        "ar": "الرؤية الحاسوبية"
      },
      {
        "en": "Linux",
        "ar": "Linux"
      }
    ],
    "toolkit": [
      "Python",
      "C++",
      "OpenCV",
      "PyTorch",
      "NumPy",
      "Linux",
      "Git",
      "GitHub",
      "VS Code"
    ],
    "photo": "/images/team/ahmed-ashraf.webp",
    "highlights": [],
    "links": {
      "linkedin": "https://www.linkedin.com/in/ahmed-ashraf-94355a357",
      "github": "https://github.com/Ahmed-Ashraf-2006"
    },
    "customLinks": [],
    "photoAlt": "/images/team/ahmed-ashraf-alt.webp"
  },
  {
    "slug": "menna-emad",
    "name": {
      "en": "Menna Allah Emad Abd ElAziz Elshahed",
      "ar": "منة الله عماد عبد العزيز الشاهد"
    },
    "role": {
      "en": "Python Developer",
      "ar": "مطوّرة Python"
    },
    "tagline": {
      "en": "Computer science and AI student at Sphinx University, cybersecurity enthusiast and Python developer.",
      "ar": "طالبة علوم الحاسب والذكاء الاصطناعي بجامعة سفنكس، مهتمة بالأمن السيبراني ومطوّرة Python."
    },
    "background": {
      "en": "A Python developer specialising in cybersecurity, with a strong interest in software development and network security — focused on Python programming, automation scripts and practical software solutions.",
      "ar": "مطوّرة Python متخصصة في الأمن السيبراني، مهتمة بتطوير البرمجيات وأمن الشبكات، وتركّز على البرمجة بلغة Python وسكربتات الأتمتة والحلول البرمجية العملية."
    },
    "contribution": {
      "en": "Develops Python scripts for SCAR's software components, supporting the system's functionality.",
      "ar": "تطوّر سكربتات Python لمكوّنات برمجيات SCAR، دعمًا لوظائف النظام."
    },
    "focus": [
      {
        "en": "Cybersecurity",
        "ar": "الأمن السيبراني"
      },
      {
        "en": "Networking",
        "ar": "الشبكات"
      },
      {
        "en": "SOC & blue team",
        "ar": "مراكز العمليات الأمنية والفريق الأزرق"
      },
      {
        "en": "Python scripting",
        "ar": "كتابة سكربتات Python"
      },
      {
        "en": "AI & machine learning",
        "ar": "الذكاء الاصطناعي وتعلّم الآلة"
      }
    ],
    "toolkit": [
      "Python"
    ],
    "photo": "/images/team/menna-emad.webp",
    "highlights": [
      {
        "title": {
          "en": "MedPredict",
          "ar": "MedPredict"
        },
        "description": {
          "en": "A machine-learning platform that predicts the risk of diabetes, heart disease and kidney disease.",
          "ar": "منصة تعلّم آلة تتنبأ بخطر الإصابة بالسكري وأمراض القلب والكلى."
        },
        "url": "https://medipredict.pages.dev/"
      }
    ],
    "links": {
      "linkedin": "https://www.linkedin.com/in/menna-allah-emad-1712963b3/",
      "tiktok": "https://www.tiktok.com/@mennaelshahed4"
    },
    "customLinks": [],
    "photoAlt": "/images/team/menna-emad-alt.webp"
  },
  {
    "slug": "mohamed-mostafa",
    "name": {
      "en": "Mohamed Mostafa Korym",
      "ar": "محمد مصطفى كريم"
    },
    "role": {
      "en": "AI Engineer · AI Automation",
      "ar": "مهندس ذكاء اصطناعي · أتمتة بالذكاء الاصطناعي"
    },
    "tagline": {
      "en": "AI engineer specialising in AI automation, building workflows with Python and n8n.",
      "ar": "مهندس ذكاء اصطناعي متخصص في الأتمتة بالذكاء الاصطناعي، يبني مسارات عمل باستخدام Python وn8n."
    },
    "background": {
      "en": "Focused on artificial intelligence and automation, with a technical background in Python and C++ — interested in intelligent automation, streamlining processes and integrating AI to build efficient, scalable systems.",
      "ar": "يركّز على الذكاء الاصطناعي والأتمتة، بخلفية تقنية في Python وC++، ويهتم بالأتمتة الذكية وتبسيط العمليات ودمج الذكاء الاصطناعي لبناء أنظمة فعّالة وقابلة للتوسّع."
    },
    "contribution": {
      "en": "Responsible for SCAR Drone's AI and automation domain: developing AI-driven automation, integrating intelligent systems and improving the platform's efficiency through automation.",
      "ar": "مسؤول عن مجال الذكاء الاصطناعي والأتمتة في SCAR Drone: تطوير الأتمتة القائمة على الذكاء الاصطناعي، ودمج الأنظمة الذكية، ورفع كفاءة المنصة بالأتمتة."
    },
    "focus": [
      {
        "en": "AI automation",
        "ar": "الأتمتة بالذكاء الاصطناعي"
      },
      {
        "en": "Python development",
        "ar": "التطوير بلغة Python"
      },
      {
        "en": "Computer networking",
        "ar": "شبكات الحاسب"
      }
    ],
    "toolkit": [
      "Python",
      "n8n"
    ],
    "photo": "/images/team/mohamed-mostafa.webp",
    "highlights": [],
    "links": {
      "linkedin": "https://www.linkedin.com/in/mohamed-mostafa-5a4a85424"
    },
    "customLinks": [],
    "photoAlt": "/images/team/mohamed-mostafa-alt.webp"
  },
  {
    "slug": "menna-ahmed",
    "name": {
      "en": "Menna Allah Ahmed Abdelhmeid",
      "ar": "منه الله أحمد عبد الحميد"
    },
    "role": {
      "en": "AI & Automation Engineer",
      "ar": "مهندسة ذكاء اصطناعي وأتمتة"
    },
    "tagline": {
      "en": "AI and automation enthusiast, developing intelligent solutions and automating processes to solve real-world problems.",
      "ar": "مهتمة بالذكاء الاصطناعي والأتمتة، تطوّر حلولًا ذكية وتؤتمت العمليات لحلّ مشكلات واقعية."
    },
    "background": {
      "en": "Specialised in artificial intelligence, with a strong interest in intelligent automation, AI-driven systems and cybersecurity — focused on automated solutions, intelligent agents and efficient workflows.",
      "ar": "متخصصة في الذكاء الاصطناعي، مهتمة بالأتمتة الذكية والأنظمة القائمة على الذكاء الاصطناعي والأمن السيبراني، وتركّز على الحلول المؤتمتة والوكلاء الأذكياء ومسارات العمل الفعّالة."
    },
    "contribution": {
      "en": "Responsible for SCAR's automation: designing and implementing automated workflows, integrating intelligent agents, and automating the monitoring tasks that support the drone's cybersecurity operations.",
      "ar": "مسؤولة عن الأتمتة في SCAR: تصميم مسارات العمل المؤتمتة وتنفيذها، ودمج الوكلاء الأذكياء، وأتمتة مهام الرصد التي تدعم عمليات الأمن السيبراني للدرون."
    },
    "focus": [
      {
        "en": "Artificial intelligence",
        "ar": "الذكاء الاصطناعي"
      },
      {
        "en": "Automation",
        "ar": "الأتمتة"
      },
      {
        "en": "Machine learning",
        "ar": "تعلّم الآلة"
      },
      {
        "en": "Python development",
        "ar": "التطوير بلغة Python"
      },
      {
        "en": "AI solutions",
        "ar": "حلول الذكاء الاصطناعي"
      }
    ],
    "toolkit": [
      "Python"
    ],
    "photo": "/images/team/menna-ahmed.webp",
    "highlights": [],
    "links": {
      "linkedin": "https://www.linkedin.com/in/menna-ahmed17575a3a9"
    },
    "customLinks": [],
    "photoAlt": "/images/team/menna-ahmed-alt.webp"
  },
  {
    "slug": "alzhraa-adel",
    "name": {
      "en": "Alzhraa Adel Abdalhakam",
      "ar": "الزهراء عادل عبدالحكم"
    },
    "role": {
      "en": "Co-Founder · AI Engineer & Operations",
      "ar": "شريكة مؤسسة · مهندسة ذكاء اصطناعي وعمليات"
    },
    "tagline": {
      "en": "AI developer, technical instructor and co-founder of SCAR Drone.",
      "ar": "مطوّرة ذكاء اصطناعي ومدرّبة تقنية وشريكة مؤسسة في SCAR Drone."
    },
    "background": {
      "en": "An AI engineer focused on machine learning, NLP and Python development, experienced with data analysis, FastAPI-based APIs, Linux fundamentals and cybersecurity concepts — and the one who keeps the team’s documentation and records organised.",
      "ar": "مهندسة ذكاء اصطناعي تركّز على تعلّم الآلة ومعالجة اللغات الطبيعية والتطوير بلغة Python، ولها خبرة في تحليل البيانات وواجهات FastAPI وأساسيات Linux ومفاهيم الأمن السيبراني — كما تتولّى تنظيم وثائق الفريق وسجلاته."
    },
    "contribution": {
      "en": "Develops the Python scripts behind the software, prepares and maintains the company's documentation and administrative paperwork, and manages human resources.",
      "ar": "تطوّر سكربتات Python التي تقوم عليها البرمجيات، وتُعدّ وثائق الشركة وأوراقها الإدارية وتتابع تحديثها، وتدير الموارد البشرية."
    },
    "focus": [
      {
        "en": "Artificial intelligence",
        "ar": "الذكاء الاصطناعي"
      },
      {
        "en": "Machine learning",
        "ar": "تعلّم الآلة"
      },
      {
        "en": "Computer vision",
        "ar": "الرؤية الحاسوبية"
      },
      {
        "en": "Agent-based systems",
        "ar": "الأنظمة القائمة على الوكلاء"
      },
      {
        "en": "Cybersecurity",
        "ar": "الأمن السيبراني"
      }
    ],
    "toolkit": [
      "Python",
      "C++",
      "SQL",
      "HTML",
      "CSS",
      "PyTorch",
      "Scikit-learn",
      "Pandas",
      "NumPy",
      "OpenCV",
      "FastAPI",
      "Git",
      "GitHub"
    ],
    "photo": "/images/team/alzhraa-adel.webp",
    "highlights": [],
    "links": {
      "behance": "https://www.behance.net/alzhraaadel2",
      "linkedin": "https://www.linkedin.com/in/alzhraa-adel-60a38136a"
    },
    "customLinks": [],
    "photoAlt": "/images/team/alzhraa-adel-alt.webp",
    "contactFor": {
      "en": "Documents, paperwork and HR",
      "ar": "الوثائق والأوراق الرسمية والموارد البشرية"
    }
  },
  {
    "slug": "manar-wahid",
    "name": {
      "en": "Manar Wahid Kamel",
      "ar": "منار وحيد كامل"
    },
    "role": {
      "en": "Cybersecurity & Python Developer",
      "ar": "مطوّرة Python وأمن سيبراني"
    },
    "tagline": {
      "en": "Builds security-log analysis tools that detect threats like brute-force attacks and compromised logins.",
      "ar": "تبني أدوات لتحليل سجلات الأمان تكشف تهديدات مثل هجمات التخمين وتسجيلات الدخول المخترقة."
    },
    "background": {
      "en": "A cybersecurity and Python developer who builds security-log analysis tools that detect threats like brute-force attacks and compromised logins, turning raw events into clear, actionable insights — passionate about security automation.",
      "ar": "مطوّرة Python وأمن سيبراني تبني أدوات لتحليل سجلات الأمان تكشف تهديدات مثل هجمات التخمين وتسجيلات الدخول المخترقة، وتحوّل الأحداث الخام إلى رؤى واضحة قابلة للتنفيذ — وشغوفة بأتمتة الأمن."
    },
    "contribution": {
      "en": "Cybersecurity and Python developer in the Cloud & Cybersecurity workstream. Builds Python tools that analyse security logs and detect brute-force attacks and compromised logins, connected them to the SCAR backend and tested them end to end — all 32 automated tests passing — following clean engineering practice: feature branches, pull requests, code review and no secrets in code.",
      "ar": "مطوّرة Python وأمن سيبراني في مسار السحابة والأمن السيبراني. تبني أدوات Python تحلّل سجلات الأمان وتكشف هجمات التخمين وتسجيلات الدخول المخترقة، وربطتها بالـ backend الخاص بـ SCAR واختبرتها من البداية للنهاية — وكل الاختبارات الآلية الـ 32 ناجحة — مع ممارسات هندسية نظيفة: فروع للميزات وطلبات دمج ومراجعة للكود وبلا أسرار داخل الكود."
    },
    "focus": [
      {
        "en": "Security log analysis",
        "ar": "تحليل سجلات الأمان"
      },
      {
        "en": "Threat detection",
        "ar": "كشف التهديدات"
      },
      {
        "en": "Python development",
        "ar": "التطوير بلغة Python"
      },
      {
        "en": "Security automation",
        "ar": "أتمتة الأمن"
      }
    ],
    "toolkit": [
      "Jupyter Notebook",
      "Google Colab",
      "Visual Studio Code",
      "Visual Studio",
      "PyCharm",
      "GitHub"
    ],
    "photo": "/images/team/manar-wahid.webp",
    "highlights": [],
    "links": {
      "linkedin": "https://www.linkedin.com/in/manar-wahid-07300636b",
      "github": "manar-2026",
      "facebook": "https://www.facebook.com/share/14is7YbcHL6/"
    },
    "customLinks": [
      {
        "label": {
          "en": "WhatsApp",
          "ar": "WhatsApp"
        },
        "url": "https://wa.me/qr/I3PKVTLDJV4LB1"
      }
    ],
    "photoAlt": "/images/team/manar-wahid-alt.webp"
  },
  {
    "slug": "abdallah-saed",
    "name": {
      "en": "Abdallah Saed",
      "ar": "عبدالله سعيد"
    },
    "role": {
      "en": "Cybersecurity Lead · SOC & Penetration Testing",
      "ar": "مسؤول الأمن السيبراني · SOC واختبار الاختراق"
    },
    "tagline": {
      "en": "Keeps SCAR secure — monitoring threats, testing for weaknesses and investigating incidents.",
      "ar": "يحافظ على أمان SCAR — يراقب التهديدات، ويختبر نقاط الضعف، ويحقّق في الحوادث."
    },
    "background": {
      "en": "A cybersecurity specialist focused on SOC analysis, penetration testing and digital forensics — identifying security threats, analysing vulnerabilities and investigating cyber incidents to protect systems and networks.",
      "ar": "متخصص في الأمن السيبراني يركّز على تحليل SOC واختبار الاختراق والتحليل الجنائي الرقمي — يكتشف التهديدات الأمنية، ويحلّل الثغرات، ويحقّق في الحوادث السيبرانية لحماية الأنظمة والشبكات."
    },
    "contribution": {
      "en": "Responsible for SCAR's security: monitors and analyses security events across the platform the way a SOC does, runs penetration tests on SCAR's software, APIs and interfaces to find weaknesses before attackers do, and leads the digital-forensics investigation if an incident ever happens.",
      "ar": "مسؤول عن أمان SCAR: يراقب أحداث الأمان على المنصة ويحلّلها كما يفعل مركز عمليات الأمن (SOC)، ويُجري اختبارات اختراق على برمجيات SCAR وواجهاتها البرمجية (APIs) وواجهات الاستخدام ليكتشف نقاط الضعف قبل المهاجمين، ويقود التحقيق الجنائي الرقمي إذا وقعت أي حادثة."
    },
    "focus": [
      {
        "en": "SOC analysis",
        "ar": "تحليل SOC"
      },
      {
        "en": "Penetration testing",
        "ar": "اختبار الاختراق"
      },
      {
        "en": "Digital forensics",
        "ar": "التحليل الجنائي الرقمي"
      },
      {
        "en": "Threat detection",
        "ar": "كشف التهديدات"
      },
      {
        "en": "Incident investigation",
        "ar": "التحقيق في الحوادث"
      }
    ],
    "toolkit": [],
    "photo": "/images/team/abdallah-saed.webp",
    "highlights": [],
    "links": {
      "whatsapp": "201112690758",
      "facebook": "https://www.facebook.com/share/19DFR2B8d7/",
      "instagram": "https://www.instagram.com/abdallah_saed_25",
      "tryhackme": "https://tryhackme.com/p/eng.abdallah.sae"
    },
    "customLinks": [],
    "photoAlt": "/images/team/abdallah-saed-alt.webp"
  }
];
export const team: TeamMember[] = isolateArabic(rawTeam);

export function getMember(slug: string): TeamMember | undefined {
  return team.find((member) => member.slug === slug);
}
