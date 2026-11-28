import type { ReactNode } from "react";
import { Nav } from "./nav";
import { Footer } from "./footer";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <Nav />
      <main className="flex-1 px-5 pt-36 pb-24 sm:px-8">
        <article className="mx-auto max-w-2xl">
          <h1 className="font-display text-5xl text-white">{title}</h1>
          <p className="mt-3 text-sm text-fog">Last updated {updated}</p>
          <div className="mt-10 space-y-5 leading-relaxed text-mist [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-white [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
            {children}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
