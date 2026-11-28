"use client";

import { useResetOnSuccess } from "@/components/app/use-reset";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { draftFollowUpAction, logActivity, setStage, type FormState } from "../../actions";
import { btnGhost, btnPrimary, inputCls } from "@/components/app/ui";

export function StageSelect({ id, stage }: { id: string; stage: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Stage"
      defaultValue={stage}
      disabled={pending}
      onChange={(e) => {
        const v = e.target.value;
        start(() => setStage(id, v));
      }}
      className={`${inputCls} w-auto rounded-full py-2 pr-8`}
    >
      <option value="new">New</option>
      <option value="contacted">Contacted</option>
      <option value="qualified">Qualified</option>
      <option value="active">Active</option>
      <option value="under_contract">Under contract</option>
      <option value="closed">Closed</option>
      <option value="nurture">Nurture</option>
      <option value="lost">Lost</option>
    </select>
  );
}

export function DraftButtons({ id, hasEmail, hasPhone }: { id: string; hasEmail: boolean; hasPhone: boolean }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormState>();
  const run = (channel: "email" | "sms") =>
    start(async () => {
      setResult(await draftFollowUpAction(id, channel));
    });
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => run("email")} disabled={pending || !hasEmail} className={btnPrimary} title={hasEmail ? "" : "Add an email first"}>
          {pending ? "Drafting…" : "Draft follow-up email"}
        </button>
        <button onClick={() => run("sms")} disabled={pending || !hasPhone} className={btnGhost} title={hasPhone ? "" : "Add a phone number first"}>
          Draft text
        </button>
      </div>
      {result?.error && <p className="mt-3 text-sm text-rose-300" role="alert">{result.error}</p>}
      {result?.ok && (
        <p className="mt-3 text-sm text-emerald-300" role="status">
          {result.ok}. <Link href="/app/inbox" className="underline">Review it now</Link>
        </p>
      )}
    </div>
  );
}

export function ActivityForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(logActivity.bind(null, id), undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form action={action} ref={ref} className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {[
          ["note", "Note"],
          ["call", "Call"],
          ["text", "Text"],
          ["email", "Email"],
          ["meeting", "Meeting"],
          ["showing", "Showing"],
        ].map(([v, l], i) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name="kind" value={v} defaultChecked={i === 0} className="peer sr-only" />
            <span className="block rounded-full border border-line px-3 py-1 text-xs text-mist transition peer-checked:border-violet-400/50 peer-checked:bg-violet-500/10 peer-checked:text-white">{l}</span>
          </label>
        ))}
      </div>
      <textarea name="body" rows={3} placeholder="What happened? What did they say?" className={inputCls} />
      <div className="flex flex-wrap items-center gap-3">
        <select name="followUpDays" defaultValue="" className={`${inputCls} w-auto`} aria-label="Next follow-up">
          <option value="">Don&apos;t change follow-up</option>
          <option value="1">Follow up tomorrow</option>
          <option value="3">Follow up in 3 days</option>
          <option value="7">Follow up in a week</option>
          <option value="14">Follow up in 2 weeks</option>
          <option value="30">Follow up in a month</option>
        </select>
        <button disabled={pending} className={btnPrimary}>{pending ? "Saving…" : "Log it"}</button>
        {state?.error && <span className="text-sm text-rose-300">{state.error}</span>}
      </div>
    </form>
  );
}
