"use client";

import { useActionState } from "react";
import { importContacts } from "../../actions";
import { btnPrimary } from "@/components/app/ui";

export function ImportForm() {
  const [state, action, pending] = useActionState(importContacts, undefined);
  return (
    <form action={action} className="grid gap-4">
      <input
        type="file"
        name="file"
        accept=".csv,text/csv"
        required
        className="block w-full rounded-2xl border border-dashed border-line bg-white/[0.02] p-6 text-sm text-mist file:mr-4 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink"
      />
      {state?.error && <p className="text-sm text-rose-300" role="alert">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-300" role="status">{state.ok}</p>}
      <div><button disabled={pending} className={btnPrimary}>{pending ? "Importing…" : "Import contacts"}</button></div>
    </form>
  );
}
