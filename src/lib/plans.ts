// Launch pricing, validated against competitor research (see research thread report).
// Limits are enforced in the app through usage metering.
export type PlanId = "starter" | "professional" | "elite" | "brokerage";

export type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  price: number;
  featured?: boolean;
  limits: { seats: number; contacts: number | null; activeDeals: number | null; aiActions: number };
  features: string[];
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For new and part-time agents",
    price: 39,
    limits: { seats: 1, contacts: 500, activeDeals: 2, aiActions: 100 },
    features: ["CRM for up to 500 contacts", "Lead scoring and reminders", "AI follow-up drafts", "2 active transactions", "100 AI actions a month"],
  },
  {
    id: "professional",
    name: "Professional",
    tagline: "For full-time agents",
    price: 79,
    featured: true,
    limits: { seats: 1, contacts: null, activeDeals: 10, aiActions: 1000 },
    features: ["Unlimited contacts", "AI transaction coordinator", "Listing and social content", "Morning briefings", "10 active transactions", "1,000 AI actions a month"],
  },
  {
    id: "elite",
    name: "Elite",
    tagline: "For top producers and small teams",
    price: 149,
    limits: { seats: 3, contacts: null, activeDeals: 30, aiActions: 4000 },
    features: ["Everything in Professional", "3 seats", "30 active transactions", "Email campaigns", "4,000 AI actions a month"],
  },
  {
    id: "brokerage",
    name: "Brokerage",
    tagline: "For offices and growing teams",
    price: 399,
    limits: { seats: 10, contacts: null, activeDeals: null, aiActions: 15000 },
    features: ["Up to 10 agents, then $25 per agent", "Team dashboard", "Shared lead routing", "Admin and compliance controls"],
  },
];

export const planById = (id: string) => plans.find((p) => p.id === id);
