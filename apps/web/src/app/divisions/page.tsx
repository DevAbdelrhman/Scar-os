import { DivisionsPage, divisionsMetadata } from "@/components/public/pages/divisions-page";

export const metadata = divisionsMetadata("en");

export default function Page() {
  return <DivisionsPage locale="en" />;
}
