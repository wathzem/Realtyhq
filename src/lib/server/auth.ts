import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sha256, token } from "./ids";

export const SESSION_COOKIE = "rhq_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "agent" | "admin";
  plan: string;
  trialEndsAt: Date | null;
  inboxKey: string;
  onboardedAt: Date | null;
};

export async function createSession(userId: string) {
  const raw = token();
  const db = await getDb();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  const h = await headers();
  await db.insert(schema.sessions).values({
    id: sha256(raw),
    userId,
    expiresAt,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
  });
  (await cookies()).set(SESSION_COOKIE, raw, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (raw) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(raw)));
  }
  jar.delete(SESSION_COOKIE);
}

/** Current user or null. Deduplicated per request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  await connection();
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.users.id,
      email: schema.users.email,
      name: schema.users.name,
      role: schema.users.role,
      plan: schema.users.plan,
      trialEndsAt: schema.users.trialEndsAt,
      inboxKey: schema.users.inboxKey,
      onboardedAt: schema.users.onboardedAt,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sha256(raw)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0] ?? null;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/app");
  return user;
}

export async function audit(
  userId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  detail?: Record<string, unknown>,
) {
  const db = await getDb();
  await db.insert(schema.auditLog).values({ userId, action, entity, entityId, detail });
}
