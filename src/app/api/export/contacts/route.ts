import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getUser, audit } from "@/lib/server/auth";

const cell = (v: unknown) => {
  let s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // prevent spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET() {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const db = await getDb();
  const rows = await db.query.contacts.findMany({ where: eq(schema.contacts.userId, user.id), orderBy: [asc(schema.contacts.createdAt)] });
  const cols = ["firstName", "lastName", "email", "phone", "type", "stage", "source", "timeline", "budgetMin", "budgetMax", "preapproved", "areas", "preferences", "score", "lastContactedAt", "nextFollowUpAt", "createdAt"] as const;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  await audit(user.id, "contact.export", "contact", undefined, { count: rows.length });
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="realtyhq-contacts.csv"`,
      "cache-control": "no-store",
    },
  });
}
