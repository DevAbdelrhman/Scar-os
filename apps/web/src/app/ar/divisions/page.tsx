import { DivisionsPage, divisionsMetadata } from "@/components/public/pages/divisions-page";

export const metadata = divisionsMetadata("ar");

export default function Page() {
  return <DivisionsPage locale="ar" />;
}
