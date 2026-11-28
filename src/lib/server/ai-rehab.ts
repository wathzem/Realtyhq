import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { aiEnabled } from "./ai";
import { repairsFromNotes } from "@/lib/investing/keywords";

const MODEL = process.env.AI_MODEL_VISION ?? process.env.AI_MODEL_DRAFT ?? "claude-opus-5-5";

export type RehabReview = {
  lines: { label: string; low: number; high: number; note?: string }[];
  observations: string[];
  generatedBy: string;
  at: string;
};

export type RehabPhoto = { mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif"; data: string };

const SYSTEM = `You help real estate investors make a first-pass repair budget from property photos and notes.
Rules:
- Only describe what is visible in the photos or written in the notes. If something can't be judged from photos (roof, foundation, electrical, plumbing, HVAC age), say it needs inspection instead of guessing it is fine or broken.
- Give each repair a low and high cost in US dollars at typical US contractor prices. Adjust by the regional cost factor given.
- Do not invent facts about the property, the neighborhood, or its value.
- Never mention or infer anything about people, occupants, or neighborhood demographics.
- These are rough estimates for planning, not a contractor bid or inspection.`;

const schema = {
  type: "object",
  properties: {
    repairs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          low: { type: "number" },
          high: { type: "number" },
          note: { type: "string" },
        },
        required: ["label", "low", "high", "note"],
        additionalProperties: false,
      },
    },
    observations: { type: "array", items: { type: "string" } },
  },
  required: ["repairs", "observations"],
  additionalProperties: false,
} as const;

let client: Anthropic | null = null;

function fallback(notes: string, sqft: number | null, factor: number): RehabReview {
  const lines = repairsFromNotes(notes, sqft).map((l) => ({ ...l, low: Math.round(l.low * factor), high: Math.round(l.high * factor) }));
  return {
    lines,
    observations: lines.length
      ? ["Matched repairs from keywords in your notes. Add photos with AI turned on for a closer review."]
      : ["No repairs found in your notes. Describe what needs work, for example: old roof, dated kitchen, carpet throughout."],
    generatedBy: "keywords",
    at: new Date().toISOString(),
  };
}

export async function reviewRehab(input: { notes: string; photos: RehabPhoto[]; sqft: number | null; yearBuilt: number | null; beds: number | null; baths: number | null; regionalFactor: number }): Promise<RehabReview> {
  const factor = input.regionalFactor || 1;
  if (!aiEnabled() || (!input.photos.length && !input.notes.trim())) return fallback(input.notes, input.sqft, factor);
  const facts = { squareFeet: input.sqft, yearBuilt: input.yearBuilt, beds: input.beds, baths: input.baths, regionalCostFactor: factor };
  try {
    const res = await (client ??= new Anthropic()).messages.create({
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      messages: [
        {
          role: "user",
          content: [
            ...input.photos.map((p) => ({ type: "image" as const, source: { type: "base64" as const, media_type: p.mediaType, data: p.data } })),
            {
              type: "text",
              text: `List the likely repairs with cost ranges and short observations.\n\n<facts>\n${JSON.stringify(facts)}\n</facts>\n<notes>\n${input.notes.slice(0, 4000)}\n</notes>`,
            },
          ],
        },
      ],
    });
    if (res.stop_reason === "refusal") return fallback(input.notes, input.sqft, factor);
    const text = res.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return fallback(input.notes, input.sqft, factor);
    const parsed = JSON.parse(text.text) as { repairs: { label: string; low: number; high: number; note: string }[]; observations: string[] };
    return {
      lines: parsed.repairs
        .filter((r) => r.label && Number.isFinite(r.low) && Number.isFinite(r.high))
        .slice(0, 25)
        .map((r) => ({ label: r.label.slice(0, 120), low: Math.max(0, Math.round(r.low)), high: Math.max(Math.round(r.low), Math.round(r.high)), note: r.note?.slice(0, 300) })),
      observations: parsed.observations.slice(0, 10).map((o) => o.slice(0, 300)),
      generatedBy: MODEL,
      at: new Date().toISOString(),
    };
  } catch (e) {
    console.error("AI rehab review failed, using keywords", e instanceof Anthropic.APIError ? e.status : e);
    return fallback(input.notes, input.sqft, factor);
  }
}
