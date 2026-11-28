import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { Card, btnGhost, btnPrimary, inputCls, money, relDays } from "@/components/app/ui";
import { AddDeadlineForm } from "../deal-forms";
import { deleteDeadline, setDealStatus, toggleDeadline, verifyDeadline } from "../actions";

export default async function DealDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const db = await getDb();
  const deal = await db.query.deals.findFirst({ where: and(eq(schema.deals.id, id), eq(schema.deals.userId, user.id)) });
  if (!deal) notFound();
  const [deadlines, contact] = await Promise.all([
    db.query.deadlines.findMany({ where: eq(schema.deadlines.dealId, id), orderBy: [asc(schema.deadlines.dueDate)] }),
    deal.contactId ? db.query.contacts.findFirst({ where: eq(schema.contacts.id, deal.contactId) }) : null,
  ]);
  const unverified = deadlines.filter((d) => !d.verifiedAt);
  const verified = deadlines.filter((d) => d.verifiedAt);
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const gci = deal.commissionFlat ?? (deal.price && deal.commissionPct ? (deal.price * deal.commissionPct) / 100 : null);

  return (
    <>
      <Link href="/app/deals" className="text-sm text-fog hover:text-white">← Deals</Link>
      <div className="mt-3 mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl text-white">{deal.propertyAddress}</h1>
          <p className="mt-1.5 text-sm text-mist">
            {deal.side === "dual" ? "Both sides" : `${deal.side[0].toUpperCase()}${deal.side.slice(1)} side`}
            {contact ? <> · <Link href={`/app/leads/${contact.id}`} className="text-violet-300 hover:text-violet-200">{contact.firstName} {contact.lastName}</Link></> : null}
          </p>
        </div>
        <form action={setDealStatus.bind(null, deal.id)} className="flex gap-2">
          <select name="status" defaultValue={deal.status} className={`${inputCls} w-auto rounded-full`} aria-label="Deal status">
            <option value="pre_contract">Pre-contract</option>
            <option value="under_contract">Under contract</option>
            <option value="closed">Closed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button className={btnGhost}>Update</button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {unverified.length > 0 && (
            <Card className="border-violet-400/25">
              <h2 className="text-sm font-medium text-white">Confirm these dates</h2>
              <p className="mt-1 text-sm text-mist">These were read from a document. Check each against the signed contract. They won&apos;t trigger reminders until you confirm.</p>
              <ul className="mt-4 space-y-3">
                {unverified.map((d) => (
                  <li key={d.id} className="rounded-2xl border border-line p-3.5">
                    <p className="text-sm text-white">{d.label}</p>
                    {d.sourceCitation && <p className="mt-0.5 text-xs text-fog">Source: {d.sourceCitation}{d.confidence != null ? ` · ${Math.round(d.confidence * 100)}% confidence` : ""}</p>}
                    <form action={verifyDeadline.bind(null, d.id)} className="mt-3 flex gap-2">
                      <input type="date" name="dueDate" defaultValue={d.dueDate} className={`${inputCls} w-44`} aria-label="Date" />
                      <button className={btnPrimary}>Confirm</button>
                    </form>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <h2 className="text-sm font-medium text-white">Timeline</h2>
            {verified.length === 0 ? (
              <p className="mt-3 text-sm text-mist">No deadlines yet. Add the dates from the contract below.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {verified.map((d) => {
                  const late = !d.completedAt && d.dueDate < today;
                  return (
                    <li key={d.id} className="flex items-center gap-3 py-3">
                      <form action={toggleDeadline.bind(null, d.id)}>
                        <button
                          aria-label={d.completedAt ? "Mark not done" : "Mark done"}
                          className={`grid h-5 w-5 place-items-center rounded-full border ${d.completedAt ? "border-violet-400 bg-violet-400 text-ink" : "border-white/25 hover:border-violet-300"}`}
                        >
                          {d.completedAt && <svg viewBox="0 0 16 16" className="h-3 w-3"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                        </button>
                      </form>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm ${d.completedAt ? "text-fog line-through" : "text-white"}`}>{d.label}</p>
                        <p className={`text-xs ${late ? "text-rose-300" : "text-fog"}`}>
                          {new Date(`${d.dueDate}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })} · {relDays(new Date(`${d.dueDate}T12:00:00`), now)}
                        </p>
                      </div>
                      <form action={deleteDeadline.bind(null, d.id)}>
                        <button className="text-xs text-fog hover:text-rose-300" aria-label={`Remove ${d.label}`}>Remove</button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-5 border-t border-line pt-5"><AddDeadlineForm dealId={deal.id} /></div>
          </Card>
        </div>
        <Card>
          <h2 className="text-sm font-medium text-white">Summary</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-xs text-fog">Price</dt><dd className="text-white">{money(deal.price)}</dd></div>
            <div><dt className="text-xs text-fog">Commission</dt><dd className="text-white">{money(gci)}</dd></div>
            <div><dt className="text-xs text-fog">Closing</dt><dd className="text-white">{deal.closingDate ?? "—"}</dd></div>
            <div><dt className="text-xs text-fog">Open deadlines</dt><dd className="text-white">{verified.filter((d) => !d.completedAt).length}</dd></div>
          </dl>
        </Card>
      </div>
    </>
  );
}
