import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { Card, PageHeader } from "@/components/app/ui";
import { NewDealForm } from "../deal-forms";

export default async function NewDeal({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  const user = await requireUser();
  const { contact } = await searchParams;
  const db = await getDb();
  const contacts = await db
    .select({ id: schema.contacts.id, first: schema.contacts.firstName, last: schema.contacts.lastName })
    .from(schema.contacts)
    .where(eq(schema.contacts.userId, user.id))
    .orderBy(asc(schema.contacts.firstName))
    .limit(1000);
  return (
    <>
      <PageHeader title="New deal" sub="Track a transaction from contract to close." />
      <Card className="max-w-3xl">
        <NewDealForm contacts={contacts.map((c) => ({ id: c.id, name: `${c.first} ${c.last ?? ""}`.trim() }))} defaultContact={contact} />
      </Card>
    </>
  );
}
