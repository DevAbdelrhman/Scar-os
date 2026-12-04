import { ContactPage, contactMetadata } from "@/components/public/pages/simple-pages";

export const metadata = contactMetadata("ar");

export default function Page() {
  return <ContactPage locale="ar" />;
}
