import type { Metadata } from "next";
import "@fontsource-variable/sora";
import "./globals.css";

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
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "SCAR GROUP",
    title: "SCAR GROUP — Technology. Creativity. Intelligence.",
    description:
      "Technology, creativity, and intelligence connected in one group.",
    url: "/",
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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=JSON.parse(localStorage.getItem("scar-os-preferences")||"{}");var d=document.documentElement;if(p.density)d.dataset.density=p.density;if(p.motion)d.dataset.motion=p.motion;if(p.contrast)d.dataset.contrast=p.contrast;if(p.language){d.lang=p.language;d.dir=p.language=== "ar"?"rtl":"ltr"}}catch(e){}})();`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
