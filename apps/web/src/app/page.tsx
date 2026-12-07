import { HomePage, homeMetadata } from "@/components/public/pages/home-page";

export const metadata = homeMetadata("en");

export default function Page() {
  return <HomePage locale="en" />;
}
