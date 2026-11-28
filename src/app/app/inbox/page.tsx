import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { Card, Empty, PageHeader, btnGhost, btnPrimary, inputCls, relDays } from "@/components/app/ui";
import { decideDraft, markDraftSent } from "../actions";

export default async function Inbox() {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select({ d: schema.drafts, c: { id: schema.contacts.id, firstName: schema.contacts.firstName, lastName: schema.contacts.lastName, email: schema.contacts.email, phone: schema.contacts.phone } })
    .from(schema.drafts)
    .leftJoin(schema.contacts, eq(schema.contacts.id, schema.drafts.contactId))
    .where(and(eq(schema.drafts.userId, user.id), inArray(schema.drafts.status, ["pending", "approved"])))
    .orderBy(desc(schema.drafts.createdAt))
    .limit(100);
  const pending = rows.filter((r) => r.d.status === "pending");
  const approved = rows.filter((r) => r.d.status === "approved");
  const now = new Date();

  return (
    <>
      <PageHeader title="Approvals" sub="Everything RealtyHQ writes waits here for you. Edit, approve, then send from your own email or phone." />

      {pending.length === 0 && approved.length === 0 && (
        <Empty title="Nothing waiting" body="Open a client and tap Draft follow-up. The draft will land here for your review." href="/app/leads" cta="Go to clients" />
      )}

      <div className="space-y-4">
        {pending.map(({ d, c }) => (
          <Card key={d.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-white">
                {d.channel === "sms" ? "Text" : "Email"} to{" "}
                {c ? <Link href={`/app/leads/${c.id}`} className="text-violet-300 hover:text-violet-200">{c.firstName} {c.lastName}</Link> : "—"}
              </p>
              <p className="text-xs text-fog">{d.generatedBy === "template" ? "Template" : "AI draft"} · {relDays(d.createdAt, now)}</p>
            </div>
            {d.complianceFlags.length > 0 && (
              <div className="mt-4 rounded-2xl border border-amber-300/25 bg-amber-300/[0.06] p-3.5 text-sm">
                <p className="text-amber-200">Fair Housing check: please review</p>
                <ul className="mt-1.5 space-y-1 text-amber-100/80">
                  {d.complianceFlags.map((f) => <li key={f.term}>“{f.term}”: {f.reason}</li>)}
                </ul>
              </div>
            )}
            <form action={decideDraft.bind(null, d.id)} className="mt-4 grid gap-3">
              {d.channel === "email" && <input name="subject" defaultValue={d.subject ?? ""} className={inputCls} aria-label="Subject" />}
              <textarea name="body" defaultValue={d.body} rows={d.channel === "sms" ? 3 : 8} className={inputCls} aria-label="Message" />
              <div className="flex gap-2">
                <button name="decision" value="approved" className={btnPrimary}>Approve</button>
                <button name="decision" value="discarded" className={btnGhost}>Discard</button>
              </div>
            </form>
          </Card>
        ))}
      </div>

      {approved.length > 0 && (
        <>
          <h2 className="mt-10 mb-4 text-sm font-medium text-white">Approved, ready to send</h2>
          <div className="space-y-3">
            {approved.map(({ d, c }) => {
              const href =
                d.channel === "sms"
                  ? c?.phone ? `sms:${c.phone}?&body=${encodeURIComponent(d.body)}` : null
                  : c?.email ? `mailto:${c.email}?subject=${encodeURIComponent(d.subject ?? "")}&body=${encodeURIComponent(d.body)}` : null;
              return (
                <Card key={d.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm text-white">{d.channel === "sms" ? "Text" : "Email"} to {c?.firstName} {c?.lastName}</p>
                    <p className="truncate text-xs text-fog">{d.subject ? `${d.subject} · ` : ""}{d.body.slice(0, 120)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {href && <a href={href} className={btnPrimary}>Open in {d.channel === "sms" ? "Messages" : "Mail"}</a>}
                    <form action={markDraftSent.bind(null, d.id)}><button className={btnGhost}>Mark sent</button></form>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
