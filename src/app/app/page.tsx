import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, count, desc, eq, gte, inArray, isNotNull, isNull, lte, notInArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { aiUsage, aiLimitFor } from "@/lib/server/usage";
import { scoreLabel } from "@/lib/crm/score";
import { Card, Empty, PageHeader, btnPrimary, money, relDays } from "@/components/app/ui";

export default async function Today() {
  const user = await requireUser();
  if (!user.onboardedAt) redirect("/app/welcome");
  const db = await getDb();
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 864e5).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const mine = eq(schema.contacts.userId, user.id);
  const open = notInArray(schema.contacts.stage, ["closed", "lost"]);

  const [stats, followUps, hot, deadlines, toVerify, pending, pipeline, used] = await Promise.all([
    db
      .select({
        newLeads: sql<number>`count(*) filter (where ${schema.contacts.stage} = 'new')`.mapWith(Number),
        active: sql<number>`count(*) filter (where ${schema.contacts.stage} in ('qualified','active'))`.mapWith(Number),
        total: count(),
      })
      .from(schema.contacts)
      .where(mine),
    db.query.contacts.findMany({
      where: and(mine, open, isNotNull(schema.contacts.nextFollowUpAt), lte(schema.contacts.nextFollowUpAt, now)),
      orderBy: [asc(schema.contacts.nextFollowUpAt)],
      limit: 6,
    }),
    db.query.contacts.findMany({ where: and(mine, open), orderBy: [desc(schema.contacts.score)], limit: 5 }),
    db
      .select({ id: schema.deadlines.id, label: schema.deadlines.label, dueDate: schema.deadlines.dueDate, dealId: schema.deals.id, address: schema.deals.propertyAddress })
      .from(schema.deadlines)
      .innerJoin(schema.deals, eq(schema.deals.id, schema.deadlines.dealId))
      .where(
        and(
          eq(schema.deadlines.userId, user.id),
          isNotNull(schema.deadlines.verifiedAt),
          isNull(schema.deadlines.completedAt),
          lte(schema.deadlines.dueDate, in7),
        ),
      )
      .orderBy(asc(schema.deadlines.dueDate))
      .limit(6),
    db.select({ n: count() }).from(schema.deadlines).where(and(eq(schema.deadlines.userId, user.id), isNull(schema.deadlines.verifiedAt))),
    db.select({ n: count() }).from(schema.drafts).where(and(eq(schema.drafts.userId, user.id), eq(schema.drafts.status, "pending"))),
    db
      .select({
        n: count(),
        volume: sql<number>`coalesce(sum(${schema.deals.price}),0)`.mapWith(Number),
        gci: sql<number>`coalesce(sum(coalesce(${schema.deals.commissionFlat}, ${schema.deals.price} * ${schema.deals.commissionPct} / 100)),0)`.mapWith(Number),
      })
      .from(schema.deals)
      .where(and(eq(schema.deals.userId, user.id), inArray(schema.deals.status, ["pre_contract", "under_contract"]))),
    aiUsage(user.id),
  ]);
  const closedThisYear = await db
    .select({ gci: sql<number>`coalesce(sum(coalesce(${schema.deals.commissionFlat}, ${schema.deals.price} * ${schema.deals.commissionPct} / 100)),0)`.mapWith(Number) })
    .from(schema.deals)
    .where(and(eq(schema.deals.userId, user.id), eq(schema.deals.status, "closed"), gte(schema.deals.closingDate, `${now.getFullYear()}-01-01`)));

  const s = stats[0];
  const priorities: { tag: string; tone: string; text: string; meta: string; href: string }[] = [
    ...deadlines.map((d) => ({
      tag: d.dueDate < today ? "Overdue" : "Deadline",
      tone: d.dueDate < today ? "text-rose-300 bg-rose-400/10" : "text-amber-300 bg-amber-300/10",
      text: `${d.label}`,
      meta: `${d.address} · due ${relDays(new Date(`${d.dueDate}T12:00:00`), now)}`,
      href: `/app/deals/${d.dealId}`,
    })),
    ...(toVerify[0].n > 0
      ? [{ tag: "Verify", tone: "text-violet-300 bg-violet-300/10", text: `${toVerify[0].n} contract ${toVerify[0].n === 1 ? "date needs" : "dates need"} your confirmation`, meta: "Unverified dates don't trigger reminders", href: "/app/deals" }]
      : []),
    ...(pending[0].n > 0
      ? [{ tag: "Approve", tone: "text-violet-300 bg-violet-300/10", text: `${pending[0].n} ${pending[0].n === 1 ? "draft" : "drafts"} waiting for approval`, meta: "Nothing is sent until you approve", href: "/app/inbox" }]
      : []),
    ...followUps.map((c) => ({
      tag: "Follow up",
      tone: "text-sky-300 bg-sky-300/10",
      text: `${c.firstName} ${c.lastName ?? ""}`.trim(),
      meta: `Follow-up was due ${relDays(c.nextFollowUpAt, now)} · last contact ${relDays(c.lastContactedAt, now)}`,
      href: `/app/leads/${c.id}`,
    })),
  ];

  const tiles = [
    { label: "New leads", value: s.newLeads, href: "/app/leads?stage=new" },
    { label: "Active clients", value: s.active, href: "/app/leads?stage=active" },
    { label: "Pending deals", value: pipeline[0].n, href: "/app/deals" },
    { label: "Pending commission", value: money(pipeline[0].gci), href: "/app/deals" },
  ];

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name.split(" ")[0]}.`}
        sub={priorities.length ? `${priorities.length} ${priorities.length === 1 ? "thing needs" : "things need"} you today.` : "You're all caught up."}
        action={<Link href="/app/leads/new" className={btnPrimary}>Add a client</Link>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-3xl border border-line bg-panel p-5 transition-colors hover:border-violet-400/25">
            <p className="text-xs text-fog">{t.label}</p>
            <p className="mt-2 font-display text-3xl text-white">{t.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <h2 className="text-sm font-medium text-white">Today&apos;s priorities</h2>
          {priorities.length === 0 ? (
            <p className="mt-4 text-sm text-mist">
              {s.total === 0 ? "Add your first client and RealtyHQ will start tracking follow-ups for you." : "No follow-ups or deadlines are due. Nice work."}
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {priorities.slice(0, 8).map((p, i) => (
                <li key={i}>
                  <Link href={p.href} className="flex items-start gap-3 rounded-2xl border border-line bg-white/[0.02] p-3.5 transition-colors hover:bg-white/[0.05]">
                    <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${p.tone}`}>{p.tag}</span>
                    <span className="min-w-0">
                      <span className="block text-sm text-white">{p.text}</span>
                      <span className="mt-0.5 block text-xs text-fog">{p.meta}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white">Most likely to move</h2>
              <Link href="/app/leads" className="text-xs text-violet-300 hover:text-violet-200">All clients</Link>
            </div>
            {hot.length === 0 ? (
              <div className="mt-4"><Empty title="No clients yet" body="Add or import your contacts to see who's ready." href="/app/leads/new" cta="Add a client" /></div>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {hot.map((c) => {
                  const l = scoreLabel(c.score);
                  return (
                    <li key={c.id}>
                      <Link href={`/app/leads/${c.id}`} className="flex items-center justify-between gap-3 py-3">
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-white">{c.firstName} {c.lastName}</span>
                          <span className="block truncate text-xs text-fog">{(c.scoreReasons as string[])[0] ?? "—"}</span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${l.tone}`}>{c.score} · {l.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="text-sm font-medium text-white">This year</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-xs text-fog">Closed commission</dt><dd className="mt-1 text-white">{money(closedThisYear[0].gci)}</dd></div>
              <div><dt className="text-xs text-fog">Pending volume</dt><dd className="mt-1 text-white">{money(pipeline[0].volume)}</dd></div>
              <div><dt className="text-xs text-fog">AI actions this month</dt><dd className="mt-1 text-white">{used} of {aiLimitFor(user.plan).toLocaleString()}</dd></div>
              <div><dt className="text-xs text-fog">Contacts</dt><dd className="mt-1 text-white">{s.total}</dd></div>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
