import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { planById } from "@/lib/plans";

const TRIAL_AI_ACTIONS = 200;

export function monthKey(d = new Date()) {
  return d.toISOString().slice(0, 7);
}

export function aiLimitFor(plan: string): number {
  if (plan === "trial") return TRIAL_AI_ACTIONS;
  return planById(plan)?.limits.aiActions ?? TRIAL_AI_ACTIONS;
}

export async function aiUsage(userId: string) {
  const db = await getDb();
  const row = await db.query.usage.findFirst({
    where: and(eq(schema.usage.userId, userId), eq(schema.usage.month, monthKey())),
  });
  return row?.aiActions ?? 0;
}

/** Atomically reserve one AI action. Returns false if over the plan limit. */
export async function consumeAiAction(userId: string, plan: string): Promise<boolean> {
  const db = await getDb();
  const limit = aiLimitFor(plan);
  const month = monthKey();
  const rows = await db
    .insert(schema.usage)
    .values({ userId, month, aiActions: 1 })
    .onConflictDoUpdate({
      target: [schema.usage.userId, schema.usage.month],
      set: { aiActions: sql`${schema.usage.aiActions} + 1` },
      setWhere: sql`${schema.usage.aiActions} < ${limit}`,
    })
    .returning({ n: schema.usage.aiActions });
  return rows.length > 0;
}
