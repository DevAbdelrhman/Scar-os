import type { Metadata } from "next";
import { PublicCaseStudyPage } from "@/components/public-site";

export const metadata: Metadata = { title: "Project" };
export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PublicCaseStudyPage slug={slug} />;
}
