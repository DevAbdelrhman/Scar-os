import { PrivacyPage, privacyMetadata } from "@/components/public/pages/simple-pages";

export const metadata = privacyMetadata("en");

export default function Page() {
  return <PrivacyPage locale="en" />;
}
