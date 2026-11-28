"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "./logo";
import { dashboardEnabled } from "@/lib/flags";

const links = [
  { href: "/#product", label: "Product" },
  { href: "/#how", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? "border-b border-line bg-ink/80 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="RealtyHQ home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-mist transition-colors hover:text-white">
              {l.label}
            </Link>
          ))}
        </div>
        <div className="hidden items-center gap-3 md:flex">
          {dashboardEnabled && (
            <Link href="/login" className="rounded-full px-4 py-2 text-sm text-mist transition-colors hover:text-white">
              Log in
            </Link>
          )}
          <Link
            href="/#join"
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-violet-100"
          >
            Get early access
          </Link>
        </div>
        <button
          className="grid h-10 w-10 place-items-center rounded-full text-white md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-3 w-5">
            <span className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
          </span>
        </button>
      </nav>
      <div className={`overflow-hidden transition-[max-height] duration-500 md:hidden ${open ? "max-h-96" : "max-h-0"}`}>
        <div className="flex flex-col gap-1 px-5 pb-6">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-base text-mist hover:bg-white/5 hover:text-white">
              {l.label}
            </Link>
          ))}
          <div className={`mt-3 grid gap-3 ${dashboardEnabled ? "grid-cols-2" : "grid-cols-1"}`}>
            {dashboardEnabled && <Link href="/login" className="rounded-full border border-line py-3 text-center text-sm text-white">Log in</Link>}
            <Link href="/#join" className="rounded-full bg-white py-3 text-center text-sm font-medium text-ink">Get early access</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
