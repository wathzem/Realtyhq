import Link from "next/link";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { Empty, PageHeader, btnPrimary, money, relDays } from "@/components/app/ui";

const STATUS: Record<string, string> = { pre_contract: "Pre-contract", under_contract: "Under contract", closed: "Closed", cancelled: "Cancelled" };

export default async function Deals() {
  const user = await requireUser();
  const db = await getDb();
  const next = db
    .select({
      dealId: schema.deadlines.dealId,
      nextDue: sql<string>`min(${schema.deadlines.dueDate})`.as("next_due"),
      unverified: sql<number>`count(*) filter (where ${schema.deadlines.verifiedAt} is null)`.mapWith(Number).as("unverified"),
    })
    .from(schema.deadlines)
    .where(and(eq(schema.deadlines.userId, user.id), isNull(schema.deadlines.completedAt)))
    .groupBy(schema.deadlines.dealId)
    .as("next");
  const rows = await db
    .select({ d: schema.deals, nextDue: next.nextDue, unverified: next.unverified, first: schema.contacts.firstName, last: schema.contacts.lastName })
    .from(schema.deals)
    .leftJoin(next, eq(next.dealId, schema.deals.id))
    .leftJoin(schema.contacts, eq(schema.contacts.id, schema.deals.contactId))
    .where(eq(schema.deals.userId, user.id))
    .orderBy(sql`case when ${schema.deals.status} in ('closed','cancelled') then 1 else 0 end`, asc(next.nextDue), desc(schema.deals.createdAt));
  const now = new Date();

  return (
    <>
      <PageHeader title="Deals" sub="Every transaction, every deadline, in one place." action={<Link href="/app/deals/new" className={btnPrimary}>New deal</Link>} />
      {rows.length === 0 ? (
        <Empty title="No deals yet" body="Add a transaction and its contract dates. RealtyHQ tracks every contingency through closing." href="/app/deals/new" cta="Add a deal" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map(({ d, nextDue, unverified, first, last }) => {
            const gci = d.commissionFlat ?? (d.price && d.commissionPct ? (d.price * d.commissionPct) / 100 : null);
            return (
              <Link key={d.id} href={`/app/deals/${d.id}`} className="rounded-3xl border border-line bg-panel p-5 transition-colors hover:border-violet-400/25">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-white">{d.propertyAddress}</p>
                  <span className="shrink-0 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-mist">{STATUS[d.status]}</span>
                </div>
                <p className="mt-1 text-xs text-fog">{d.side === "dual" ? "Both sides" : `${d.side[0].toUpperCase()}${d.side.slice(1)} side`}{first ? ` · ${first} ${last ?? ""}` : ""}</p>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <span className="text-mist">Price <span className="text-white">{money(d.price)}</span></span>
                  <span className="text-mist">Commission <span className="text-white">{money(gci)}</span></span>
                  {nextDue && <span className="text-mist">Next deadline <span className="text-white">{relDays(new Date(`${nextDue}T12:00:00`), now)}</span></span>}
                </div>
                {unverified ? <p className="mt-3 text-xs text-violet-300">{unverified} dates need your confirmation</p> : null}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
