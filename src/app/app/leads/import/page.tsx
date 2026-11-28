import { requireUser } from "@/lib/server/auth";
import { Card, PageHeader } from "@/components/app/ui";
import { ImportForm } from "./import-form";

export default async function ImportPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Import contacts" sub="Upload a CSV from your current CRM, Google Contacts, Outlook or any spreadsheet." />
      <Card className="max-w-2xl">
        <ImportForm />
        <div className="mt-6 border-t border-line pt-5 text-sm text-mist">
          <p className="text-white">What we look for</p>
          <p className="mt-1.5">A header row with columns like <span className="text-white">First Name, Last Name, Name, Email, Phone, Source, Type, Notes, City</span>. Column names don&apos;t need to match exactly. Rows without a name are skipped.</p>
        </div>
      </Card>
    </>
  );
}
