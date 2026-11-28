"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/app", label: "Today", icon: "M4 12h4l2-6 4 12 2-6h4" },
  { href: "/app/leads", label: "Clients", icon: "M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a4 4 0 0 0-3-3.9M15 4.1a3 3 0 0 1 0 5.8" },
  { href: "/app/invest", label: "Invest", icon: "M3 11l9-7 9 7M5 10v10h14V10M12 17v-5M10.5 13.2c0-.7.7-1.2 1.5-1.2s1.5.4 1.5 1-.7.9-1.5 1-1.5.4-1.5 1 .7 1 1.5 1 1.5-.5 1.5-1.2" },
  { href: "/app/deals", label: "Deals", icon: "M4 7h16v12H4zM9 7V5h6v2M4 12h16" },
  { href: "/app/inbox", label: "Approvals", icon: "M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5" },
  { href: "/app/settings", label: "Settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12l2-1-2-4-2 .5-1.5-1L15 4h-6l-.5 2.5-1.5 1L5 7 3 11l2 1v0l-2 1 2 4 2-.5 1.5 1L9 20h6l.5-2.5 1.5-1 2 .5 2-4z" },
];

function isActive(path: string, href: string) {
  return href === "/app" ? path === "/app" : path.startsWith(href);
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((it) => {
        const active = isActive(path, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              active ? "bg-white/[0.07] text-white" : "text-mist hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            <span className={active ? "text-violet-300" : ""}><Icon d={it.icon} /></span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="grid grid-cols-6">
        {items.map((it) => {
          const active = isActive(path, it.href);
          return (
            <Link key={it.href} href={it.href} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${active ? "text-white" : "text-fog"}`}>
              <span className={active ? "text-violet-300" : ""}><Icon d={it.icon} /></span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
