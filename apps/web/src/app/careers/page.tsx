import { CareersPage, careersMetadata } from "@/components/public/pages/simple-pages";

export const metadata = careersMetadata("en");

export default function Page() {
  return <CareersPage locale="en" />;
}
