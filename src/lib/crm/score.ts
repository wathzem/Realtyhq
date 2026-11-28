// Explainable lead score from 0 to 100. Uses only stated needs and engagement,
// never protected characteristics or neighborhood demographics.

export type ScoreInput = {
  stage: string;
  timeline: string | null;
  preapproved: boolean | null;
  budgetMax: number | null;
  phone: string | null;
  email: string | null;
  lastContactedAt: Date | null;
  createdAt: Date;
  activityCount: number;
};

export const TIMELINES = ["0-3 months", "3-6 months", "6-12 months", "12+ months", "Just browsing"] as const;

export function scoreLead(c: ScoreInput, now = new Date()): { score: number; reasons: string[] } {
  if (c.stage === "closed" || c.stage === "lost") return { score: 0, reasons: ["Not an active lead"] };
  let s = 10;
  const reasons: string[] = [];

  switch (c.timeline) {
    case "0-3 months": s += 30; reasons.push("Wants to move within 3 months"); break;
    case "3-6 months": s += 20; reasons.push("Moving in 3 to 6 months"); break;
    case "6-12 months": s += 10; break;
    case "Just browsing": s -= 5; reasons.push("Just browsing"); break;
  }
  if (c.preapproved) { s += 20; reasons.push("Pre-approved for financing"); }
  if (c.budgetMax) { s += 5; }
  if (c.phone && c.email) { s += 5; }

  const stageBoost: Record<string, number> = { qualified: 10, active: 15, under_contract: 20, contacted: 5 };
  s += stageBoost[c.stage] ?? 0;
  if (c.stage === "active") reasons.push("Actively working with you");

  s += Math.min(c.activityCount, 5) * 2;
  if (c.activityCount >= 3) reasons.push("Engaged: several recent touchpoints");

  const last = c.lastContactedAt ?? c.createdAt;
  const days = (now.getTime() - last.getTime()) / 864e5;
  if (days > 30) { s -= 15; reasons.push("No contact in over 30 days"); }
  else if (days > 14) { s -= 8; reasons.push("No contact in over 2 weeks"); }
  else if (!c.lastContactedAt && days < 2) { s += 5; reasons.push("New lead, reach out quickly"); }

  return { score: Math.max(0, Math.min(100, Math.round(s))), reasons };
}

export function scoreLabel(score: number): { label: string; tone: string } {
  if (score >= 65) return { label: "Hot", tone: "text-rose-300 bg-rose-400/10" };
  if (score >= 40) return { label: "Warm", tone: "text-amber-300 bg-amber-300/10" };
  return { label: "Cool", tone: "text-sky-300 bg-sky-300/10" };
}
