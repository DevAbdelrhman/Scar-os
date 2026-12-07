import { AboutPage, aboutMetadata } from "@/components/public/pages/about-page";

export const metadata = aboutMetadata("ar");

export default function Page() {
  return <AboutPage locale="ar" />;
}
