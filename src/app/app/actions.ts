"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { audit, requireUser } from "@/lib/server/auth";
import { scoreLead, TIMELINES } from "@/lib/crm/score";
import { draftFollowUp } from "@/lib/server/ai";
import { consumeAiAction } from "@/lib/server/usage";
import { checkFairHousing } from "@/lib/compliance/fair-housing";
import { parseContactsCsv } from "@/lib/crm/csv";

export type FormState = { error?: string; ok?: string } | undefined;

const STAGES = ["new", "contacted", "qualified", "active", "under_contract", "closed", "nurture", "lost"] as const;
const TYPES = ["buyer", "seller", "both", "past_client", "sphere", "vendor", "other"] as const;

const str = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const money = z
  .string()
  .optional()
  .transform((v) => {
    const n = Number(String(v ?? "").replace(/[^0-9.]/g, ""));
    return v && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  });

const contactSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: str(80),
  email: z.string().trim().toLowerCase().max(254).optional().transform((v) => (v ? v : null)).pipe(z.string().email("Enter a valid email").nullable()),
  phone: str(40),
  type: z.enum(TYPES).default("buyer"),
  stage: z.enum(STAGES).default("new"),
  source: str(80),
  timeline: z.enum(TIMELINES).optional().or(z.literal("")).transform((v) => (v ? v : null)),
  budgetMin: money,
  budgetMax: money,
  preapproved: z.string().optional().transform((v) => (v === "yes" ? true : v === "no" ? false : null)),
  areas: str(300),
  preferences: str(1000),
});

function formObj(form: FormData) {
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
}

async function ownedContact(userId: string, id: string) {
  const db = await getDb();
  const c = await db.query.contacts.findFirst({
    where: and(eq(schema.contacts.id, id), eq(schema.contacts.userId, userId)),
  });
  if (!c) throw new Error("Not found");
  return c;
}

export async function rescore(userId: string, contactId: string) {
  const db = await getDb();
  const c = await ownedContact(userId, contactId);
  const [{ n }] = await db.select({ n: count() }).from(schema.activities).where(eq(schema.activities.contactId, contactId));
  const { score, reasons } = scoreLead({ ...c, activityCount: n });
  await db.update(schema.contacts).set({ score, scoreReasons: reasons }).where(eq(schema.contacts.id, contactId));
}

export async function createContact(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = contactSchema.safeParse(formObj(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await getDb();
  const [c] = await db
    .insert(schema.contacts)
    .values({ ...parsed.data, userId: user.id, nextFollowUpAt: new Date(Date.now() + 864e5) })
    .returning({ id: schema.contacts.id });
  await rescore(user.id, c.id);
  await audit(user.id, "contact.create", "contact", c.id);
  revalidatePath("/app", "layout");
  redirect(`/app/leads/${c.id}`);
}

export async function updateContact(id: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  await ownedContact(user.id, id);
  const parsed = contactSchema.safeParse(formObj(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await getDb();
  await db.update(schema.contacts).set({ ...parsed.data, updatedAt: new Date() }).where(eq(schema.contacts.id, id));
  await rescore(user.id, id);
  revalidatePath("/app", "layout");
  return { ok: "Saved" };
}

export async function deleteContact(id: string) {
  const user = await requireUser();
  await ownedContact(user.id, id);
  const db = await getDb();
  await db.delete(schema.contacts).where(eq(schema.contacts.id, id));
  await audit(user.id, "contact.delete", "contact", id);
  revalidatePath("/app", "layout");
  redirect("/app/leads");
}

export async function setStage(id: string, stage: string) {
  const user = await requireUser();
  const s = z.enum(STAGES).parse(stage);
  await ownedContact(user.id, id);
  const db = await getDb();
  await db.update(schema.contacts).set({ stage: s, updatedAt: new Date() }).where(eq(schema.contacts.id, id));
  await db.insert(schema.activities).values({ userId: user.id, contactId: id, kind: "system", body: `Stage changed to ${s.replace("_", " ")}` });
  await rescore(user.id, id);
  revalidatePath("/app", "layout");
}

const activitySchema = z.object({
  kind: z.enum(["note", "call", "email", "text", "meeting", "showing"]),
  body: z.string().trim().min(1, "Write a quick note first").max(5000),
  followUpDays: z.string().optional(),
});

export async function logActivity(contactId: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  await ownedContact(user.id, contactId);
  const parsed = activitySchema.safeParse(formObj(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await getDb();
  const { kind, body, followUpDays } = parsed.data;
  await db.insert(schema.activities).values({ userId: user.id, contactId, kind, body });
  const patch: Partial<typeof schema.contacts.$inferInsert> = { updatedAt: new Date() };
  if (kind !== "note") patch.lastContactedAt = new Date();
  const days = Number(followUpDays);
  if (Number.isFinite(days) && days > 0) patch.nextFollowUpAt = new Date(Date.now() + days * 864e5);
  const c = await ownedContact(user.id, contactId);
  if (kind !== "note" && c.stage === "new") patch.stage = "contacted";
  await db.update(schema.contacts).set(patch).where(eq(schema.contacts.id, contactId));
  await rescore(user.id, contactId);
  revalidatePath("/app", "layout");
  return { ok: "Logged" };
}

export async function draftFollowUpAction(contactId: string, channel: "email" | "sms"): Promise<FormState> {
  const user = await requireUser();
  const c = await ownedContact(user.id, contactId);
  if (channel === "email" && !c.email) return { error: "Add an email address for this client first." };
  if (channel === "sms" && !c.phone) return { error: "Add a phone number for this client first." };
  if (!(await consumeAiAction(user.id, user.plan))) {
    return { error: "You've used all AI actions on your plan this month. Upgrade to keep drafting." };
  }
  const db = await getDb();
  const notes = await db
    .select({ body: schema.activities.body, kind: schema.activities.kind })
    .from(schema.activities)
    .where(eq(schema.activities.contactId, contactId))
    .orderBy(desc(schema.activities.occurredAt))
    .limit(5);
  const budget = c.budgetMax
    ? `${c.budgetMin ? `$${c.budgetMin.toLocaleString()} to ` : "up to "}$${c.budgetMax.toLocaleString()}`
    : null;
  const last = c.lastContactedAt ?? null;
  const draft = await draftFollowUp({
    agentName: user.name.split(" ")[0],
    channel,
    client: {
      firstName: c.firstName,
      type: c.type,
      stage: c.stage,
      timeline: c.timeline,
      budget,
      areas: c.areas,
      preferences: c.preferences,
      daysSinceContact: last ? Math.floor((Date.now() - last.getTime()) / 864e5) : null,
    },
    recentNotes: notes.filter((n) => n.kind !== "system").map((n) => `${n.kind}: ${n.body}`),
  });
  const flags = checkFairHousing(`${draft.subject ?? ""}\n${draft.body}`);
  const [d] = await db
    .insert(schema.drafts)
    .values({
      userId: user.id,
      contactId,
      channel,
      subject: draft.subject,
      body: draft.body,
      complianceFlags: flags,
      generatedBy: draft.generatedBy,
    })
    .returning({ id: schema.drafts.id });
  await audit(user.id, "ai.draft_follow_up", "draft", d.id, { channel, model: draft.generatedBy, flags: flags.length });
  revalidatePath("/app", "layout");
  return { ok: "Draft ready for your review in Approvals" };
}

const decideSchema = z.object({
  decision: z.enum(["approved", "discarded"]),
  subject: z.string().max(300).optional(),
  body: z.string().max(5000).optional(),
});

export async function decideDraft(id: string, form: FormData) {
  const user = await requireUser();
  const parsed = decideSchema.parse(formObj(form));
  const db = await getDb();
  const d = await db.query.drafts.findFirst({ where: and(eq(schema.drafts.id, id), eq(schema.drafts.userId, user.id)) });
  if (!d) throw new Error("Not found");
  const body = parsed.body?.trim() || d.body;
  const subject = parsed.subject?.trim() || d.subject;
  await db
    .update(schema.drafts)
    .set({ status: parsed.decision, body, subject, decidedAt: new Date(), complianceFlags: checkFairHousing(`${subject ?? ""}\n${body}`) })
    .where(eq(schema.drafts.id, id));
  if (parsed.decision === "approved" && d.contactId) {
    await db.insert(schema.activities).values({
      userId: user.id,
      contactId: d.contactId,
      kind: d.channel === "sms" ? "text" : "email",
      body: `Approved ${d.channel === "sms" ? "text" : "email"}: ${body.slice(0, 280)}`,
    });
  }
  await audit(user.id, `draft.${parsed.decision}`, "draft", id);
  revalidatePath("/app", "layout");
}

export async function markDraftSent(id: string) {
  const user = await requireUser();
  const db = await getDb();
  const d = await db.query.drafts.findFirst({ where: and(eq(schema.drafts.id, id), eq(schema.drafts.userId, user.id)) });
  if (!d || d.status !== "approved") return;
  await db.update(schema.drafts).set({ status: "sent" }).where(eq(schema.drafts.id, id));
  if (d.contactId) {
    await db.update(schema.contacts).set({ lastContactedAt: new Date(), nextFollowUpAt: new Date(Date.now() + 5 * 864e5) }).where(eq(schema.contacts.id, d.contactId));
    await rescore(user.id, d.contactId);
  }
  await audit(user.id, "draft.sent", "draft", id);
  revalidatePath("/app", "layout");
}

export async function importContacts(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file to import." };
  if (file.size > 2 * 1024 * 1024) return { error: "That file is over 2 MB. Split it and try again." };
  const { rows, skipped } = parseContactsCsv(await file.text());
  if (rows.length === 0) return { error: "We couldn't find any contacts. Make sure the file has a header row with a name column." };
  const db = await getDb();
  const inserted = await db
    .insert(schema.contacts)
    .values(rows.slice(0, 5000).map((r) => ({ ...r, userId: user.id, source: r.source ?? "Import" })))
    .returning({ id: schema.contacts.id });
  for (const c of inserted) await rescore(user.id, c.id);
  await audit(user.id, "contact.import", "contact", undefined, { count: inserted.length, skipped });
  revalidatePath("/app", "layout");
  return { ok: `Imported ${inserted.length} contacts${skipped ? `, skipped ${skipped} rows without a name` : ""}.` };
}

export async function completeOnboarding() {
  const user = await requireUser();
  const db = await getDb();
  await db.update(schema.users).set({ onboardedAt: new Date() }).where(eq(schema.users.id, user.id));
  redirect("/app");
}
