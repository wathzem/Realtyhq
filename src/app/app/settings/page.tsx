import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { aiLimitFor, aiUsage } from "@/lib/server/usage";
import { planById } from "@/lib/plans";
import { Card, PageHeader, btnGhost } from "@/components/app/ui";
import { DeleteAccountForm, ProfileForm } from "./forms";

export default async function Settings() {
  const user = await requireUser();
  const db = await getDb();
  const row = (await db.query.users.findFirst({ where: eq(schema.users.id, user.id) }))!;
  const used = await aiUsage(user.id);
  const plan = planById(user.plan);
  const trialDays = user.trialEndsAt ? Math.max(0, Math.ceil((user.trialEndsAt.getTime() - Date.now()) / 864e5)) : 0;

  return (
    <>
      <PageHeader title="Settings" />
      <div className="max-w-3xl space-y-6">
        <Card>
          <h2 className="mb-5 text-sm font-medium text-white">Profile</h2>
          <ProfileForm initial={row} />
        </Card>
        <Card>
          <h2 id="billing" className="text-sm font-medium text-white">Plan and usage</h2>
          <p className="mt-2 text-sm text-mist">
            {user.plan === "trial" ? `Free trial, ${trialDays} days left.` : `${plan?.name ?? user.plan} plan.`} You&apos;ve used {used} of {aiLimitFor(user.plan).toLocaleString()} AI actions this month.
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-violet-300" style={{ width: `${Math.min(100, (used / aiLimitFor(user.plan)) * 100)}%` }} />
          </div>
          <p className="mt-4 text-xs text-fog">Paid plans open at launch. We&apos;ll email you before your trial ends. Nothing is charged automatically.</p>
        </Card>
        <Card>
          <h2 className="text-sm font-medium text-white">Your data</h2>
          <p className="mt-2 text-sm text-mist">Download all of your contacts as a spreadsheet any time.</p>
          <a href="/api/export/contacts" className={`${btnGhost} mt-4`}>Export contacts (CSV)</a>
        </Card>
        <Card className="border-rose-400/15">
          <h2 className="text-sm font-medium text-white">Delete account</h2>
          <p className="mt-2 mb-4 text-sm text-mist">Permanently deletes your account, clients, deals and drafts. This can&apos;t be undone.</p>
          <DeleteAccountForm />
        </Card>
      </div>
    </>
  );
}
