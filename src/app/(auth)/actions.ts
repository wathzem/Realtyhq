"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { audit, createSession, destroySession } from "@/lib/server/auth";
import { rateLimit, clientIp } from "@/lib/server/rate-limit";
import { shortCode } from "@/lib/server/ids";

export type AuthState = { error?: string; email?: string; name?: string } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email").max(254),
  password: z.string().min(10, "Use at least 10 characters for your password").max(200),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email"),
  password: z.string().min(1, "Please enter your password").max(200),
});

function safeNext(next: FormDataEntryValue | null) {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/app") && !v.startsWith("//") ? v : "/app";
}

function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(email);
}

// A real hash so that login timing doesn't reveal whether an email exists.
const DUMMY_HASH =
  "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const ip = clientIp(await headers());
  if (!rateLimit(`signup:${ip}`, 5, 15 * 60_000)) return { error: "Too many attempts. Try again in a few minutes." };

  const parsed = signupSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    password: form.get("password"),
  });
  const echo = { email: String(form.get("email") ?? ""), name: String(form.get("name") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ...echo };
  const { name, email, password } = parsed.data;

  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) return { error: "An account with that email already exists. Try logging in.", ...echo };

  const [user] = await db
    .insert(schema.users)
    .values({
      name,
      email,
      passwordHash: await hashPassword(password),
      role: isAdminEmail(email) ? "admin" : "agent",
      plan: "trial",
      trialEndsAt: new Date(Date.now() + 14 * 864e5),
      inboxKey: shortCode(10),
    })
    .returning({ id: schema.users.id });

  await audit(user.id, "user.signup");
  await createSession(user.id);
  redirect("/app/welcome");
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const ip = clientIp(await headers());
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  const echo = { email: String(form.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ...echo };
  const { email, password } = parsed.data;

  if (!rateLimit(`login:${ip}`, 20, 15 * 60_000) || !rateLimit(`login:${email}`, 8, 15 * 60_000)) {
    return { error: "Too many attempts. Try again in a few minutes.", ...echo };
  }

  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "That email and password don't match.", ...echo };

  await audit(user.id, "user.login");
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
