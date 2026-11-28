"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login, signup, type AuthState } from "./actions";

const field =
  "w-full rounded-2xl border border-line bg-white/[0.03] px-4 py-3.5 text-[15px] text-white placeholder:text-fog outline-none transition focus:border-violet-400/60 focus:bg-white/[0.05]";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, undefined);
  const next = useSearchParams().get("next") ?? "";

  return (
    <form action={action} className="grid gap-3">
      {mode === "signup" && (
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm text-mist">Full name</label>
          <input id="name" name="name" required autoComplete="name" defaultValue={state?.name} className={field} />
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm text-mist">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} className={field} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm text-mist">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 10 : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={field}
        />
        {mode === "signup" && <p className="mt-1.5 text-xs text-fog">At least 10 characters.</p>}
      </div>
      <input type="hidden" name="next" value={next} />
      {state?.error && (
        <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300" role="alert">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-full bg-white py-3.5 text-sm font-medium text-ink transition hover:bg-violet-100 disabled:opacity-60"
      >
        {pending ? "One moment…" : mode === "login" ? "Log in" : "Start 14-day trial"}
      </button>
      <p className="mt-3 text-center text-sm text-fog">
        {mode === "login" ? (
          <>New to RealtyHQ? <Link href="/signup" className="text-violet-300 hover:text-violet-200">Create an account</Link></>
        ) : (
          <>Already have an account? <Link href="/login" className="text-violet-300 hover:text-violet-200">Log in</Link></>
        )}
      </p>
    </form>
  );
}
