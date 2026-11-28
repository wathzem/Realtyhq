"use client";

import { useActionState, useState, useTransition } from "react";
import { analyzeDeal, CONDITIONS, REPAIR_ITEMS, parseListingText, type Comp, type RepairLine } from "@/lib/investing/analyze";
import type { AnalysisInput } from "@/lib/investing/schema";
import { SOURCE_OPTIONS, sourceById } from "@/lib/investing/sources";
import type { RehabReview } from "@/lib/server/ai-rehab";
import { Field, btnGhost, btnPrimary, inputCls, money } from "@/components/app/ui";
import { runPropertyLookup, runRehabReview, saveAnalysis, type LookupState, type ReviewState } from "./actions";

type Props = {
  id: string | null;
  initial: AnalysisInput;
  initialReview: RehabReview | null;
  initialSources: string[];
  lookupsEnabled: boolean;
  aiEnabled: boolean;
};

const fmt = (v: number | null | undefined) => (v == null || v === 0 ? "" : v.toLocaleString("en-US"));
const parseNum = (s: string) => {
  const v = Number(s.replace(/[^0-9.]/g, ""));
  return s.trim() === "" || !Number.isFinite(v) ? null : v;
};

function NumInput({ value, onChange, placeholder, prefix, suffix, name, label }: { value: number | null | undefined; onChange: (v: number | null) => void; placeholder?: string; prefix?: string; suffix?: string; name?: string; label?: string }) {
  const [text, setText] = useState(fmt(value));
  const [seen, setSeen] = useState(value);
  // Sync when the value changes from outside (paste, lookup, AI), not while typing.
  if (value !== seen) {
    setSeen(value);
    if (value !== parseNum(text)) setText(fmt(value));
  }
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-fog">{prefix}</span>}
      <input
        name={name}
        aria-label={label}
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          const v = parseNum(e.target.value);
          setSeen(v);
          onChange(v);
        }}
        onBlur={() => setText(fmt(parseNum(text)))}
        className={`${inputCls} ${prefix ? "pl-7" : ""} ${suffix ? "pr-10" : ""}`}
      />
      {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-fog">{suffix}</span>}
    </div>
  );
}

function Section({ step, title, sub, children }: { step: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-panel p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-500/15 text-xs font-medium text-violet-200">{step}</span>
        <div>
          <h2 className="text-white">{title}</h2>
          {sub && <p className="mt-0.5 text-sm text-mist">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

const GRADE_STYLE: Record<string, string> = {
  strong: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  maybe: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  pass: "border-rose-400/30 bg-rose-500/10 text-rose-200",
  incomplete: "border-line bg-white/[0.03] text-mist",
};

/** Shrink photos in the browser so uploads are fast and cheap to analyze. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.78));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function Analyzer({ id, initial, initialReview, initialSources, lookupsEnabled, aiEnabled }: Props) {
  const [i, setI] = useState<AnalysisInput>(initial);
  const set = <K extends keyof AnalysisInput>(k: K, v: AnalysisInput[K]) => setI((p) => ({ ...p, [k]: v }));
  const [review, setReview] = useState<RehabReview | null>(initialReview);
  const [dataSources, setDataSources] = useState<string[]>(initialSources);
  const [paste, setPaste] = useState("");
  const [pasteMsg, setPasteMsg] = useState<string | null>(null);
  const [repairMode, setRepairMode] = useState<"condition" | "items">((initial.repairItems?.length ?? 0) > 0 || (initial.customRepairs?.length ?? 0) > 0 ? "items" : "condition");
  const [saveState, saveAction, saving] = useActionState(saveAnalysis.bind(null, id), undefined);
  const [reviewState, setReviewState] = useState<ReviewState>(undefined);
  const [reviewing, startReview] = useTransition();
  const [lookupState, setLookupState] = useState<LookupState>(undefined);
  const [looking, startLookup] = useTransition();
  const [photos, setPhotos] = useState<File[]>([]);
  const source = sourceById(i.sourceId);

  function applyReview(res: ReviewState) {
    setReviewState(res);
    if (!res?.review) return;
    setReview(res.review);
    setRepairMode("items");
    setI((p) => ({ ...p, customRepairs: res.review!.lines }));
  }

  function applyLookup(res: LookupState) {
    setLookupState(res);
    const v = res?.value;
    if (!v) return;
    setI((p) => ({
      ...p,
      sqft: p.sqft ?? v.subject?.squareFootage ?? null,
      beds: p.beds ?? v.subject?.bedrooms ?? null,
      baths: p.baths ?? v.subject?.bathrooms ?? null,
      yearBuilt: p.yearBuilt ?? (v.subject?.yearBuilt ? Math.round(v.subject.yearBuilt) : null),
      comps: [...(p.comps ?? []).filter((c) => c.source !== "RentCast"), ...v.comps.slice(0, 10)],
      monthlyRent: p.monthlyRent ?? res?.rent?.rent ?? null,
    }));
    setDataSources((s) => (s.includes("rentcast") ? s : [...s, "rentcast"]));
  }

  function applyPaste() {
    const f = parseListingText(paste);
    const found = Object.keys(f);
    if (!found.length) {
      setPasteMsg("Couldn't find beds, baths, square feet or price in that text. Enter them below.");
      return;
    }
    setI((p) => ({
      ...p,
      purchasePrice: f.price ?? p.purchasePrice,
      beds: f.beds ?? p.beds,
      baths: f.baths ?? p.baths,
      sqft: f.sqft ?? p.sqft,
      yearBuilt: f.yearBuilt ?? p.yearBuilt,
      annualTaxes: f.taxes ?? p.annualTaxes,
      monthlyHoa: f.hoa ?? p.monthlyHoa,
      monthlyRent: f.rent ?? p.monthlyRent,
      notes: p.notes ? p.notes : paste.slice(0, 5000),
    }));
    setPasteMsg(`Filled in ${found.length} detail${found.length > 1 ? "s" : ""} from the text. Double-check them below.`);
  }

  const toggleItem = (itemId: string) =>
    setI((p) => {
      const has = p.repairItems?.some((r) => r.id === itemId);
      return { ...p, repairItems: has ? p.repairItems!.filter((r) => r.id !== itemId) : [...(p.repairItems ?? []), { id: itemId, qty: 1 }] };
    });

  const setComp = (idx: number, patch: Partial<Comp>) => setI((p) => ({ ...p, comps: (p.comps ?? []).map((c, j) => (j === idx ? { ...c, ...patch } : c)) }));
  const setLine = (idx: number, patch: Partial<RepairLine>) => setI((p) => ({ ...p, customRepairs: (p.customRepairs ?? []).map((c, j) => (j === idx ? { ...c, ...patch } : c)) }));

  // In condition mode the itemized lists are ignored by the math, so clear them on save.
  const saved: AnalysisInput = repairMode === "condition" ? { ...i, repairItems: [], customRepairs: [] } : { ...i, condition: i.condition ?? null };
  const live = analyzeDeal(saved);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
      <div className="space-y-6">
        <Section step={1} title="The property" sub="Type the details, or paste a listing description you're allowed to use.">
          <details className="mb-5 rounded-2xl border border-line p-4" open={!id && !i.address}>
            <summary className="cursor-pointer text-sm text-violet-200">Paste listing text to fill this in</summary>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={4} placeholder="e.g. 3 bd, 2 ba, 1,450 sq ft ranch, built in 1962. Listed at $189,900. Needs a new roof and kitchen update." className={`${inputCls} mt-3`} aria-label="Listing text" />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button type="button" onClick={applyPaste} className={btnGhost}>Fill in details</button>
              {pasteMsg && <p className="text-xs text-mist" role="status">{pasteMsg}</p>}
            </div>
            <p className="mt-2 text-xs text-fog">RealtyHQ only copies numbers that are written in the text. It never guesses property facts.</p>
          </details>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Address">
                <input name="address" value={i.address} onChange={(e) => set("address", e.target.value)} className={inputCls} placeholder="123 Main St, Dayton, OH 45402" />
              </Field>
            </div>
            <Field label="Asking price or your offer"><NumInput name="purchasePrice" value={i.purchasePrice || null} onChange={(v) => set("purchasePrice", v ?? 0)} prefix="$" placeholder="150,000" /></Field>
            <Field label="Square feet"><NumInput name="sqft" value={i.sqft} onChange={(v) => set("sqft", v)} placeholder="1,400" /></Field>
            <div className="grid grid-cols-3 gap-3 sm:col-span-2">
              <Field label="Beds"><NumInput name="beds" value={i.beds} onChange={(v) => set("beds", v)} placeholder="3" /></Field>
              <Field label="Baths"><NumInput name="baths" value={i.baths} onChange={(v) => set("baths", v)} placeholder="2" /></Field>
              <Field label="Year built"><NumInput name="yearBuilt" value={i.yearBuilt} onChange={(v) => set("yearBuilt", v ? Math.round(v) : null)} placeholder="1965" /></Field>
            </div>
            <Field label="Where you found it">
              <select name="sourceId" value={i.sourceId ?? ""} onChange={(e) => set("sourceId", e.target.value)} className={inputCls}>
                {SOURCE_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </Field>
            <Field label="Listing link (optional)">
              <input name="listingUrl" value={i.listingUrl ?? ""} onChange={(e) => set("listingUrl", e.target.value.trim())} className={inputCls} placeholder="https://" />
            </Field>
          </div>
          {source && (
            <div className="mt-4 rounded-2xl border border-violet-400/20 bg-violet-500/[0.06] p-4 text-sm">
              <p className="text-violet-100">{source.name}: buying rules</p>
              <p className="mt-1 text-mist">{source.investorRule}</p>
              <p className="mt-1 text-xs text-fog">Rules change. Confirm on <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline">the official site</a> before you bid.</p>
            </div>
          )}
          {lookupsEnabled && (
            <form action={(fd) => startLookup(async () => applyLookup(await runPropertyLookup(undefined, fd)))} className="mt-4 flex flex-wrap items-center gap-3">
              <input type="hidden" name="address" value={i.address} />
              <input type="hidden" name="beds" value={i.beds ?? ""} />
              <input type="hidden" name="baths" value={i.baths ?? ""} />
              <input type="hidden" name="sqft" value={i.sqft ?? ""} />
              <input type="hidden" name="withRent" value="1" />
              <button disabled={looking} className={btnGhost}>{looking ? "Looking up…" : "Look up comps and rent"}</button>
              <span className="text-xs text-fog">Uses licensed public data. Counts toward your monthly lookups.</span>
              {lookupState?.error && <p className="w-full text-sm text-rose-300" role="alert">{lookupState.error}</p>}
              {lookupState?.value && (
                <p className="w-full text-sm text-mist" role="status">
                  Added {lookupState.value.comps.length} nearby comps
                  {lookupState.value.value ? <> · automated value estimate {money(lookupState.value.value)} ({money(lookupState.value.low)} to {money(lookupState.value.high)})</> : null}
                  {lookupState.rent?.rent ? <> · rent estimate {money(lookupState.rent.rent)}/mo</> : null}. These are estimates. Verify them.
                </p>
              )}
            </form>
          )}
        </Section>

        <Section step={2} title="Repairs" sub="Pick the overall condition for a quick budget, or list the repairs.">
          <div className="mb-4 inline-flex rounded-full border border-line p-1 text-sm">
            <button type="button" onClick={() => setRepairMode("condition")} className={`rounded-full px-3 py-1.5 ${repairMode === "condition" ? "bg-white text-ink" : "text-mist"}`}>Quick estimate</button>
            <button type="button" onClick={() => setRepairMode("items")} className={`rounded-full px-3 py-1.5 ${repairMode === "items" ? "bg-white text-ink" : "text-mist"}`}>List repairs</button>
          </div>
          {repairMode === "condition" ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {CONDITIONS.map((c) => (
                <label key={c.id} className={`cursor-pointer rounded-2xl border p-3.5 transition ${i.condition === c.id ? "border-violet-400/60 bg-violet-500/10" : "border-line hover:border-white/20"}`}>
                  <input type="radio" name="condition" value={c.id} checked={i.condition === c.id} onChange={() => set("condition", c.id)} className="sr-only" />
                  <span className="block text-sm text-white">{c.label}</span>
                  <span className="block text-xs text-fog">{c.hint}</span>
                  <span className="mt-1 block text-xs text-mist">${c.perSqft[0]} to ${c.perSqft[1]} per sq ft</span>
                </label>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-2 sm:grid-cols-2">
                {REPAIR_ITEMS.map((r) => {
                  const picked = i.repairItems?.find((x) => x.id === r.id);
                  return (
                    <div key={r.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${picked ? "border-violet-400/50 bg-violet-500/10" : "border-line"}`}>
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                        <input type="checkbox" checked={!!picked} onChange={() => toggleItem(r.id)} className="accent-violet-400" />
                        <span className="truncate text-white">{r.label}</span>
                      </label>
                      {picked && r.id === "bathroom" ? (
                        <select aria-label="Number of bathrooms" value={picked.qty ?? 1} onChange={(e) => setI((p) => ({ ...p, repairItems: p.repairItems!.map((x) => (x.id === r.id ? { ...x, qty: Number(e.target.value) } : x)) }))} className="rounded-lg border border-line bg-ink px-1.5 py-0.5 text-xs text-white">
                          {[1, 2, 3, 4].map((q) => <option key={q} value={q}>×{q}</option>)}
                        </select>
                      ) : (
                        <span className="shrink-0 text-xs text-fog">{r.unit === "sqft" ? `$${r.low}-${r.high}/sq ft` : `${money(r.low)}+`}</span>
                      )}
                    </div>
                  );
                })}
              </div>
              {(i.customRepairs?.length ?? 0) > 0 && (
                <div>
                  <p className="mb-2 text-xs text-mist">{review?.generatedBy && review.generatedBy !== "keywords" ? "Suggested from your photos (edit anything)" : "Other repairs"}</p>
                  <div className="space-y-2">
                    {i.customRepairs!.map((l, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_92px_92px_28px] items-center gap-2">
                        <input aria-label="Repair" value={l.label} onChange={(e) => setLine(idx, { label: e.target.value })} className={`${inputCls} py-2`} title={l.note} />
                        <NumInput label="Low cost" value={l.low} onChange={(v) => setLine(idx, { low: v ?? 0 })} prefix="$" />
                        <NumInput label="High cost" value={l.high} onChange={(v) => setLine(idx, { high: v ?? 0 })} prefix="$" />
                        <button type="button" aria-label="Remove repair" onClick={() => setI((p) => ({ ...p, customRepairs: p.customRepairs!.filter((_, j) => j !== idx) }))} className="text-fog hover:text-rose-300">×</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button type="button" onClick={() => setI((p) => ({ ...p, customRepairs: [...(p.customRepairs ?? []), { label: "", low: 0, high: 0 }] }))} className="text-sm text-violet-200 hover:text-white">+ Add a repair</button>
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-line p-4">
            <p className="text-sm text-white">Estimate repairs from photos</p>
            <p className="mt-0.5 text-xs text-mist">
              {aiEnabled ? "Add up to 6 photos and a few notes. AI suggests repairs and costs. Photos are not saved." : "Describe what needs work and RealtyHQ suggests repair items. Photo review turns on when AI is connected."}
            </p>
            <form
              action={(fd) =>
                startReview(async () => {
                  fd.delete("photos");
                  for (const p of photos) fd.append("photos", await shrink(p));
                  applyReview(await runRehabReview(undefined, fd));
                })
              }
              className="mt-3 space-y-3"
            >
              {aiEnabled && (
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 6))} className="block w-full text-sm text-mist file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white" aria-label="Property photos" />
              )}
              <textarea name="notes" value={i.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={3} className={inputCls} placeholder="e.g. Roof is about 25 years old, dated kitchen, carpet throughout, one bathroom needs a full redo." aria-label="Condition notes" />
              <input type="hidden" name="sqft" value={i.sqft ?? ""} />
              <input type="hidden" name="yearBuilt" value={i.yearBuilt ?? ""} />
              <input type="hidden" name="beds" value={i.beds ?? ""} />
              <input type="hidden" name="baths" value={i.baths ?? ""} />
              <input type="hidden" name="regionalFactor" value={i.regionalFactor ?? 1} />
              <button disabled={reviewing} className={btnGhost}>{reviewing ? "Reviewing…" : "Suggest repairs"}</button>
              {reviewState?.error && <p className="text-sm text-rose-300" role="alert">{reviewState.error}</p>}
            </form>
            {review && review.observations.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-mist">
                {review.observations.map((o, k) => <li key={k}>{o}</li>)}
              </ul>
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Local cost level" hint="1.0 is the US average. Use 1.2 for pricier metros, 0.9 for lower-cost areas.">
              <NumInput value={i.regionalFactor ?? 1} onChange={(v) => set("regionalFactor", v ?? 1)} suffix="×" />
            </Field>
            <Field label="Cushion for surprises"><NumInput value={i.contingencyPct ?? 10} onChange={(v) => set("contingencyPct", v ?? 0)} suffix="%" /></Field>
          </div>
        </Section>

        <Section step={3} title="Value after repairs (ARV)" sub="What it should sell for once fixed. Use recent sales of similar, updated homes nearby.">
          <Field label="Your ARV (optional)" hint="Leave blank to calculate it from the comps below.">
            <NumInput name="arv" value={i.arv} onChange={(v) => set("arv", v)} prefix="$" placeholder="From comps" />
          </Field>
          <div className="mt-5">
            <p className="mb-2 text-xs text-mist">Comparable sales</p>
            {(i.comps?.length ?? 0) === 0 && <p className="mb-3 text-sm text-fog">No comps yet. Add 3 or more recent sales of updated homes within about a mile.</p>}
            <div className="space-y-2">
              {(i.comps ?? []).map((c, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1.6fr_1fr_0.8fr_0.9fr_24px] sm:items-center sm:border-0 sm:p-0">
                  <input aria-label="Comp address" value={c.address} onChange={(e) => setComp(idx, { address: e.target.value })} className={`${inputCls} col-span-2 py-2 sm:col-span-1`} placeholder="Address" />
                  <NumInput label="Comp price" value={c.price || null} onChange={(v) => setComp(idx, { price: v ?? 0 })} prefix="$" placeholder="Price" />
                  <NumInput label="Comp square feet" value={c.sqft} onChange={(v) => setComp(idx, { sqft: v })} placeholder="Sq ft" />
                  <select aria-label="Comp status" value={c.status ?? "sold"} onChange={(e) => setComp(idx, { status: e.target.value as "sold" | "listed" })} className={`${inputCls} py-2`}>
                    <option value="sold">Sold</option>
                    <option value="listed">Asking</option>
                  </select>
                  <button type="button" aria-label="Remove comp" onClick={() => setI((p) => ({ ...p, comps: p.comps!.filter((_, j) => j !== idx) }))} className="justify-self-end text-fog hover:text-rose-300">×</button>
                  {c.source && <span className="col-span-2 text-[11px] text-fog sm:col-span-5">From {c.source}{c.date ? ` · ${c.date}` : ""}</span>}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setI((p) => ({ ...p, comps: [...(p.comps ?? []), { address: "", price: 0, sqft: null, status: "sold" }] }))} className="mt-3 text-sm text-violet-200 hover:text-white">+ Add a comp</button>
          </div>
        </Section>

        <Section step={4} title="Rental numbers" sub="Optional. Fill this in to see if it works as a rental instead of a flip.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Monthly rent"><NumInput name="monthlyRent" value={i.monthlyRent} onChange={(v) => set("monthlyRent", v)} prefix="$" placeholder="1,800" /></Field>
            <Field label="Property taxes / year"><NumInput value={i.annualTaxes} onChange={(v) => set("annualTaxes", v)} prefix="$" placeholder="Estimated" /></Field>
            <Field label="Insurance / year"><NumInput value={i.annualInsurance} onChange={(v) => set("annualInsurance", v)} prefix="$" placeholder="Estimated" /></Field>
            <Field label="HOA / month"><NumInput value={i.monthlyHoa} onChange={(v) => set("monthlyHoa", v)} prefix="$" placeholder="0" /></Field>
            <Field label="Down payment"><NumInput value={i.downPaymentPct ?? 25} onChange={(v) => set("downPaymentPct", v ?? 0)} suffix="%" /></Field>
            <Field label="Mortgage rate"><NumInput value={i.mortgageRatePct ?? 7} onChange={(v) => set("mortgageRatePct", v ?? 0)} suffix="%" /></Field>
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-mist hover:text-white">Expense assumptions</summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-4">
              <Field label="Vacancy"><NumInput value={i.vacancyPct ?? 8} onChange={(v) => set("vacancyPct", v ?? 0)} suffix="%" /></Field>
              <Field label="Management"><NumInput value={i.managementPct ?? 10} onChange={(v) => set("managementPct", v ?? 0)} suffix="%" /></Field>
              <Field label="Maintenance"><NumInput value={i.maintenancePct ?? 5} onChange={(v) => set("maintenancePct", v ?? 0)} suffix="%" /></Field>
              <Field label="Big repairs saving"><NumInput value={i.capexPct ?? 5} onChange={(v) => set("capexPct", v ?? 0)} suffix="%" /></Field>
            </div>
          </details>
        </Section>

        <Section step={5} title="Flip costs" sub="Sensible defaults are filled in. Change anything that's different for you.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Months to fix and sell"><NumInput value={i.holdMonths ?? 6} onChange={(v) => set("holdMonths", v ?? 0)} /></Field>
            <Field label="Buying closing costs"><NumInput value={i.buyClosingPct ?? 2} onChange={(v) => set("buyClosingPct", v ?? 0)} suffix="%" /></Field>
            <Field label="Selling costs" hint="Agent commissions and closing"><NumInput value={i.sellCostPct ?? 8} onChange={(v) => set("sellCostPct", v ?? 0)} suffix="%" /></Field>
            <Field label="Utilities / month"><NumInput value={i.monthlyUtilities ?? 250} onChange={(v) => set("monthlyUtilities", v ?? 0)} prefix="$" /></Field>
            <Field label="Max offer rule" hint="70% is the classic rule"><NumInput value={i.maxOfferRulePct ?? 70} onChange={(v) => set("maxOfferRulePct", v ?? 70)} suffix="%" /></Field>
          </div>
          <label className="mt-5 flex items-center gap-2 text-sm text-white">
            <input type="checkbox" checked={!!i.financed} onChange={(e) => set("financed", e.target.checked)} className="accent-violet-400" />
            Using a loan (hard money or private lender)
          </label>
          {i.financed && (
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <Field label="Loan covers (of price)"><NumInput value={i.loanToCostPct ?? 90} onChange={(v) => set("loanToCostPct", v ?? 0)} suffix="%" /></Field>
              <Field label="Interest rate"><NumInput value={i.interestRatePct ?? 12} onChange={(v) => set("interestRatePct", v ?? 0)} suffix="%" /></Field>
              <Field label="Points"><NumInput value={i.pointsPct ?? 2} onChange={(v) => set("pointsPct", v ?? 0)} suffix="%" /></Field>
              <label className="flex items-center gap-2 text-sm text-mist sm:col-span-3">
                <input type="checkbox" checked={i.financeRehab !== false} onChange={(e) => set("financeRehab", e.target.checked)} className="accent-violet-400" />
                Lender also covers repairs
              </label>
            </div>
          )}
        </Section>
      </div>

      {/* Results */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-4" aria-live="polite">
          <div className={`rounded-3xl border p-5 ${GRADE_STYLE[live.verdict.grade]}`} data-testid="verdict">
            <p className="text-xs uppercase tracking-wide opacity-80">Verdict</p>
            <p className="mt-1 font-display text-2xl">{live.verdict.label}</p>
            <ul className="mt-2 space-y-1 text-sm opacity-90">
              {live.verdict.reasons.map((r, k) => <li key={k}>{r}</li>)}
            </ul>
          </div>

          <div className="rounded-3xl border border-line bg-panel p-5">
            <div className="grid grid-cols-2 gap-4">
              <Stat label={`Max offer (${live.maxOfferRulePct}% rule)`} value={money(live.maxOffer)} testId="max-offer" />
              <Stat label="After-repair value" value={money(live.arv.value)} sub={live.arv.range && live.arv.method !== "Your after-repair value" ? `${money(live.arv.range.low)} to ${money(live.arv.range.high)}` : undefined} testId="arv" />
              <Stat label="Repair budget" value={money(live.rehab.total.mid)} sub={live.rehab.total.mid ? `${money(live.rehab.total.low)} to ${money(live.rehab.total.high)}` : undefined} testId="rehab" />
              <Stat label="Flip profit" value={money(live.flip?.profit)} sub={live.flipWorstCase ? `Worst case ${money(live.flipWorstCase.profit)}` : undefined} tone={live.flip ? (live.flip.profit >= 0 ? "pos" : "neg") : undefined} testId="flip-profit" />
            </div>
            <p className="mt-3 text-xs text-fog">ARV: {live.arv.method}. Repairs: {live.rehab.method}.</p>
          </div>

          {live.flip && (
            <details className="rounded-3xl border border-line bg-panel p-5" open>
              <summary className="cursor-pointer text-sm text-white">Flip breakdown</summary>
              <dl className="mt-3 space-y-1.5 text-sm">
                <Row k="Sale price (ARV)" v={money(live.flip.arv)} />
                <Row k="Purchase" v={`− ${money(live.flip.purchase)}`} />
                <Row k="Repairs + cushion" v={`− ${money(live.flip.rehab)}`} />
                <Row k="Buying closing costs" v={`− ${money(live.flip.buyClosing)}`} />
                <Row k={`Holding (${i.holdMonths ?? 6} mo taxes, insurance, utilities)`} v={`− ${money(live.flip.holding)}`} />
                {live.flip.financing > 0 && <Row k="Loan interest and points" v={`− ${money(live.flip.financing)}`} />}
                <Row k="Selling costs" v={`− ${money(live.flip.selling)}`} />
                <div className="my-2 border-t border-line" />
                <Row k="Profit" v={money(live.flip.profit)} strong />
                <Row k="Cash you need" v={money(live.flip.cashNeeded)} />
                <Row k="Return on cash" v={`${live.flip.roiPct}%`} />
                <Row k="Profit as % of ARV" v={`${live.flip.marginPct}%`} />
              </dl>
            </details>
          )}

          {live.rental && (
            <div className="rounded-3xl border border-line bg-panel p-5" data-testid="rental">
              <p className="text-sm text-white">As a rental</p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <Row k="Rent" v={`${money(live.rental.rent)}/mo`} />
                <Row k="Expenses (taxes, insurance, vacancy, upkeep)" v={`− ${money(live.rental.operatingExpenses)}`} />
                <Row k="Mortgage payment" v={`− ${money(live.rental.mortgage)}`} />
                <div className="my-2 border-t border-line" />
                <Row k="Cash flow" v={`${money(live.rental.cashFlowMonthly)}/mo`} strong />
                <Row k="Cash-on-cash return" v={`${live.rental.cashOnCashPct}%`} />
                <Row k="Cap rate" v={`${live.rental.capRatePct}%`} />
                <Row k="1% rule" v={live.rental.onePercentRule ? "Meets it" : "Doesn't meet it"} />
                {live.rental.dscr != null && <Row k="Debt coverage (DSCR)" v={`${live.rental.dscr}`} />}
              </dl>
            </div>
          )}

          {live.warnings.length > 0 && (
            <div className="rounded-3xl border border-amber-400/20 bg-amber-500/[0.06] p-5 text-sm text-amber-100">
              <p className="mb-1.5 text-amber-200">Check these</p>
              <ul className="list-disc space-y-1 pl-5 text-amber-100/90">
                {live.warnings.map((w, k) => <li key={k}>{w}</li>)}
              </ul>
            </div>
          )}

          <form action={saveAction} className="rounded-3xl border border-line bg-panel p-5">
            <input type="hidden" name="inputs" value={JSON.stringify(saved)} />
            <input type="hidden" name="aiReview" value={JSON.stringify(review)} />
            <input type="hidden" name="dataSources" value={JSON.stringify(dataSources)} />
            <button disabled={saving} className={`${btnPrimary} w-full`}>{saving ? "Saving…" : id ? "Save changes" : "Save this deal"}</button>
            {saveState?.error && <p className="mt-2 text-sm text-rose-300" role="alert">{saveState.error}</p>}
            <p className="mt-3 text-xs leading-relaxed text-fog">
              All numbers are estimates for planning, not an appraisal, inspection or contractor bid. Verify repair costs with licensed contractors and values with recent closed sales before you make an offer.
            </p>
          </form>
        </div>
      </aside>
    </div>
  );
}

function Stat({ label, value, sub, tone, testId }: { label: string; value: string; sub?: string; tone?: "pos" | "neg"; testId?: string }) {
  return (
    <div>
      <p className="text-xs text-fog">{label}</p>
      <p data-testid={testId} className={`mt-0.5 text-xl tabular-nums ${tone === "pos" ? "text-emerald-300" : tone === "neg" ? "text-rose-300" : "text-white"}`}>{value}</p>
      {sub && <p className="text-[11px] text-fog">{sub}</p>}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className={strong ? "text-white" : "text-mist"}>{k}</dt>
      <dd className={`tabular-nums ${strong ? "text-white" : "text-white/90"}`}>{v}</dd>
    </div>
  );
}
