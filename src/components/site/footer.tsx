import Link from "next/link";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-fog">Your AI employee for real estate.</p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-mist">
          <Link href="/#pricing" className="hover:text-white">Pricing</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/fair-housing" className="hover:text-white">Fair Housing</Link>
          <Link href="/get-licensed" className="hover:text-white">Get licensed</Link>
          <Link href="/login" className="hover:text-white">Log in</Link>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 pb-10 text-xs text-fog sm:px-8">
        © 2026 RealtyHQ. RealtyHQ is a productivity tool and does not provide legal, tax or financial advice.
      </div>
    </footer>
  );
}
