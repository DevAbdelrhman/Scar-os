import type { Metadata } from "next";
import { PublicAboutPage } from "@/components/public-site";

export const metadata: Metadata = { title: "About", description: "Meet SCAR GROUP and the connected disciplines behind our work." };
export default function AboutPage() { return <PublicAboutPage />; }
