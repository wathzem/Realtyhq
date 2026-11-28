import { z } from "zod";

export const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
] as const;

export const CONSENT_TEXT =
  "Yes, RealtyHQ may email me product updates and launch news. I can unsubscribe at any time.";

const opt = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));

export const waitlistInput = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email").max(254),
  role: z.enum(["solo_agent", "team_lead", "broker"], { message: "Please choose your role" }),
  state: z.enum(US_STATES, { message: "Please choose your state" }),
  brokerage: opt(160),
  marketingConsent: z.boolean().default(false),
  ref: opt(32),
  utmSource: opt(200),
  utmMedium: opt(200),
  utmCampaign: opt(200),
  utmTerm: opt(200),
  utmContent: opt(200),
  landingPath: opt(500),
  website: z.string().max(0).optional(), // honeypot
});

export type WaitlistInput = z.infer<typeof waitlistInput>;
