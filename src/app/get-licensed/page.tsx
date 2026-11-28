import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/site/nav";
import { Footer } from "@/components/site/footer";
import { Reveal } from "@/components/site/reveal";
import { affiliateDisclosure, licenseSchools, schoolHref } from "@/lib/affiliate";

export const metadata: Metadata = {
  title: "Get your real estate license",
  description:
    "Don't have your real estate license yet? See the steps to get licensed and the online pre-licensing schools we recommend.",
};

const steps = [
  { title: "Check your state's rules", body: "Each state sets its own course hours, exam and fees. Your state's real estate commission website lists the exact requirements." },
  { title: "Take a pre-licensing course", body: "Complete the required hours with a school approved in your state. Most people do this online, at their own pace." },
  { title: "Pass the state exam", body: "Schedule your licensing exam once your course is done. Many schools include exam prep to help you pass the first time." },
  { title: "Join a brokerage", body: "New agents work under a sponsoring broker. Most states also require a background check before your license is issued." },
];

export default function GetLicensed() {
  return (
    <>
      <Nav />
      <main className="relative flex-1 overflow-hidden px-5 pt-36 pb-24 sm:px-8 sm:pt-44">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(50%_60%_at_50%_0%,rgba(91,33,182,0.32),transparent_75%)]" />
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="animate-rise text-sm text-violet-300">New to real estate?</p>
            <h1 className="animate-rise mt-3 font-display text-[44px] leading-[1.05] tracking-tight text-white [animation-delay:80ms] sm:text-6xl">
              Don&apos;t have your license yet?
              <br />
              <span className="italic text-violet-300">Start here.</span>
            </h1>
            <p className="animate-rise mx-auto mt-6 max-w-xl leading-relaxed text-mist [animation-delay:160ms]">
              Getting licensed is a few clear steps. Pick a course, pass your state exam, and come back to RealtyHQ when you&apos;re ready for your first clients.
            </p>
          </div>

          {/* Disclosure sits above the links so visitors see it before clicking (FTC guidance). */}
          <p
            id="disclosure"
            className="mx-auto mt-10 max-w-2xl rounded-2xl border border-line bg-white/[0.03] px-5 py-4 text-center text-sm leading-relaxed text-mist"
          >
            <span className="font-medium text-white">Affiliate disclosure: </span>
            {affiliateDisclosure}
          </p>

          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {licenseSchools.map((s, i) => (
              <Reveal key={s.id} delay={i * 80}>
                <article className="flex h-full flex-col rounded-[28px] border border-line bg-panel p-7 transition-colors duration-500 hover:border-violet-400/25 hover:bg-panel-2 sm:p-9">
                  <h2 className="text-2xl font-medium text-white">{s.name}</h2>
                  <p className="mt-3 leading-relaxed text-mist">{s.blurb}</p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm text-mist">
                    {s.highlights.map((h) => (
                      <li key={h} className="flex gap-2.5">
                        <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        {h}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={schoolHref(s)}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    data-school={s.id}
                    className="mt-8 rounded-full bg-white py-3 text-center text-sm font-medium text-ink transition hover:bg-violet-100"
                  >
                    See {s.name} courses
                  </a>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-fog">
            Course availability, hours and prices vary by state. Confirm a course is approved by your state before you enroll.
          </p>

          <section className="mt-24">
            <Reveal className="max-w-2xl">
              <p className="text-sm text-violet-300">How licensing works</p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-5xl">Four steps to your first deal.</h2>
            </Reveal>
            <ol className="mt-12 grid gap-10 md:grid-cols-4 md:gap-6">
              {steps.map((s, i) => (
                <Reveal key={s.title} delay={i * 80}>
                  <li className="border-t border-line pt-6">
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-violet-400/30 text-sm text-violet-200">{i + 1}</span>
                    <h3 className="mt-5 text-lg font-medium text-white">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-mist">{s.body}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>

          <Reveal className="mx-auto mt-24 max-w-3xl rounded-[32px] border border-violet-400/20 bg-gradient-to-b from-plum/40 to-panel p-8 text-center sm:p-12">
            <h2 className="font-display text-3xl text-white sm:text-4xl">Already licensed?</h2>
            <p className="mx-auto mt-3 max-w-md text-mist">RealtyHQ follows up with your leads, tracks your deadlines and writes your marketing, so you can focus on clients.</p>
            <Link href="/#join" className="mt-8 inline-block rounded-full bg-white px-6 py-3 text-sm font-medium text-ink transition hover:bg-violet-100">
              Get early access
            </Link>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  );
}
