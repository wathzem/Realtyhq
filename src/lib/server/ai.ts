import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// AI is optional at runtime: with no ANTHROPIC_API_KEY, features fall back to
// deterministic templates so the product still works end to end.
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

const DRAFT_MODEL = process.env.AI_MODEL_DRAFT ?? "claude-opus-5-5";

let client: Anthropic | null = null;
function anthropic() {
  return (client ??= new Anthropic());
}

const SYSTEM = `You write short, warm, professional follow-up messages for a licensed real estate agent to send to a client.
Rules:
- Write in the agent's voice, first person, plain language, no emojis, no hype.
- Use only facts given in the client profile and history. Never invent listings, prices, addresses, market statistics or availability.
- Never reference race, color, religion, sex, disability, familial status, national origin, or any other protected characteristic, and never describe neighborhoods by who lives there.
- Do not give legal, tax or lending advice.
- Keep email bodies under 120 words and texts under 300 characters. End with one clear, low-pressure question.`;

export type FollowUpContext = {
  agentName: string;
  channel: "email" | "sms";
  client: {
    firstName: string;
    type: string;
    stage: string;
    timeline: string | null;
    budget: string | null;
    areas: string | null;
    preferences: string | null;
    daysSinceContact: number | null;
  };
  recentNotes: string[];
  goal?: string;
};

export type Draft = { subject: string | null; body: string; generatedBy: string };

export function templateFollowUp(ctx: FollowUpContext): Draft {
  const c = ctx.client;
  const first = c.firstName;
  const area = c.areas ? ` in ${c.areas}` : "";
  let line: string;
  if (c.type === "seller") {
    line = `I wanted to check in on your plans to sell. I'm happy to put together a pricing review for your home whenever it's useful.`;
  } else if (c.stage === "new" || c.stage === "contacted") {
    line = `Thanks again for reaching out about finding a home${area}. I'd love to learn a bit more about what you're looking for so I can send you the right options.`;
  } else {
    line = `I've been keeping an eye out for homes${area} that fit what you told me${c.preferences ? ` (${c.preferences})` : ""}.`;
  }
  const ask =
    c.type === "seller" ? "Would a quick call this week work?" : "Do you have 10 minutes this week for a quick call?";
  if (ctx.channel === "sms") {
    return { subject: null, body: `Hi ${first}, it's ${ctx.agentName}. ${line} ${ask}`.slice(0, 320), generatedBy: "template" };
  }
  return {
    subject: c.type === "seller" ? "Your home plans" : "Checking in on your home search",
    body: `Hi ${first},\n\n${line}\n\n${ask}\n\nBest,\n${ctx.agentName}`,
    generatedBy: "template",
  };
}

export async function draftFollowUp(ctx: FollowUpContext): Promise<Draft> {
  if (!aiEnabled()) return templateFollowUp(ctx);
  const profile = JSON.stringify(ctx, null, 2);
  try {
    const res = await anthropic().messages.create({
      model: DRAFT_MODEL,
      max_tokens: 2000,
      system: SYSTEM,
      output_config: {
        effort: "low",
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: { subject: { type: ["string", "null"] }, body: { type: "string" } },
            required: ["subject", "body"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "user",
          content: `Draft a ${ctx.channel === "sms" ? "text message (subject must be null)" : "email"} follow-up.\n\n<context>\n${profile}\n</context>`,
        },
      ],
    });
    if (res.stop_reason === "refusal") return templateFollowUp(ctx);
    const text = res.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return templateFollowUp(ctx);
    const parsed = JSON.parse(text.text) as { subject: string | null; body: string };
    return { subject: ctx.channel === "sms" ? null : parsed.subject, body: parsed.body.trim(), generatedBy: DRAFT_MODEL };
  } catch (e) {
    console.error("AI draft failed, using template", e instanceof Anthropic.APIError ? e.status : e);
    return templateFollowUp(ctx);
  }
}
