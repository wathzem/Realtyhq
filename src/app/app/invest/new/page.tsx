import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { aiEnabled } from "@/lib/server/ai";
import { rentcastEnabled } from "@/lib/server/rentcast";
import { emptyInput } from "@/lib/investing/schema";
import { SOURCE_OPTIONS } from "@/lib/investing/sources";
import { PageHeader } from "@/components/app/ui";
import { Analyzer } from "../analyzer";

type Q = { address?: string; price?: string; sqft?: string; beds?: string; baths?: string; year?: string; source?: string };

const pos = (v?: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export default async function NewAnalysis({ searchParams }: { searchParams: Promise<Q> }) {
  await requireUser();
  const q = await searchParams;
  const initial = emptyInput();
  initial.address = (q.address ?? "").slice(0, 300);
  initial.purchasePrice = pos(q.price) ?? 0;
  initial.sqft = pos(q.sqft);
  initial.beds = pos(q.beds);
  initial.baths = pos(q.baths);
  const year = pos(q.year);
  initial.yearBuilt = year && year >= 1700 && year <= 2100 ? Math.round(year) : null;
  if (q.source && SOURCE_OPTIONS.some((s) => s.id === q.source)) initial.sourceId = q.source;

  return (
    <>
      <Link href="/app/invest" className="text-sm text-fog hover:text-white">← Deal finder</Link>
      <div className="mt-3">
        <PageHeader title="Analyze a property" sub="Fill in what you know. The numbers on the right update as you type." />
      </div>
      <Analyzer id={null} initial={initial} initialReview={null} initialSources={[]} lookupsEnabled={rentcastEnabled()} aiEnabled={aiEnabled()} />
    </>
  );
}
