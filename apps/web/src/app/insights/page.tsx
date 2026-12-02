import type { Metadata } from "next";
import { PublicInsightsPage } from "@/components/public-site";

export const metadata: Metadata = { title: "Insights", description: "Ideas from across SCAR GROUP's technology and creative disciplines." };
export default function InsightsPage() { return <PublicInsightsPage />; }
