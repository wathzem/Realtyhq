import Link from "next/link";
import { Logo } from "@/components/site/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-16">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_50%_at_50%_0%,rgba(91,33,182,0.35),transparent_75%)]" />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-10 flex justify-center" aria-label="RealtyHQ home">
          <Logo />
        </Link>
        <div className="animate-rise rounded-[28px] border border-line bg-panel/90 p-7 backdrop-blur sm:p-8">{children}</div>
        <p className="mt-6 text-center text-xs text-fog">
          By continuing you agree to our <Link href="/terms" className="underline">Terms</Link> and{" "}
          <Link href="/privacy" className="underline">Privacy policy</Link>.
        </p>
      </div>
    </main>
  );
}
