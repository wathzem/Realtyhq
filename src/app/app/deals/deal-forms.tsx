"use client";

import { useResetOnSuccess } from "@/components/app/use-reset";
import { useActionState } from "react";
import { createDeal, addDeadline } from "./actions";
import { Field, btnPrimary, inputCls } from "@/components/app/ui";

export function NewDealForm({ contacts, defaultContact }: { contacts: { id: string; name: string }[]; defaultContact?: string }) {
  const [state, action, pending] = useActionState(createDeal, undefined);
  return (
    <form action={action} className="grid gap-4">
      <Field label="Property address"><input name="propertyAddress" required className={inputCls} placeholder="123 Main St, Austin, TX" /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="You represent">
          <select name="side" className={inputCls} defaultValue="buyer">
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
            <option value="dual">Both sides</option>
          </select>
        </Field>
        <Field label="Status">
          <select name="status" className={inputCls} defaultValue="under_contract">
            <option value="pre_contract">Pre-contract</option>
            <option value="under_contract">Under contract</option>
            <option value="closed">Closed</option>
          </select>
        </Field>
        <Field label="Client">
          <select name="contactId" className={inputCls} defaultValue={defaultContact ?? ""}>
            <option value="">None</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Price"><input name="price" inputMode="numeric" placeholder="$" className={inputCls} /></Field>
        <Field label="Your commission %"><input name="commissionPct" inputMode="decimal" placeholder="2.5" className={inputCls} /></Field>
        <Field label="Or flat fee"><input name="commissionFlat" inputMode="numeric" placeholder="$" className={inputCls} /></Field>
      </div>
      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-2 text-xs text-mist">Key dates from the contract</legend>
        <p className="mb-4 text-xs text-fog">Copy these from the signed agreement. RealtyHQ calculates the deadlines and reminds you.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Acceptance (effective) date"><input name="acceptanceDate" type="date" className={inputCls} /></Field>
          <Field label="Closing date"><input name="closingDate" type="date" className={inputCls} /></Field>
          <Field label="Inspection period (days)"><input name="inspectionDays" inputMode="numeric" placeholder="10" className={inputCls} /></Field>
          <Field label="Appraisal period (days)"><input name="appraisalDays" inputMode="numeric" placeholder="17" className={inputCls} /></Field>
          <Field label="Financing period (days)"><input name="financingDays" inputMode="numeric" placeholder="21" className={inputCls} /></Field>
        </div>
      </fieldset>
      {state?.error && <p className="text-sm text-rose-300" role="alert">{state.error}</p>}
      <div><button disabled={pending} className={btnPrimary}>{pending ? "Saving…" : "Create deal"}</button></div>
    </form>
  );
}

export function AddDeadlineForm({ dealId }: { dealId: string }) {
  const [state, action, pending] = useActionState(addDeadline.bind(null, dealId), undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form action={action} ref={ref} className="flex flex-col gap-2 sm:flex-row">
      <input name="label" placeholder="e.g. Earnest money due" className={inputCls} aria-label="Deadline" />
      <input name="dueDate" type="date" className={`${inputCls} sm:w-44`} aria-label="Due date" />
      <button disabled={pending} className={`${btnPrimary} shrink-0`}>Add</button>
      {state?.error && <span className="self-center text-sm text-rose-300">{state.error}</span>}
    </form>
  );
}
