import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { waitlistInput, CONSENT_TEXT } from "@/lib/waitlist";
import { rateLimit, clientIp } from "@/lib/server/rate-limit";
import { shortCode } from "@/lib/server/ids";

function siteUrl(req: Request) {
  return process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
}

async function summary(refCode: string, req: Request) {
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(schema.waitlist).where(eq(schema.waitlist.referredBy, refCode));
  return { refCode, referralUrl: `${siteUrl(req)}/?ref=${refCode}`, referrals: n };
}

export async function POST(req: Request) {
  if (!rateLimit(`wl:${clientIp(req.headers)}`, 8, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again in a few minutes." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = waitlistInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const d = parsed.data;
  if (d.website) return NextResponse.json({ ok: true, ...(await summary("thanks", req)) }); // bot

  const db = await getDb();
  const existing = await db.query.waitlist.findFirst({ where: eq(schema.waitlist.email, d.email) });
  if (existing) {
    // Don't reveal another person's referral link to whoever typed their email.
    return NextResponse.json({ ok: true, existing: true });
  }

  let referredBy: string | null = null;
  if (d.ref) {
    const referrer = await db.query.waitlist.findFirst({ where: eq(schema.waitlist.refCode, d.ref.toLowerCase()) });
    referredBy = referrer ? referrer.refCode : null;
  }

  let refCode = shortCode();
  for (let i = 0; i < 5; i++) {
    const clash = await db.query.waitlist.findFirst({ where: eq(schema.waitlist.refCode, refCode) });
    if (!clash) break;
    refCode = shortCode();
  }

  try {
    await db.insert(schema.waitlist).values({
      name: d.name,
      email: d.email,
      role: d.role,
      state: d.state,
      brokerage: d.brokerage ?? null,
      marketingConsent: d.marketingConsent,
      consentText: d.marketingConsent ? CONSENT_TEXT : null,
      consentAt: d.marketingConsent ? new Date() : null,
      refCode,
      referredBy,
      utmSource: d.utmSource ?? null,
      utmMedium: d.utmMedium ?? null,
      utmCampaign: d.utmCampaign ?? null,
      utmTerm: d.utmTerm ?? null,
      utmContent: d.utmContent ?? null,
      landingPath: d.landingPath ?? null,
    });
  } catch (e) {
    // Unique email race: return the existing record.
    const again = await db.query.waitlist.findFirst({ where: eq(schema.waitlist.email, d.email) });
    if (again) return NextResponse.json({ ok: true, existing: true });
    console.error("waitlist insert failed", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, ...(await summary(refCode, req)) }, { status: 201 });
}
