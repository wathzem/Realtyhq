import Link from "next/link";
import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-xl border border-line bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-fog outline-none transition focus:border-violet-400/60 focus:bg-white/[0.05]";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-violet-100 disabled:opacity-60";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-white transition hover:bg-white/5 disabled:opacity-60";

export function PageHeader({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-4xl leading-tight text-white">{title}</h1>
        {sub && <p className="mt-1.5 text-sm text-mist">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-panel p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function Empty({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-line p-10 text-center">
      <p className="text-white">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-mist">{body}</p>
      {href && cta && (
        <Link href={href} className={`${btnPrimary} mt-5`}>
          {cta}
        </Link>
      )}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-mist">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-fog">{hint}</span>}
    </label>
  );
}

export const STAGE_LABEL: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  active: "Active",
  under_contract: "Under contract",
  closed: "Closed",
  nurture: "Nurture",
  lost: "Lost",
};

export const TYPE_LABEL: Record<string, string> = {
  buyer: "Buyer",
  seller: "Seller",
  both: "Buyer & seller",
  past_client: "Past client",
  sphere: "Sphere",
  vendor: "Vendor",
  other: "Other",
};

export function relDays(d: Date | null, now = new Date()): string {
  if (!d) return "never";
  const days = Math.round((d.getTime() - now.getTime()) / 864e5);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

export function money(n: number | null | undefined) {
  if (n == null) return "—";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}
