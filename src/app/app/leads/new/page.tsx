import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { Card, PageHeader, btnGhost } from "@/components/app/ui";
import { ContactForm } from "../contact-form";
import { createContact } from "../../actions";

export default async function NewLead() {
  await requireUser();
  return (
    <>
      <PageHeader title="Add a client" sub="Only the first name is required. Add more any time." action={<Link href="/app/leads/import" className={btnGhost}>Import a spreadsheet</Link>} />
      <Card className="max-w-3xl"><ContactForm action={createContact} submitLabel="Add client" /></Card>
    </>
  );
}
