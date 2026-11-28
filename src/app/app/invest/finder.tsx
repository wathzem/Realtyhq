"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, btnPrimary, inputCls, money } from "@/components/app/ui";
import { runListingSearch } from "./actions";

export function ListingFinder({ remaining }: { remaining: number }) {
  const [state, action, pending] = useActionState(runListingSearch, undefined);
  return (
    <div>
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_80px_1fr_100px_auto] sm:items-end">
        <Field label="ZIP code"><input name="zip" inputMode="numeric" maxLength={5} placeholder="45402" className={inputCls} /></Field>
        <Field label="or city"><input name="city" placeholder="Dayton" className={inputCls} /></Field>
        <Field label="State"><input name="state" maxLength={2} placeholder="OH" className={`${inputCls} uppercase`} /></Field>
        <Field label="Max price"><input name="maxPrice" inputMode="numeric" placeholder="$200,000" className={inputCls} /></Field>
        <Field label="Min beds">
          <select name="minBeds" className={inputCls} defaultValue="">
            <option value="">Any</option>
            {[1, 2, 3, 4].map((b) => <option key={b} value={b}>{b}+</option>)}
          </select>
        </Field>
        <button disabled={pending || remaining <= 0} className={btnPrimary}>{pending ? "Searching…" : "Search"}</button>
      </form>
      <p className="mt-2 text-xs text-fog">{remaining > 0 ? `${remaining} searches and lookups left this month.` : "No lookups left this month."} Listing data comes from a licensed provider and can be out of date.</p>
      {state?.error && <p className="mt-3 text-sm text-rose-300" role="alert">{state.error}</p>}
      {state?.results && (
        <div className="mt-5">
          <p className="mb-3 text-sm text-mist">{state.results.length ? `${state.results.length} homes for sale in ${state.query}, lowest price per sq ft first` : `No matching homes found in ${state.query}.`}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {[...state.results]
              .sort((a, b) => ppsf(a) - ppsf(b))
              .map((l) => {
                const q = new URLSearchParams();
                if (l.formattedAddress) q.set("address", l.formattedAddress);
                if (l.price) q.set("price", String(l.price));
                if (l.squareFootage) q.set("sqft", String(l.squareFootage));
                if (l.bedrooms) q.set("beds", String(l.bedrooms));
                if (l.bathrooms) q.set("baths", String(l.bathrooms));
                if (l.yearBuilt) q.set("year", String(l.yearBuilt));
                q.set("source", "mls");
                return (
                  <div key={l.id} className="rounded-2xl border border-line p-4">
                    <p className="text-sm text-white">{l.formattedAddress}</p>
                    <p className="mt-1 text-xs text-fog">
                      {[l.bedrooms && `${l.bedrooms} bd`, l.bathrooms && `${l.bathrooms} ba`, l.squareFootage && `${l.squareFootage.toLocaleString()} sq ft`, l.yearBuilt && `built ${l.yearBuilt}`, l.daysOnMarket != null && `${l.daysOnMarket} days listed`].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-white">{money(l.price)}{l.price && l.squareFootage ? <span className="ml-2 text-xs text-fog">${Math.round(l.price / l.squareFootage)}/sq ft</span> : null}</span>
                      <Link href={`/app/invest/new?${q}`} className="text-sm text-violet-200 hover:text-white">Analyze →</Link>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

function ppsf(l: { price: number | null; squareFootage: number | null }) {
  return l.price && l.squareFootage ? l.price / l.squareFootage : Number.POSITIVE_INFINITY;
}
