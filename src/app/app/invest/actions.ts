"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { audit, requireUser } from "@/lib/server/auth";
import { consumeAiAction } from "@/lib/server/usage";
import { rateLimit } from "@/lib/server/rate-limit";
import { analyzeDeal } from "@/lib/investing/analyze";
import { analysisInputSchema } from "@/lib/investing/schema";
import { reviewRehab, type RehabPhoto, type RehabReview } from "@/lib/server/ai-rehab";
import { lookupRent, lookupValue, searchSaleListings, type SaleListing, type ValueLookup, type RentLookup } from "@/lib/server/rentcast";
import { checkFairHousing } from "@/lib/compliance/fair-housing";

export type SaveState = { error?: string } | undefined;

function summarize(inputs: z.infer<typeof analysisInputSchema>) {
  const a = analyzeDeal(inputs);
  return { arv: a.arv.value, maxOffer: a.maxOffer, flipProfit: a.flip?.profit ?? null, cashFlow: a.rental?.cashFlowMonthly ?? null, grade: a.verdict.grade };
}

export async function saveAnalysis(id: string | null, _: SaveState, form: FormData): Promise<SaveState> {
  const user = await requireUser();
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("inputs") ?? ""));
  } catch {
    return { error: "Something went wrong reading the form. Refresh and try again." };
  }
  const parsed = analysisInputSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the numbers and try again." };
  const inputs = parsed.data;
  const aiReview = z
    .object({ lines: z.array(z.object({ label: z.string(), low: z.number(), high: z.number(), note: z.string().optional() })), observations: z.array(z.string()), generatedBy: z.string(), at: z.string() })
    .nullable()
    .catch(null)
    .parse(JSON.parse(String(form.get("aiReview") ?? "null")));
  const sources = z.array(z.string().max(30)).max(5).catch([]).parse(JSON.parse(String(form.get("dataSources") ?? "[]")));
  const values = { address: inputs.address, inputs: inputs as Record<string, unknown>, ...summarize(inputs), aiReview, dataSources: sources, updatedAt: new Date() };
  const db = await getDb();
  let rowId = id;
  if (id) {
    const res = await db
      .update(schema.propertyAnalyses)
      .set(values)
      .where(and(eq(schema.propertyAnalyses.id, id), eq(schema.propertyAnalyses.userId, user.id)))
      .returning({ id: schema.propertyAnalyses.id });
    if (!res.length) return { error: "Analysis not found" };
    await audit(user.id, "analysis.update", "property_analysis", id);
  } else {
    const [row] = await db.insert(schema.propertyAnalyses).values({ ...values, userId: user.id }).returning({ id: schema.propertyAnalyses.id });
    rowId = row.id;
    await audit(user.id, "analysis.create", "property_analysis", row.id);
  }
  revalidatePath("/app/invest");
  redirect(`/app/invest/${rowId}?saved=1`);
}

export async function deleteAnalysis(id: string) {
  const user = await requireUser();
  const db = await getDb();
  await db.delete(schema.propertyAnalyses).where(and(eq(schema.propertyAnalyses.id, id), eq(schema.propertyAnalyses.userId, user.id)));
  await audit(user.id, "analysis.delete", "property_analysis", id);
  revalidatePath("/app/invest");
  redirect("/app/invest");
}

/* ---------- AI repair review from photos + notes ---------- */

const MAX_PHOTOS = 6;
const MAX_BYTES = 1_500_000;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export type ReviewState = { review?: RehabReview; error?: string } | undefined;

export async function runRehabReview(_: ReviewState, form: FormData): Promise<ReviewState> {
  const user = await requireUser();
  if (!rateLimit(`rehab:${user.id}`, 10, 60 * 60 * 1000)) return { error: "That's a lot of reviews in an hour. Try again a bit later." };
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_PHOTOS) return { error: `Use up to ${MAX_PHOTOS} photos.` };
  const photos: RehabPhoto[] = [];
  for (const f of files) {
    if (!TYPES.has(f.type)) return { error: "Photos must be JPG, PNG, WebP or GIF." };
    if (f.size > MAX_BYTES) return { error: "One of the photos is too large. Try a smaller one." };
    photos.push({ mediaType: f.type as RehabPhoto["mediaType"], data: Buffer.from(await f.arrayBuffer()).toString("base64") });
  }
  const notes = String(form.get("notes") ?? "").slice(0, 5000);
  if (!photos.length && !notes.trim()) return { error: "Add a few photos or describe what needs work." };
  const numOrNull = (k: string) => {
    const v = Number(form.get(k));
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  if (!(await consumeAiAction(user.id, user.plan))) return { error: "You've used this month's AI actions on your plan." };
  const review = await reviewRehab({
    notes,
    photos,
    sqft: numOrNull("sqft"),
    yearBuilt: numOrNull("yearBuilt"),
    beds: numOrNull("beds"),
    baths: numOrNull("baths"),
    regionalFactor: numOrNull("regionalFactor") ?? 1,
  });
  // Drop any observation that strays into protected-class territory.
  review.observations = review.observations.filter((o) => checkFairHousing(o).length === 0);
  await audit(user.id, "analysis.ai_rehab", "property_analysis", undefined, { photos: photos.length, generatedBy: review.generatedBy, lines: review.lines.length });
  // Photos are not stored. Only the suggested repair lines are kept if the user saves.
  return { review };
}

/* ---------- Licensed property data (RentCast), optional ---------- */

export type LookupState = { value?: ValueLookup; rent?: RentLookup; error?: string } | undefined;

export async function runPropertyLookup(_: LookupState, form: FormData): Promise<LookupState> {
  const user = await requireUser();
  if (!rateLimit(`lookup:${user.id}`, 10, 24 * 60 * 60 * 1000)) return { error: "Daily lookup limit reached." };
  const address = String(form.get("address") ?? "").trim();
  if (address.length < 8) return { error: "Enter the full address first, including city, state and ZIP." };
  const n = (k: string) => {
    const v = Number(form.get(k));
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  const q = { address, bedrooms: n("beds"), bathrooms: n("baths"), squareFootage: n("sqft") };
  const [value, rent] = await Promise.all([lookupValue(user.id, q), form.get("withRent") ? lookupRent(user.id, q) : Promise.resolve(null)]);
  if (!value.ok) return { error: value.error };
  return { value: value.data, rent: rent?.ok ? rent.data : undefined };
}

export type SearchState = { results?: SaleListing[]; error?: string; query?: string } | undefined;

export async function runListingSearch(_: SearchState, form: FormData): Promise<SearchState> {
  const user = await requireUser();
  if (!rateLimit(`search:${user.id}`, 10, 24 * 60 * 60 * 1000)) return { error: "Daily search limit reached." };
  const zip = String(form.get("zip") ?? "").trim();
  const city = String(form.get("city") ?? "").trim();
  const state = String(form.get("state") ?? "").trim();
  if (!/^\d{5}$/.test(zip) && !(city && /^[A-Za-z]{2}$/.test(state))) return { error: "Enter a 5-digit ZIP code, or a city and 2-letter state." };
  const maxPrice = Number(String(form.get("maxPrice") ?? "").replace(/[^0-9]/g, "")) || null;
  const minBeds = Number(form.get("minBeds")) || null;
  const res = await searchSaleListings(user.id, { zipCode: zip || undefined, city: zip ? undefined : city, state: zip ? undefined : state, maxPrice, minBeds, propertyType: "Single Family" });
  if (!res.ok) return { error: res.error };
  return { results: res.data, query: zip || `${city}, ${state.toUpperCase()}` };
}
