import Link from "next/link";
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { scoreLabel } from "@/lib/crm/score";
import { Empty, PageHeader, STAGE_LABEL, TYPE_LABEL, btnGhost, btnPrimary, inputCls, relDays } from "@/components/app/ui";

const TABS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "active", label: "Active" },
  { key: "under_contract", label: "Under contract" },
  { key: "nurture", label: "Nurture" },
  { key: "closed", label: "Closed" },
];

const TAB_STAGES: Record<string, string[]> = {
  new: ["new", "contacted"],
  active: ["qualified", "active"],
  under_contract: ["under_contract"],
  nurture: ["nurture"],
  closed: ["closed", "lost"],
};

export default async function Leads({ searchParams }: { searchParams: Promise<{ stage?: string; q?: string }> }) {
  const user = await requireUser();
  const { stage = "all", q = "" } = await searchParams;
  const db = await getDb();

  const where: SQL[] = [eq(schema.contacts.userId, user.id)];
  if (TAB_STAGES[stage]) where.push(inArray(schema.contacts.stage, TAB_STAGES[stage] as (typeof schema.contacts.stage.enumValues)[number][]));
  const term = q.trim().slice(0, 100);
  if (term) {
    const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
    where.push(
      or(
        ilike(schema.contacts.firstName, like),
        ilike(schema.contacts.lastName, like),
        ilike(schema.contacts.email, like),
        ilike(schema.contacts.phone, like),
        ilike(sql`${schema.contacts.firstName} || ' ' || coalesce(${schema.contacts.lastName}, '')`, like),
      )!,
    );
  }

  const rows = await db.query.contacts.findMany({
    where: and(...where),
    orderBy: [desc(schema.contacts.score), desc(schema.contacts.createdAt)],
    limit: 200,
  });
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Clients"
        sub="Sorted by who's most likely to move. Scores use timeline, financing and engagement only."
        action={
          <div className="flex gap-2">
            <Link href="/app/leads/import" className={btnGhost}>Import</Link>
            <Link href="/app/leads/new" className={btnPrimary}>Add client</Link>
          </div>
        }
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/app/leads${t.key === "all" ? "" : `?stage=${t.key}`}`}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                stage === t.key ? "bg-white/[0.08] text-white" : "text-mist hover:text-white"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <form className="sm:w-64">
          {stage !== "all" && <input type="hidden" name="stage" value={stage} />}
          <input name="q" defaultValue={q} placeholder="Search name, email, phone" className={inputCls} aria-label="Search clients" />
        </form>
      </div>

      {rows.length === 0 ? (
        term || stage !== "all" ? (
          <Empty title="No matches" body="Try a different search or stage." />
        ) : (
          <Empty title="Your client list is empty" body="Add clients one at a time or import a spreadsheet from your current CRM." href="/app/leads/new" cta="Add your first client" />
        )
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line bg-panel">
          <ul className="divide-y divide-line">
            {rows.map((c) => {
              const l = scoreLabel(c.score);
              const overdue = c.nextFollowUpAt && c.nextFollowUpAt <= now && !["closed", "lost"].includes(c.stage);
              return (
                <li key={c.id}>
                  <Link href={`/app/leads/${c.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.03] sm:grid-cols-[1.4fr_1fr_1fr_auto]">
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-white">{c.firstName} {c.lastName}</span>
                      <span className="block truncate text-xs text-fog">{TYPE_LABEL[c.type]}{c.source ? ` · ${c.source}` : ""}</span>
                    </span>
                    <span className="hidden text-sm text-mist sm:block">{STAGE_LABEL[c.stage]}</span>
                    <span className={`hidden text-xs sm:block ${overdue ? "text-amber-300" : "text-fog"}`}>
                      {overdue ? `Follow-up due ${relDays(c.nextFollowUpAt, now)}` : `Last contact ${relDays(c.lastContactedAt, now)}`}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs ${l.tone}`}>{c.score}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
