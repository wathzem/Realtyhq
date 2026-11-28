import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/site/logo";
import { getUser } from "@/lib/server/auth";
import { logout } from "../(auth)/actions";
import { SideNav, BottomNav } from "./nav";

export const instant = false;

function daysUntil(d: Date | null) {
  return d ? Math.max(0, Math.ceil((d.getTime() - Date.now()) / 864e5)) : null;
}

async function UserBadge() {
  const user = await getUser();
  if (!user) return null;
  const trialDays = daysUntil(user.trialEndsAt);
  return (
    <div className="space-y-3">
      {user.plan === "trial" && trialDays !== null && (
        <Link href="/app/settings#billing" className="block rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] p-3 text-xs text-violet-200">
          {trialDays} days left in your trial
        </Link>
      )}
      <div className="flex items-center gap-3 px-1">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-500/20 text-xs font-medium text-violet-200">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-white">{user.name}</p>
          <p className="truncate text-xs text-fog">{user.email}</p>
        </div>
        <form action={logout}>
          <button className="rounded-lg px-2 py-1 text-xs text-fog hover:text-white" title="Log out">Log out</button>
        </form>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between border-r border-line bg-panel/50 p-4 md:flex">
        <div>
          <Link href="/app" className="mb-8 flex items-center gap-2.5 px-2 pt-1">
            <LogoMark className="h-7 w-7" />
            <span className="font-semibold tracking-tight text-white">Realty<span className="text-violet-300">HQ</span></span>
          </Link>
          <SideNav />
        </div>
        <Suspense fallback={<div className="h-12" />}>
          <UserBadge />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-ink/85 px-5 backdrop-blur-xl md:hidden">
          <Link href="/app" className="flex items-center gap-2">
            <LogoMark className="h-7 w-7" />
            <span className="font-semibold text-white">Realty<span className="text-violet-300">HQ</span></span>
          </Link>
          <form action={logout}>
            <button className="text-xs text-fog">Log out</button>
          </form>
        </header>
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 md:py-10">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
