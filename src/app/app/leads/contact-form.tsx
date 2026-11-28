"use client";

import { useActionState } from "react";
import type { FormState } from "../actions";
import { Field, inputCls, btnPrimary } from "@/components/app/ui";
import { TIMELINES } from "@/lib/crm/score";

type Contact = {
  firstName?: string; lastName?: string | null; email?: string | null; phone?: string | null;
  type?: string; stage?: string; source?: string | null; timeline?: string | null;
  budgetMin?: number | null; budgetMax?: number | null; preapproved?: boolean | null;
  areas?: string | null; preferences?: string | null;
};

export function ContactForm({
  action,
  initial = {},
  submitLabel,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  initial?: Contact;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const c = initial;
  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name"><input name="firstName" required defaultValue={c.firstName} className={inputCls} /></Field>
        <Field label="Last name"><input name="lastName" defaultValue={c.lastName ?? ""} className={inputCls} /></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={c.email ?? ""} className={inputCls} /></Field>
        <Field label="Phone"><input name="phone" type="tel" defaultValue={c.phone ?? ""} className={inputCls} /></Field>
        <Field label="Looking to">
          <select name="type" defaultValue={c.type ?? "buyer"} className={inputCls}>
            <option value="buyer">Buy</option>
            <option value="seller">Sell</option>
            <option value="both">Buy and sell</option>
            <option value="past_client">Past client</option>
            <option value="sphere">Sphere of influence</option>
            <option value="vendor">Vendor or partner</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Stage">
          <select name="stage" defaultValue={c.stage ?? "new"} className={inputCls}>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="active">Active</option>
            <option value="under_contract">Under contract</option>
            <option value="closed">Closed</option>
            <option value="nurture">Nurture</option>
            <option value="lost">Lost</option>
          </select>
        </Field>
        <Field label="Timeline">
          <select name="timeline" defaultValue={c.timeline ?? ""} className={inputCls}>
            <option value="">Not sure yet</option>
            {TIMELINES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Lead source"><input name="source" placeholder="Zillow, open house, referral…" defaultValue={c.source ?? ""} className={inputCls} /></Field>
        <Field label="Budget from"><input name="budgetMin" inputMode="numeric" placeholder="$" defaultValue={c.budgetMin ?? ""} className={inputCls} /></Field>
        <Field label="Budget up to"><input name="budgetMax" inputMode="numeric" placeholder="$" defaultValue={c.budgetMax ?? ""} className={inputCls} /></Field>
        <Field label="Pre-approved?">
          <select name="preapproved" defaultValue={c.preapproved == null ? "" : c.preapproved ? "yes" : "no"} className={inputCls}>
            <option value="">Unknown</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </Field>
        <Field label="Areas of interest"><input name="areas" placeholder="Cities, zip codes, school districts" defaultValue={c.areas ?? ""} className={inputCls} /></Field>
      </div>
      <Field label="What they're looking for" hint="Beds, baths, must-haves, deal-breakers. RealtyHQ uses this to personalize follow-ups.">
        <textarea name="preferences" rows={3} defaultValue={c.preferences ?? ""} className={inputCls} />
      </Field>
      {state?.error && <p className="text-sm text-rose-300" role="alert">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-300" role="status">{state.ok}</p>}
      <div><button disabled={pending} className={btnPrimary}>{pending ? "Saving…" : submitLabel}</button></div>
    </form>
  );
}
