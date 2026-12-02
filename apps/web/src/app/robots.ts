import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/os/", "/portal/", "/api/"],
    },
    sitemap: "https://scar-group.com/sitemap.xml",
  };
}
