import { InsightsPage, insightsMetadata } from "@/components/public/pages/simple-pages";

export const metadata = insightsMetadata("en");

export default function Page() {
  return <InsightsPage locale="en" />;
}
