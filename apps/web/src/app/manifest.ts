import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SCAR GROUP",
    short_name: "SCAR",
    description: "Technology. Creativity. Intelligence.",
    start_url: "/",
    display: "standalone",
    background_color: "#080b0d",
    theme_color: "#39ff14",
  };
}
