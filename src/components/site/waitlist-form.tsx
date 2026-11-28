"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { US_STATES, CONSENT_TEXT } from "@/lib/waitlist";

const ATTR_KEY = "rhq_attr";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

type Attr = Partial<Record<(typeof UTM)[number] | "ref" | "landing_path", string>>;

function readAttribution(): Attr {
  try {
    return JSON.parse(localStorage.getItem(ATTR_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Persists first-touch UTMs and the latest referral code across page views. */
function useCaptureAttribution() {
  const params = useSearchParams();
  useEffect(() => {
    let stored: Attr = {};
    try {
      stored = JSON.parse(localStorage.getItem(ATTR_KEY) ?? "{}");
    } catch {}
    const fresh: Attr = {};
    for (const k of UTM) {
      const v = params.get(k);
      if (v) fresh[k] = v;
    }
    const ref = params.get("ref");
    if (ref) fresh.ref = ref;
    // First touch wins for UTMs, latest referral code wins.
    const merged: Attr = { landing_path: window.location.pathname + window.location.search, ...fresh, ...stored };
    if (fresh.ref) merged.ref = fresh.ref;
    try {
      localStorage.setItem(ATTR_KEY, JSON.stringify(merged));
    } catch {}
  }, [params]);
}

type Result = { referralUrl?: string; referrals?: number; existing?: boolean };

const field =
  "w-full rounded-2xl border border-line bg-white/[0.03] px-4 py-3.5 text-[15px] text-white placeholder:text-fog outline-none transition focus:border-violet-400/60 focus:bg-white/[0.05]";

export function WaitlistForm() {
  useCaptureAttribution();
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const attr = readAttribution();
    setStatus("sending");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: f.get("name"),
          email: f.get("email"),
          role: f.get("role"),
          state: f.get("state"),
          brokerage: f.get("brokerage") || undefined,
          marketingConsent: f.get("consent") === "on",
          website: f.get("website") || undefined,
          ref: attr.ref,
          utmSource: attr.utm_source,
          utmMedium: attr.utm_medium,
          utmCampaign: attr.utm_campaign,
          utmTerm: attr.utm_term,
          utmContent: attr.utm_content,
          landingPath: attr.landing_path,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setResult(data);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStatus("idle");
    }
  }

  if (status === "done" && result) {
    return (
      <div className="animate-rise mx-auto max-w-md text-center" role="status">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-violet-400/15 text-violet-200">
          <svg viewBox="0 0 16 16" className="h-5 w-5" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        {result.existing ? (
          <>
            <p className="mt-5 text-lg text-white">You&apos;re already on the list.</p>
            <p className="mt-2 text-sm text-mist">We&apos;ll be in touch as soon as your spot opens.</p>
          </>
        ) : (
          <>
            <p className="mt-5 text-lg text-white">You&apos;re on the list.</p>
            <p className="mt-2 text-sm text-mist">
              Share your link with agents you know. Every agent who joins moves you up the list and earns you a free month at launch.
            </p>
            <div className="mt-6 flex items-center gap-2 rounded-2xl border border-line bg-white/[0.03] p-1.5 pl-4">
              <span className="min-w-0 flex-1 truncate text-left text-sm text-white" data-testid="referral-url">{result.referralUrl}</span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(result.referralUrl ?? "");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-ink"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-3 text-xs text-fog">{result.referrals ?? 0} agents joined with your link so far</p>
          </>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto grid max-w-xl gap-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sr-only" htmlFor="wl-name">Name</label>
        <input id="wl-name" name="name" required autoComplete="name" placeholder="Your name" className={field} />
        <label className="sr-only" htmlFor="wl-email">Email</label>
        <input id="wl-email" name="email" type="email" required autoComplete="email" placeholder="you@brokerage.com" className={field} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sr-only" htmlFor="wl-role">Role</label>
        <select id="wl-role" name="role" required defaultValue="" className={`${field} appearance-none invalid:text-fog`}>
          <option value="" disabled>I am a…</option>
          <option value="solo_agent">Solo agent</option>
          <option value="team_lead">Team lead</option>
          <option value="broker">Broker or owner</option>
        </select>
        <label className="sr-only" htmlFor="wl-state">State</label>
        <select id="wl-state" name="state" required defaultValue="" className={`${field} appearance-none invalid:text-fog`}>
          <option value="" disabled>State</option>
          {US_STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <label className="sr-only" htmlFor="wl-brokerage">Brokerage (optional)</label>
      <input id="wl-brokerage" name="brokerage" autoComplete="organization" placeholder="Brokerage (optional)" className={field} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label className="mt-1 flex cursor-pointer items-start gap-3 text-left text-sm text-mist">
        <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 shrink-0 accent-violet-500" />
        <span>{CONSENT_TEXT}</span>
      </label>
      {error && <p className="text-sm text-rose-300" role="alert">{error}</p>}
      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-2 rounded-full bg-white py-3.5 text-sm font-medium text-ink transition hover:bg-violet-100 disabled:opacity-60"
      >
        {status === "sending" ? "Joining…" : "Join early access"}
      </button>
      <p className="text-center text-xs text-fog">
        We use your details only to manage early access. See our <a href="/privacy" className="underline hover:text-mist">privacy policy</a>.
      </p>
    </form>
  );
}
