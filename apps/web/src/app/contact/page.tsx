import { ContactPage, contactMetadata } from "@/components/public/pages/simple-pages";

export const metadata = contactMetadata("en");

export default function Page() {
  return <ContactPage locale="en" />;
}
