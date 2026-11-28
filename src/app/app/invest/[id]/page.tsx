import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { requireUser } from "@/lib/server/auth";
import { aiEnabled } from "@/lib/server/ai";
import { rentcastEnabled } from "@/lib/server/rentcast";
import { analysisInputSchema, emptyInput, type AnalysisInput } from "@/lib/investing/schema";
import { PageHeader, relDays } from "@/components/app/ui";
import { Analyzer } from "../analyzer";
import { deleteAnalysis } from "../actions";

export default async function AnalysisDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { saved } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const db = await getDb();
  const row = await db.query.propertyAnalyses.findFirst({ where: and(eq(schema.propertyAnalyses.id, id), eq(schema.propertyAnalyses.userId, user.id)) });
  if (!row) notFound();
  const parsed = analysisInputSchema.safeParse(row.inputs);
  const initial: AnalysisInput = { ...emptyInput(), ...(parsed.success ? parsed.data : { address: row.address }) } as AnalysisInput;

  return (
    <>
      <Link href="/app/invest" className="text-sm text-fog hover:text-white">← Deal finder</Link>
      <div className="mt-3">
        <PageHeader
          title={row.address}
          sub={<>Updated {relDays(row.updatedAt)}{row.dataSources.includes("rentcast") ? " · includes RentCast data" : ""}{saved ? <span className="ml-2 text-emerald-300" role="status">Saved</span> : null}</>}
          action={
            <form action={deleteAnalysis.bind(null, row.id)}>
              <button className="rounded-full border border-line px-4 py-2 text-sm text-mist hover:border-rose-400/40 hover:text-rose-200">Delete</button>
            </form>
          }
        />
      </div>
      <Analyzer key={row.updatedAt.toISOString()} id={row.id} initial={initial} initialReview={row.aiReview ?? null} initialSources={row.dataSources} lookupsEnabled={rentcastEnabled()} aiEnabled={aiEnabled()} />
    </>
  );
}
