/* Static product preview for the hero. Sample data only. */
const tasks = [
  { tag: "Deadline", tone: "text-amber-300 bg-amber-300/10", text: "Inspection contingency ends Thursday", meta: "412 Alder St · verify date" },
  { tag: "Follow up", tone: "text-violet-300 bg-violet-300/10", text: "Maya Chen hasn't replied in 6 days", meta: "Draft ready · warm buyer" },
  { tag: "Showing", tone: "text-sky-300 bg-sky-300/10", text: "2 showings booked for Saturday", meta: "Feedback requests queued" },
];

export function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-3xl">
      <div className="absolute -inset-x-10 -top-10 bottom-0 -z-10 rounded-[48px] bg-[radial-gradient(60%_60%_at_50%_30%,rgba(139,92,246,0.35),transparent_70%)] blur-2xl" />
      <div className="overflow-hidden rounded-[28px] border border-white/10 bg-panel/90 shadow-[0_30px_120px_-30px_rgba(76,29,149,0.6)] backdrop-blur">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          </div>
          <span className="text-xs text-fog">Morning briefing</span>
          <span className="w-10" />
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[1.3fr_1fr] sm:p-6">
          <div>
            <p className="font-display text-2xl leading-snug text-white sm:text-[28px]">
              Good morning. <span className="italic text-violet-300">Three things</span> need you today.
            </p>
            <ul className="mt-5 space-y-2.5">
              {tasks.map((t) => (
                <li key={t.text} className="rounded-2xl border border-line bg-white/[0.02] p-3.5">
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${t.tone}`}>{t.tag}</span>
                    <div className="min-w-0">
                      <p className="text-sm text-white">{t.text}</p>
                      <p className="mt-0.5 text-xs text-fog">{t.meta}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <div className="rounded-2xl border border-line bg-white/[0.02] p-4">
              <p className="text-xs text-fog">Pipeline</p>
              <div className="mt-3 space-y-2.5">
                {[["New leads", 64], ["Active clients", 42], ["Under contract", 22]].map(([k, w]) => (
                  <div key={k as string}>
                    <div className="flex justify-between text-xs"><span className="text-mist">{k}</span></div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-white/5">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-violet-300" style={{ width: `${w}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] p-4">
              <p className="text-xs text-violet-300">Draft follow-up</p>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                “Hi Maya, two homes near Lincoln Park just hit your budget. Want to see them this weekend?”
              </p>
              <div className="mt-3 flex gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-ink">Approve</span>
                <span className="rounded-full border border-line px-3 py-1 text-xs text-mist">Edit</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
