import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { Comp } from "@/lib/investing/analyze";

// Optional, licensed property data from RentCast (https://developers.rentcast.io).
// Their docs permit commercial use and showing data to end users of an app.
// The free Developer plan is 50 requests a month, so we cap usage ourselves
// (RentCast has no hard cap and bills overages). With no key, every function
// returns null and the analyzer works from the user's own numbers.

const BASE = "https://api.rentcast.io/v1";

export const rentcastEnabled = () => Boolean(process.env.RENTCAST_API_KEY);
const monthlyLimit = () => Number(process.env.RENTCAST_MONTHLY_LIMIT ?? 45);

export type LookupResult<T> = { ok: true; data: T } | { ok: false; error: string };

const numOpt = z.number().nullish().transform((v) => (v == null ? null : v));
const strOpt = z.string().nullish().transform((v) => v ?? null);

const subjectSchema = z
  .object({
    formattedAddress: strOpt,
    propertyType: strOpt,
    bedrooms: numOpt,
    bathrooms: numOpt,
    squareFootage: numOpt,
    yearBuilt: numOpt,
    lastSalePrice: numOpt,
    lastSaleDate: strOpt,
  })
  .partial()
  .nullish();

const compSchema = z.object({
  formattedAddress: strOpt,
  price: numOpt,
  squareFootage: numOpt,
  bedrooms: numOpt,
  bathrooms: numOpt,
  status: strOpt,
  listedDate: strOpt,
  removedDate: strOpt,
  distance: numOpt,
});

const valueSchema = z.object({ price: numOpt, priceRangeLow: numOpt, priceRangeHigh: numOpt, subjectProperty: subjectSchema, comparables: z.array(compSchema).nullish() });
const rentSchema = z.object({ rent: numOpt, rentRangeLow: numOpt, rentRangeHigh: numOpt, comparables: z.array(compSchema).nullish() });
const listingSchema = z.object({
  id: z.string(),
  formattedAddress: strOpt,
  city: strOpt,
  state: strOpt,
  zipCode: strOpt,
  propertyType: strOpt,
  bedrooms: numOpt,
  bathrooms: numOpt,
  squareFootage: numOpt,
  yearBuilt: numOpt,
  price: numOpt,
  daysOnMarket: numOpt,
  listedDate: strOpt,
});

export type Subject = NonNullable<z.infer<typeof subjectSchema>>;
export type SaleListing = z.infer<typeof listingSchema>;
export type ValueLookup = { value: number | null; low: number | null; high: number | null; subject: Subject | null; comps: Comp[] };
export type RentLookup = { rent: number | null; low: number | null; high: number | null };

function monthStart() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

/** Requests used this month, counted from the audit log (shared across all users). */
export async function rentcastUsage(): Promise<{ used: number; limit: number }> {
  const db = await getDb();
  const [row] = await db
    .select({ n: count() })
    .from(schema.auditLog)
    .where(and(eq(schema.auditLog.action, "rentcast.request"), gte(schema.auditLog.createdAt, monthStart())));
  return { used: row?.n ?? 0, limit: monthlyLimit() };
}

async function get(userId: string, path: string, params: Record<string, string | number | undefined | null>): Promise<LookupResult<unknown>> {
  if (!rentcastEnabled()) return { ok: false, error: "Property data lookups are not set up yet." };
  const { used, limit } = await rentcastUsage();
  if (used >= limit) return { ok: false, error: "This month's property data lookups are used up. You can still enter numbers by hand." };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== "") qs.set(k, String(v));
  // Count the attempt before calling so concurrent requests can't overrun the cap by much.
  const db = await getDb();
  await db.insert(schema.auditLog).values({ userId, action: "rentcast.request", entity: path, detail: { params: Object.fromEntries(qs) } });
  try {
    const res = await fetch(`${BASE}${path}?${qs}`, {
      headers: { Accept: "application/json", "X-Api-Key": process.env.RENTCAST_API_KEY! },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (res.status === 404) return { ok: false, error: "No data found for that address." };
    if (!res.ok) {
      console.error("RentCast error", res.status);
      return { ok: false, error: "The property data service didn't respond. Try again later." };
    }
    return { ok: true, data: await res.json() };
  } catch (e) {
    console.error("RentCast request failed", e);
    return { ok: false, error: "The property data service didn't respond. Try again later." };
  }
}

export function toComp(c: z.infer<typeof compSchema>, source: string): Comp | null {
  if (!c.price || !c.formattedAddress) return null;
  return {
    address: c.formattedAddress,
    price: Math.round(c.price),
    sqft: c.squareFootage,
    beds: c.bedrooms,
    baths: c.bathrooms,
    date: (c.removedDate ?? c.listedDate)?.slice(0, 10) ?? null,
    // RentCast comps are listings; a removed listing is not proof of a closed sale.
    status: "listed",
    source,
  };
}

export async function lookupValue(
  userId: string,
  q: { address: string; bedrooms?: number | null; bathrooms?: number | null; squareFootage?: number | null; propertyType?: string | null },
): Promise<LookupResult<ValueLookup>> {
  const r = await get(userId, "/avm/value", { address: q.address, bedrooms: q.bedrooms, bathrooms: q.bathrooms, squareFootage: q.squareFootage, propertyType: q.propertyType, compCount: 10 });
  if (!r.ok) return r;
  const p = valueSchema.safeParse(r.data);
  if (!p.success) return { ok: false, error: "Unexpected response from the property data service." };
  return {
    ok: true,
    data: {
      value: p.data.price,
      low: p.data.priceRangeLow,
      high: p.data.priceRangeHigh,
      subject: p.data.subjectProperty ?? null,
      comps: (p.data.comparables ?? []).map((c) => toComp(c, "RentCast")).filter((c): c is Comp => c !== null),
    },
  };
}

export async function lookupRent(
  userId: string,
  q: { address: string; bedrooms?: number | null; bathrooms?: number | null; squareFootage?: number | null },
): Promise<LookupResult<RentLookup>> {
  const r = await get(userId, "/avm/rent/long-term", { address: q.address, bedrooms: q.bedrooms, bathrooms: q.bathrooms, squareFootage: q.squareFootage, compCount: 5 });
  if (!r.ok) return r;
  const p = rentSchema.safeParse(r.data);
  if (!p.success) return { ok: false, error: "Unexpected response from the property data service." };
  return { ok: true, data: { rent: p.data.rent, low: p.data.rentRangeLow, high: p.data.rentRangeHigh } };
}

export async function searchSaleListings(
  userId: string,
  q: { city?: string; state?: string; zipCode?: string; maxPrice?: number | null; minBeds?: number | null; propertyType?: string | null },
): Promise<LookupResult<SaleListing[]>> {
  const r = await get(userId, "/listings/sale", {
    city: q.city,
    state: q.state?.toUpperCase(),
    zipCode: q.zipCode,
    price: q.maxPrice ? `*:${q.maxPrice}` : undefined,
    bedrooms: q.minBeds ? `${q.minBeds}:*` : undefined,
    propertyType: q.propertyType,
    status: "Active",
    limit: 40,
  });
  if (!r.ok) return r;
  const p = z.array(listingSchema).safeParse(r.data);
  if (!p.success) return { ok: false, error: "Unexpected response from the property data service." };
  return { ok: true, data: p.data };
}
