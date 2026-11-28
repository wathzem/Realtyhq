"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { audit, requireUser } from "@/lib/server/auth";
import type { FormState } from "../actions";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date");
const optDate = z.string().optional().transform((v) => (v ? v : null)).pipe(isoDate.nullable());
const num = z.string().optional().transform((v) => {
  const n = Number(String(v ?? "").replace(/[^0-9.]/g, ""));
  return v && Number.isFinite(n) && n > 0 ? n : null;
});

const dealSchema = z.object({
  propertyAddress: z.string().trim().min(3, "Enter the property address").max(300),
  side: z.enum(["buyer", "seller", "dual"]),
  status: z.enum(["pre_contract", "under_contract", "closed", "cancelled"]).default("under_contract"),
  contactId: z.string().uuid().optional().or(z.literal("")).transform((v) => (v ? v : null)),
  price: num.transform((n) => (n ? Math.round(n) : null)),
  commissionPct: num.pipe(z.number().max(100, "Commission % looks too high").nullable()),
  commissionFlat: num.transform((n) => (n ? Math.round(n) : null)),
  closingDate: optDate,
  acceptanceDate: optDate,
  inspectionDays: num,
  financingDays: num,
  appraisalDays: num,
});

function obj(form: FormData) {
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

async function ownedDeal(userId: string, id: string) {
  const db = await getDb();
  const d = await db.query.deals.findFirst({ where: and(eq(schema.deals.id, id), eq(schema.deals.userId, userId)) });
  if (!d) throw new Error("Not found");
  return d;
}

export async function createDeal(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = dealSchema.safeParse(obj(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;
  const db = await getDb();
  if (v.contactId) {
    const c = await db.query.contacts.findFirst({ where: and(eq(schema.contacts.id, v.contactId), eq(schema.contacts.userId, user.id)) });
    if (!c) return { error: "Client not found" };
  }
  const [deal] = await db
    .insert(schema.deals)
    .values({
      userId: user.id,
      contactId: v.contactId,
      propertyAddress: v.propertyAddress,
      side: v.side,
      status: v.status,
      price: v.price,
      commissionPct: v.commissionPct,
      commissionFlat: v.commissionFlat,
      closingDate: v.closingDate,
    })
    .returning({ id: schema.deals.id });

  // Deadlines the agent typed in are agent-entered, so they count as verified.
  const dl: { label: string; dueDate: string }[] = [];
  if (v.acceptanceDate) {
    if (v.inspectionDays) dl.push({ label: "Inspection contingency ends", dueDate: addDays(v.acceptanceDate, v.inspectionDays) });
    if (v.appraisalDays) dl.push({ label: "Appraisal contingency ends", dueDate: addDays(v.acceptanceDate, v.appraisalDays) });
    if (v.financingDays) dl.push({ label: "Financing contingency ends", dueDate: addDays(v.acceptanceDate, v.financingDays) });
  }
  if (v.closingDate) dl.push({ label: "Closing", dueDate: v.closingDate });
  if (dl.length) {
    await db.insert(schema.deadlines).values(
      dl.map((d) => ({ ...d, userId: user.id, dealId: deal.id, source: "manual", verifiedBy: user.id, verifiedAt: new Date() })),
    );
  }
  if (v.contactId && v.status === "under_contract") {
    await db.update(schema.contacts).set({ stage: "under_contract" }).where(eq(schema.contacts.id, v.contactId));
  }
  await audit(user.id, "deal.create", "deal", deal.id);
  revalidatePath("/app", "layout");
  redirect(`/app/deals/${deal.id}`);
}

const deadlineSchema = z.object({ label: z.string().trim().min(1, "Name the deadline").max(200), dueDate: isoDate });

export async function addDeadline(dealId: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  await ownedDeal(user.id, dealId);
  const parsed = deadlineSchema.safeParse(obj(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await getDb();
  await db.insert(schema.deadlines).values({ ...parsed.data, userId: user.id, dealId, source: "manual", verifiedBy: user.id, verifiedAt: new Date() });
  revalidatePath("/app", "layout");
  return { ok: "Added" };
}

async function ownedDeadline(userId: string, id: string) {
  const db = await getDb();
  const d = await db.query.deadlines.findFirst({ where: and(eq(schema.deadlines.id, id), eq(schema.deadlines.userId, userId)) });
  if (!d) throw new Error("Not found");
  return d;
}

export async function verifyDeadline(id: string, form: FormData) {
  const user = await requireUser();
  const d = await ownedDeadline(user.id, id);
  const dueDate = isoDate.safeParse(form.get("dueDate")).data ?? d.dueDate;
  const db = await getDb();
  await db.update(schema.deadlines).set({ dueDate, verifiedBy: user.id, verifiedAt: new Date() }).where(eq(schema.deadlines.id, id));
  await audit(user.id, "deadline.verify", "deadline", id, { from: d.dueDate, to: dueDate });
  revalidatePath("/app", "layout");
}

export async function toggleDeadline(id: string) {
  const user = await requireUser();
  const d = await ownedDeadline(user.id, id);
  const db = await getDb();
  await db.update(schema.deadlines).set({ completedAt: d.completedAt ? null : new Date() }).where(eq(schema.deadlines.id, id));
  revalidatePath("/app", "layout");
}

export async function deleteDeadline(id: string) {
  const user = await requireUser();
  await ownedDeadline(user.id, id);
  const db = await getDb();
  await db.delete(schema.deadlines).where(eq(schema.deadlines.id, id));
  revalidatePath("/app", "layout");
}

export async function setDealStatus(id: string, form: FormData) {
  const user = await requireUser();
  const deal = await ownedDeal(user.id, id);
  const status = z.enum(["pre_contract", "under_contract", "closed", "cancelled"]).parse(form.get("status"));
  const db = await getDb();
  await db.update(schema.deals).set({ status, updatedAt: new Date() }).where(eq(schema.deals.id, id));
  if (deal.contactId && status === "closed") {
    await db.update(schema.contacts).set({ stage: "closed" }).where(eq(schema.contacts.id, deal.contactId));
  }
  await audit(user.id, "deal.status", "deal", id, { status });
  revalidatePath("/app", "layout");
}
