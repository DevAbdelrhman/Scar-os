import type { Metadata } from "next";
import { CareerApplicationForm } from "@/components/career-application-form";

export const metadata: Metadata = {
  title: "Careers",
  description: "Apply to join SCAR GROUP's technology, creative, and operations teams.",
};

export default function CareersPage() {
  return <CareerApplicationForm />;
}
