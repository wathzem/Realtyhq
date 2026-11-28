"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { audit, destroySession, requireUser } from "@/lib/server/auth";
import { verifyPassword } from "@/lib/server/password";
import type { FormState } from "../actions";

const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  brokerage: z.string().trim().max(160).optional().transform((v) => v || null),
  licenseState: z.string().trim().max(2).optional().transform((v) => v || null),
  phone: z.string().trim().max(40).optional().transform((v) => v || null),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await getDb();
  await db.update(schema.users).set({ ...parsed.data, updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  revalidatePath("/app", "layout");
  return { ok: "Saved" };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const row = await db.query.users.findFirst({ where: eq(schema.users.id, user.id) });
  if (!row || !(await verifyPassword(String(form.get("password") ?? ""), row.passwordHash))) {
    return { error: "Password is incorrect." };
  }
  await audit(null, "user.delete", "user", user.id);
  await destroySession();
  await db.delete(schema.users).where(eq(schema.users.id, user.id));
  redirect("/");
}
