import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { rentcastEnabled, rentcastUsage } from "@/lib/server/rentcast";
import { DEAL_SOURCES, sourceLabel } from "@/lib/investing/sources";
import { Card, Empty, PageHeader, btnPrimary, money } from "@/components/app/ui";
import { ListingFinder } from "./finder";

const GRADE: Record<string, { label: string; cls: string; rank: number }> = {
  strong: { label: "Worth a closer look", cls: "bg-emerald-500/15 text-emerald-200", rank: 0 },
  maybe: { label: "Maybe", cls: "bg-amber-500/15 text-amber-200", rank: 1 },
  pass: { label: "Numbers don't work", cls: "bg-rose-500/15 text-rose-200", rank: 2 },
  incomplete: { label: "Needs info", cls: "bg-white/[0.06] text-mist", rank: 3 },
};

export default async function Invest() {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.propertyAnalyses)
    .where(eq(schema.propertyAnalyses.userId, user.id))
    .orderBy(desc(schema.propertyAnalyses.updatedAt))
    .limit(200);
  rows.sort((a, b) => (GRADE[a.grade]?.rank ?? 9) - (GRADE[b.grade]?.rank ?? 9));
  const lookups = rentcastEnabled() ? await rentcastUsage() : null;

  return (
    <>
      <PageHeader
        title="Deal finder"
        sub="Find discounted homes, estimate repairs and see the profit before you make an offer."
        action={<Link href="/app/invest/new" className={btnPrimary}>Analyze a property</Link>}
      />

      <h2 className="mb-3 text-sm font-medium text-white">Your deals</h2>
      {rows.length === 0 ? (
        <Empty title="No deals analyzed yet" body="Enter a property's price, condition and nearby sales. RealtyHQ estimates repairs, after-repair value, flip profit, rental cash flow and your max offer." href="/app/invest/new" cta="Analyze your first property" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => {
            const g = GRADE[r.grade] ?? GRADE.incomplete;
            const inputs = r.inputs as { purchasePrice?: number; sourceId?: string };
            return (
              <Link key={r.id} href={`/app/invest/${r.id}`} className="rounded-3xl border border-line bg-panel p-5 transition-colors hover:border-violet-400/25">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-white">{r.address}</p>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${g.cls}`}>{g.label}</span>
                </div>
                {inputs.sourceId ? <p className="mt-1 text-xs text-fog">{sourceLabel(inputs.sourceId)}</p> : null}
                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
                  <span className="text-mist">Price<br /><span className="text-white">{money(inputs.purchasePrice)}</span></span>
                  <span className="text-mist">Max offer<br /><span className="text-white">{money(r.maxOffer)}</span></span>
                  <span className="text-mist">Flip profit<br /><span className={r.flipProfit == null ? "text-white" : r.flipProfit >= 0 ? "text-emerald-300" : "text-rose-300"}>{money(r.flipProfit)}</span></span>
                  <span className="text-mist">Rent cash flow<br /><span className="text-white">{r.cashFlow == null ? "—" : `${money(r.cashFlow)}/mo`}</span></span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {lookups && (
        <Card className="mt-10">
          <h2 className="text-white">Search homes for sale</h2>
          <p className="mt-1 mb-5 text-sm text-mist">Find listed homes in an area and open any of them in the analyzer.</p>
          <ListingFinder remaining={Math.max(0, lookups.limit - lookups.used)} />
        </Card>
      )}

      <div className="mt-10">
        <h2 className="text-sm font-medium text-white">Where to find discounted homes</h2>
        <p className="mt-1 mb-4 text-sm text-mist">Government-owned and foreclosure homes often sell below market. Open the official site, find a home, then analyze it here.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {DEAL_SOURCES.map((s) => (
            <div key={s.id} className="rounded-3xl border border-line bg-panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-white">{s.name}</p>
                  <p className="text-xs text-fog">{s.owner}</p>
                </div>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs text-white hover:bg-white/5">
                  Open site ↗
                </a>
              </div>
              <p className="mt-3 text-sm text-mist">{s.what}</p>
              <p className="mt-2 text-sm"><span className="text-violet-200">Investors: </span><span className="text-mist">{s.investorRule}</span></p>
              <p className="mt-2 text-xs text-fog">Tip: {s.tip}</p>
              <Link href={`/app/invest/new?source=${s.id}`} className="mt-3 inline-block text-sm text-violet-200 hover:text-white">Analyze a {s.name} property →</Link>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-fog">RealtyHQ links to these sites and does not copy their listings. Buying rules and eligibility change, so confirm them on each official site.</p>
      </div>
    </>
  );
}
