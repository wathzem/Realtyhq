import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { scoreLabel } from "@/lib/crm/score";
import { Card, TYPE_LABEL, money, relDays } from "@/components/app/ui";
import { ContactForm } from "../contact-form";
import { deleteContact, updateContact } from "../../actions";
import { ActivityForm, DraftButtons, StageSelect } from "./client-bits";

const KIND_LABEL: Record<string, string> = { note: "Note", call: "Call", email: "Email", text: "Text", meeting: "Meeting", showing: "Showing", system: "Update" };

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const db = await getDb();
  const c = await db.query.contacts.findFirst({ where: and(eq(schema.contacts.id, id), eq(schema.contacts.userId, user.id)) });
  if (!c) notFound();
  const [acts, drafts] = await Promise.all([
    db.query.activities.findMany({ where: eq(schema.activities.contactId, id), orderBy: [desc(schema.activities.occurredAt)], limit: 100 }),
    db.query.drafts.findMany({ where: and(eq(schema.drafts.contactId, id), eq(schema.drafts.status, "pending")) }),
  ]);
  const l = scoreLabel(c.score);
  const now = new Date();
  const name = `${c.firstName} ${c.lastName ?? ""}`.trim();

  return (
    <>
      <Link href="/app/leads" className="text-sm text-fog hover:text-white">← Clients</Link>
      <div className="mt-3 mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl text-white">{name}</h1>
          <p className="mt-1.5 text-sm text-mist">
            {TYPE_LABEL[c.type]}
            {c.source ? ` · from ${c.source}` : ""} · added {relDays(c.createdAt, now)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {c.phone && <a href={`tel:${c.phone}`} className="rounded-full border border-line px-4 py-2 text-sm text-white hover:bg-white/5">Call</a>}
          {c.phone && <a href={`sms:${c.phone}`} className="rounded-full border border-line px-4 py-2 text-sm text-white hover:bg-white/5">Text</a>}
          {c.email && <a href={`mailto:${c.email}`} className="rounded-full border border-line px-4 py-2 text-sm text-white hover:bg-white/5">Email</a>}
          <StageSelect id={c.id} stage={c.stage} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card>
            <h2 className="text-sm font-medium text-white">Follow up</h2>
            <p className="mt-1 mb-4 text-sm text-mist">
              {c.nextFollowUpAt ? <>Next follow-up {c.nextFollowUpAt <= now ? <span className="text-amber-300">was due {relDays(c.nextFollowUpAt, now)}</span> : relDays(c.nextFollowUpAt, now)}. </> : null}
              RealtyHQ drafts it in your voice. You approve before anything goes out.
            </p>
            <DraftButtons id={c.id} hasEmail={!!c.email} hasPhone={!!c.phone} />
            {drafts.length > 0 && (
              <p className="mt-4 text-sm text-violet-300">
                <Link href="/app/inbox" className="underline">{drafts.length} draft{drafts.length > 1 ? "s" : ""} waiting for approval</Link>
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 text-sm font-medium text-white">Log an interaction</h2>
            <ActivityForm id={c.id} />
          </Card>

          <Card>
            <h2 className="text-sm font-medium text-white">History</h2>
            {acts.length === 0 ? (
              <p className="mt-3 text-sm text-mist">No activity yet.</p>
            ) : (
              <ol className="mt-4 space-y-4 border-l border-line pl-5">
                {acts.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-violet-400/70" />
                    <p className="text-xs text-fog">{KIND_LABEL[a.kind]} · {relDays(a.occurredAt, now)}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-white/90">{a.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white">Lead score</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs ${l.tone}`}>{c.score} · {l.label}</span>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-mist">
              {(c.scoreReasons as string[]).length ? (c.scoreReasons as string[]).map((r) => <li key={r}>• {r}</li>) : <li>Add timeline and financing details to improve the score.</li>}
            </ul>
          </Card>
          <Card>
            <h2 className="text-sm font-medium text-white">Details</h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div><dt className="text-xs text-fog">Email</dt><dd className="truncate text-white">{c.email ?? "—"}</dd></div>
              <div><dt className="text-xs text-fog">Phone</dt><dd className="text-white">{c.phone ?? "—"}</dd></div>
              <div><dt className="text-xs text-fog">Timeline</dt><dd className="text-white">{c.timeline ?? "—"}</dd></div>
              <div><dt className="text-xs text-fog">Pre-approved</dt><dd className="text-white">{c.preapproved == null ? "—" : c.preapproved ? "Yes" : "No"}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-fog">Budget</dt><dd className="text-white">{c.budgetMax ? `${c.budgetMin ? `${money(c.budgetMin)} – ` : "Up to "}${money(c.budgetMax)}` : "—"}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-fog">Areas</dt><dd className="text-white">{c.areas ?? "—"}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-fog">Looking for</dt><dd className="whitespace-pre-wrap text-white">{c.preferences ?? "—"}</dd></div>
            </dl>
          </Card>
          <details className="group rounded-3xl border border-line bg-panel">
            <summary className="cursor-pointer list-none p-5 text-sm text-white [&::-webkit-details-marker]:hidden">
              Edit details <span className="float-right text-fog transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="border-t border-line p-5">
              <ContactForm action={updateContact.bind(null, c.id)} initial={c} submitLabel="Save changes" />
              <form action={deleteContact.bind(null, c.id)} className="mt-6 border-t border-line pt-5">
                <button className="text-sm text-rose-300 hover:text-rose-200">Delete this client</button>
              </form>
            </div>
          </details>
        </div>
      </div>
    </>
  );
}
