import type { Metadata } from "next";
import { Alexandria, Geist_Mono } from "next/font/google";
import "@fontsource-variable/sora";
import "./globals.css";

// Public-site faces (decision 3): Alexandria for Arabic, Geist Mono for indices and micro-labels.
// Exposed as CSS variables only; they are applied under `.public-site`, so the dashboard keeps Sora.
const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-alexandria",
  display: "swap",
  preload: false,
});
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://scar-group.com"),
  title: {
    default: "SCAR GROUP — Technology. Creativity. Intelligence.",
    template: "%s — SCAR GROUP",
  },
  description:
    "SCAR GROUP builds technology, digital products, creative brands, AI solutions, and secure cloud systems for ambitious organizations.",
  keywords: [
    "SCAR GROUP",
    "technology agency",
    "software development",
    "artificial intelligence",
    "digital agency",
    "cybersecurity",
  ],
  applicationName: "SCAR GROUP",
  category: "technology",
  authors: [{ name: "SCAR GROUP" }],
  creator: "SCAR GROUP",
  publisher: "SCAR GROUP",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "SCAR GROUP",
    title: "SCAR GROUP — Technology. Creativity. Intelligence.",
    description:
      "Technology, creativity, and intelligence connected in one group.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SCAR GROUP — Technology. Creativity. Intelligence.",
    description:
      "Technology, creativity, and intelligence connected in one group.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

// Before paint: OS display preferences apply only on /os and /portal (decision 2). Public pages take
// lang/dir from the path: /ar/... is Arabic, everything else English.
const headScript = `(function(){try{var d=document.documentElement,p=location.pathname;if(/^\\/(os|portal)(\\/|$)/.test(p)){var s=JSON.parse(localStorage.getItem("scar-os-preferences")||"{}");if(s.density)d.dataset.density=s.density;if(s.motion)d.dataset.motion=s.motion;if(s.contrast)d.dataset.contrast=s.contrast;if(s.language){d.lang=s.language;d.dir=s.language==="ar"?"rtl":"ltr"}}else{var a=p==="/ar"||p.indexOf("/ar/")===0;d.lang=a?"ar":"en";d.dir=a?"rtl":"ltr"}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      dir="ltr"
      data-scroll-behavior="smooth"
      className={`${alexandria.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
