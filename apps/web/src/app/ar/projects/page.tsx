import { ProjectsPage, projectsMetadata } from "@/components/public/pages/projects-page";

export const metadata = projectsMetadata("ar");

export default function Page() {
  return <ProjectsPage locale="ar" />;
}
