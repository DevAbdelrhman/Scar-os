import type { Metadata } from "next";
import { PublicProjectsPage } from "@/components/public-site";

export const metadata: Metadata = { title: "Projects", description: "Published SCAR GROUP case studies and project stories." };
export default function ProjectsPage() { return <PublicProjectsPage />; }
