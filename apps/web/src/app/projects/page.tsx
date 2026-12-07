import { ProjectsPage, projectsMetadata } from "@/components/public/pages/projects-page";

export const metadata = projectsMetadata("en");

export default function Page() {
  return <ProjectsPage locale="en" />;
}
