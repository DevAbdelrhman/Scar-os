import { CaseStudyPage, caseStudyMetadata } from "@/components/public/pages/case-study-page";
import { staticCaseStudies } from "@/content/case-studies";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return staticCaseStudies.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return caseStudyMetadata("en", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <CaseStudyPage locale="en" slug={slug} />;
}
