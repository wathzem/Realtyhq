import Link from "next/link";
import { Suspense } from "react";
import { Nav } from "@/components/site/nav";
import { Footer } from "@/components/site/footer";
import { Reveal } from "@/components/site/reveal";
import { ProductPreview } from "@/components/site/preview";
import { WaitlistForm } from "@/components/site/waitlist-form";
import { plans } from "@/lib/plans";

const pillars = [
  {
    n: "01",
    title: "Leads that never go cold",
    body: "Every inquiry lands in one inbox, gets scored, and gets a personal follow-up drafted in your voice. Quiet leads resurface before they forget you.",
  },
  {
    n: "02",
    title: "A transaction coordinator that reads the contract",
    body: "Upload the purchase agreement. RealtyHQ pulls out every date and contingency for you to confirm, then tracks them to closing and flags missing paperwork.",
  },
  {
    n: "03",
    title: "Listings and marketing in minutes",
    body: "Descriptions, flyers, social posts, email campaigns and a landing page for each property, built only from the facts you provide.",
  },
  {
    n: "04",
    title: "An assistant that knows your business",
    body: "Ask what needs attention, who to call, or where a deal stands. Get a briefing every morning. Nothing is sent without your approval.",
  },
];

const steps = [
  { title: "Bring your book", body: "Import contacts from a spreadsheet or your current CRM. Forward lead emails to your RealtyHQ address." },
  { title: "Let it work", body: "RealtyHQ sorts, scores, drafts and schedules. It learns each client's preferences as you go." },
  { title: "Approve and close", body: "You review what matters, tap approve, and spend the day with clients instead of software." },
];

const principles = [
  { title: "You verify what matters", body: "Contract dates, prices and legal terms are always shown for your confirmation before anything relies on them." },
  { title: "No invented facts", body: "Listing content is built from the details you supply. We never fabricate property information or scrape restricted MLS data." },
  { title: "Fair Housing aware", body: "Marketing drafts are checked for language that could steer or discriminate, and flagged for your review." },
  { title: "Your data stays yours", body: "Encrypted in transit and at rest. Export everything any time. We never sell client data." },
];

const faqs = [
  { q: "Is this just ChatGPT with a real estate prompt?", a: "No. A chatbot forgets your clients the moment you close the tab. RealtyHQ is a full CRM, transaction tracker and marketing workspace that remembers every client, deadline and document, and uses AI to do the work inside it." },
  { q: "Do I need to be technical?", a: "Not at all. If you can use email, you can use RealtyHQ. Setup takes about ten minutes and you can import your contacts from a spreadsheet." },
  { q: "Can it access my MLS?", a: "Only through official, authorized integrations that you connect yourself. Until then, you add listing details directly and RealtyHQ works from those." },
  { q: "Will it message my clients on its own?", a: "Only if you turn that on. By default every message is a draft that waits for your approval." },
  { q: "What does it replace?", a: "Most agents piece together a CRM, a transaction management tool, a design app, a social scheduler and an email marketing service. RealtyHQ covers the core of all five in one subscription." },
];

export default function Home() {
  return (
    <>
      <Nav />
      <main className="relative flex-1 overflow-hidden">
        <div className="grain pointer-events-none absolute inset-0 -z-10" />

        {/* Hero */}
        <section className="relative px-5 pt-36 pb-20 sm:px-8 sm:pt-44">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(50%_60%_at_50%_0%,rgba(91,33,182,0.38),transparent_75%)]" />
          <div className="mx-auto max-w-4xl text-center">
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 text-xs text-mist">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
              Now accepting early access agents
            </p>
            <h1 className="animate-rise mt-7 font-display text-[44px] leading-[1.02] tracking-tight text-white [animation-delay:80ms] sm:text-7xl md:text-[88px]">
              Your AI employee
              <br />
              <span className="italic text-violet-300">for real estate.</span>
            </h1>
            <p className="animate-rise mx-auto mt-6 max-w-xl text-base leading-relaxed text-mist [animation-delay:160ms] sm:text-lg">
              RealtyHQ follows up with your leads, tracks every contract deadline, writes your listings and briefs you each morning. One platform instead of five subscriptions.
            </p>
            <div className="animate-rise mt-9 flex flex-col items-center justify-center gap-3 [animation-delay:240ms] sm:flex-row">
              <Link href="#join" className="w-full rounded-full bg-white px-6 py-3.5 text-sm font-medium text-ink transition hover:bg-violet-100 sm:w-auto">
                Get early access
              </Link>
              <Link href="#product" className="w-full rounded-full border border-line px-6 py-3.5 text-sm text-white transition hover:bg-white/5 sm:w-auto">
                See what it does
              </Link>
            </div>
          </div>
          <div className="animate-rise mt-16 [animation-delay:360ms] sm:mt-20">
            <ProductPreview />
          </div>
        </section>

        {/* Pillars */}
        <section id="product" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <Reveal className="max-w-2xl">
              <p className="text-sm text-violet-300">What it does</p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">
                The busywork, handled. <span className="italic text-mist">The clients, yours.</span>
              </h2>
            </Reveal>
            <div className="mt-14 grid gap-4 md:grid-cols-2">
              {pillars.map((p, i) => (
                <Reveal key={p.n} delay={i * 80}>
                  <article className="group h-full rounded-[28px] border border-line bg-panel p-7 transition-colors duration-500 hover:border-violet-400/25 hover:bg-panel-2 sm:p-9">
                    <span className="font-mono text-xs text-fog">{p.n}</span>
                    <h3 className="mt-6 text-xl font-medium text-white sm:text-2xl">{p.title}</h3>
                    <p className="mt-3 leading-relaxed text-mist">{p.body}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <Reveal className="max-w-2xl">
              <p className="text-sm text-violet-300">How it works</p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">Ten minutes to set up. Hours back every week.</h2>
            </Reveal>
            <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-6">
              {steps.map((s, i) => (
                <Reveal key={s.title} delay={i * 100}>
                  <li className="border-t border-line pt-6">
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-violet-400/30 text-sm text-violet-200">{i + 1}</span>
                    <h3 className="mt-5 text-lg font-medium text-white">{s.title}</h3>
                    <p className="mt-2 leading-relaxed text-mist">{s.body}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Principles */}
        <section className="px-5 py-24 sm:px-8 sm:py-32">
          <Reveal className="mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-line bg-gradient-to-b from-plum/40 to-panel p-8 sm:p-14">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
              <div>
                <p className="text-sm text-violet-300">Built for a regulated business</p>
                <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">AI that knows where its job ends.</h2>
              </div>
              <div className="grid gap-8 sm:grid-cols-2">
                {principles.map((p) => (
                  <div key={p.title}>
                    <h3 className="font-medium text-white">{p.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-mist">{p.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-sm text-violet-300">Pricing</p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">One subscription. Everything included.</h2>
              <p className="mt-4 text-mist">Every plan starts with a 14-day free trial. Pay annually and get two months free.</p>
            </Reveal>
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <div
                    className={`relative flex h-full flex-col rounded-[28px] border p-7 ${
                      p.featured ? "border-violet-400/40 bg-gradient-to-b from-violet-500/15 to-panel" : "border-line bg-panel"
                    }`}
                  >
                    {p.featured && (
                      <span className="absolute -top-3 left-7 rounded-full bg-violet-400 px-3 py-1 text-[11px] font-medium text-ink">Most popular</span>
                    )}
                    <h3 className="text-white">{p.name}</h3>
                    <p className="mt-1 text-sm text-fog">{p.tagline}</p>
                    <p className="mt-6 flex items-baseline gap-1">
                      <span className="font-display text-5xl text-white">${p.price}</span>
                      <span className="text-sm text-fog">/month</span>
                    </p>
                    <ul className="mt-6 flex-1 space-y-2.5 text-sm text-mist">
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-2.5">
                          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="#join"
                      className={`mt-8 rounded-full py-3 text-center text-sm font-medium transition ${
                        p.featured ? "bg-white text-ink hover:bg-violet-100" : "border border-line text-white hover:bg-white/5"
                      }`}
                    >
                      Get early access
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.6fr]">
            <Reveal>
              <p className="text-sm text-violet-300">Questions</p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">Straight answers.</h2>
            </Reveal>
            <Reveal delay={80}>
              <div className="divide-y divide-line border-y border-line">
                {faqs.map((f) => (
                  <details key={f.q} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-white [&::-webkit-details-marker]:hidden">
                      <span className="font-medium">{f.q}</span>
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-mist transition-transform duration-300 group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 max-w-2xl leading-relaxed text-mist">{f.a}</p>
                  </details>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Get licensed */}
        <section className="px-5 pt-4 pb-12 sm:px-8">
          <Reveal className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-5 rounded-[28px] border border-line bg-panel px-7 py-6 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-medium text-white">Don&apos;t have your real estate license yet?</p>
              <p className="mt-1 text-sm text-mist">See the steps and the online schools we recommend.</p>
            </div>
            <Link href="/get-licensed" className="shrink-0 rounded-full border border-line px-5 py-2.5 text-sm text-white transition hover:bg-white/5">
              Get licensed
            </Link>
          </Reveal>
        </section>

        {/* Join */}
        <section id="join" className="scroll-mt-20 px-5 pb-28 pt-12 sm:px-8">
          <Reveal className="relative mx-auto max-w-3xl overflow-hidden rounded-[32px] border border-violet-400/20 bg-panel p-8 sm:p-14">
            <div className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(70%_80%_at_50%_0%,rgba(139,92,246,0.22),transparent_70%)]" />
            <div className="relative">
              <h2 className="text-center font-display text-4xl leading-tight text-white sm:text-5xl">
                Hire your <span className="italic text-violet-300">first employee.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-md text-center text-mist">
                Join early access. We onboard agents in small groups and you&apos;ll hear from us when your spot opens.
              </p>
              <div className="mt-10">
                <Suspense fallback={null}>
                  <WaitlistForm />
                </Suspense>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
