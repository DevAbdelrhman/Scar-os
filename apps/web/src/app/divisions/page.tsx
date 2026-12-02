import type { Metadata } from "next";
import { PublicDivisionsPage } from "@/components/public-site";

export const metadata: Metadata = { title: "Divisions", description: "Eight connected technology and creative disciplines from SCAR GROUP." };
export default function DivisionsPage() { return <PublicDivisionsPage />; }
