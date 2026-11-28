"use client";

import { useActionState } from "react";
import { deleteAccount, updateProfile } from "./actions";
import { Field, btnPrimary, inputCls } from "@/components/app/ui";

export function ProfileForm({ initial }: { initial: { name: string; brokerage: string | null; licenseState: string | null; phone: string | null } }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name"><input name="name" defaultValue={initial.name} className={inputCls} /></Field>
      <Field label="Phone"><input name="phone" defaultValue={initial.phone ?? ""} className={inputCls} /></Field>
      <Field label="Brokerage"><input name="brokerage" defaultValue={initial.brokerage ?? ""} className={inputCls} /></Field>
      <Field label="License state"><input name="licenseState" maxLength={2} placeholder="TX" defaultValue={initial.licenseState ?? ""} className={`${inputCls} uppercase`} /></Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className={btnPrimary}>{pending ? "Saving…" : "Save"}</button>
        {state?.ok && <span className="text-sm text-emerald-300">{state.ok}</span>}
        {state?.error && <span className="text-sm text-rose-300">{state.error}</span>}
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="flex flex-col gap-2 sm:flex-row">
      <input name="password" type="password" placeholder="Confirm with your password" autoComplete="current-password" className={inputCls} />
      <button disabled={pending} className="shrink-0 rounded-full border border-rose-400/40 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/10">Delete my account</button>
      {state?.error && <span className="self-center text-sm text-rose-300">{state.error}</span>}
    </form>
  );
}
