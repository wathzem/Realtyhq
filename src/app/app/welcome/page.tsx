import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { completeOnboarding } from "../actions";

export default async function Welcome() {
  const user = await requireUser();
  const steps = [
    { title: "Bring in your clients", body: "Import a CSV from your current CRM or phone contacts, or add people one at a time.", href: "/app/leads/import", cta: "Import contacts" },
    { title: "Add a deal you're working", body: "Enter the contract dates once. RealtyHQ tracks every contingency through closing.", href: "/app/deals/new", cta: "Add a deal" },
    { title: "Let it draft your follow-ups", body: "Open any client and tap Draft follow-up. You approve every message before it goes out.", href: "/app/leads/new", cta: "Add a client" },
  ];
  return (
    <div className="mx-auto max-w-2xl py-6">
      <p className="text-sm text-violet-300">Welcome to RealtyHQ</p>
      <h1 className="mt-2 font-display text-5xl leading-tight text-white">Nice to meet you, {user.name.split(" ")[0]}.</h1>
      <p className="mt-3 text-mist">Three quick steps and your AI employee is ready to work. You can do them in any order.</p>
      <ol className="mt-10 space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-4 rounded-3xl border border-line bg-panel p-6 sm:flex-row sm:items-center">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-violet-400/30 text-sm text-violet-200">{i + 1}</span>
            <div className="flex-1">
              <p className="text-white">{s.title}</p>
              <p className="mt-1 text-sm text-mist">{s.body}</p>
            </div>
            <Link href={s.href} className="shrink-0 rounded-full border border-line px-4 py-2 text-sm text-white hover:bg-white/5">{s.cta}</Link>
          </li>
        ))}
      </ol>
      <form action={completeOnboarding} className="mt-8">
        <button className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-violet-100">Go to my dashboard</button>
      </form>
    </div>
  );
}
