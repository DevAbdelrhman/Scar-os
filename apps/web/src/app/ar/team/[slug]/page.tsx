import { TeamMemberPage, teamMemberMetadata } from "@/components/public/pages/team-member-page";
import { team } from "@/content/team";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return team.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return teamMemberMetadata("ar", slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <TeamMemberPage locale="ar" slug={slug} />;
}
