import Link from "next/link";
import { ScarLogo } from "@/components/scar-logo";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <Link href="/" aria-label="SCAR GROUP home">
        <ScarLogo />
      </Link>
      <div>
        <span>404</span>
        <h1>This page is not available.</h1>
        <p>The address may have changed or the page may no longer be published.</p>
        <Link className="button-dark" href="/">
          Return home
        </Link>
      </div>
    </main>
  );
}
