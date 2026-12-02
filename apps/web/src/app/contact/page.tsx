import type { Metadata } from "next";
import { PublicContactPage } from "@/components/public-site";

export const metadata: Metadata = { title: "Contact", description: "Start a conversation with SCAR GROUP about your next project." };
export default function ContactPage() { return <PublicContactPage />; }
