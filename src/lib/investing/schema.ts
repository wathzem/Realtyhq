import { z } from "zod";
import type { DealInputs } from "./analyze";

// What we store for each analysis. Shared by the browser (live math) and the
// server (validation + recompute on save), so both always agree.

const num = (max = 1e9) => z.number().finite().min(0).max(max);
const opt = (max = 1e9) => num(max).nullable().optional();

export const repairLineSchema = z.object({ label: z.string().trim().min(1).max(120), low: num(1e7), high: num(1e7), note: z.string().max(300).optional() });

export const compSchema = z.object({
  address: z.string().trim().min(1).max(200),
  price: num(1e9),
  sqft: opt(1e6),
  beds: opt(50),
  baths: opt(50),
  date: z.string().max(20).nullable().optional(),
  status: z.enum(["sold", "listed"]).nullable().optional(),
  source: z.string().max(40).nullable().optional(),
});

export const analysisInputSchema = z.object({
  address: z.string().trim().min(3, "Enter the property address").max(300),
  beds: opt(50),
  baths: opt(50),
  yearBuilt: z.number().int().min(1700).max(2100).nullable().optional(),
  notes: z.string().max(5000).optional(),
  sourceId: z.string().max(30).optional(),
  listingUrl: z.string().url().max(500).or(z.literal("")).optional(),

  sqft: opt(1e6),
  purchasePrice: num(1e9).refine((v) => v > 0, "Enter the asking price or your offer"),
  condition: z.enum(["turnkey", "cosmetic", "moderate", "heavy", "gut"]).nullable().optional(),
  repairItems: z.array(z.object({ id: z.string().max(40), qty: z.number().int().min(1).max(20).optional() })).max(40).optional(),
  customRepairs: z.array(repairLineSchema).max(40).optional(),
  regionalFactor: z.number().min(0.5).max(2.5).optional(),
  contingencyPct: num(50).optional(),
  arv: opt(),
  comps: z.array(compSchema).max(25).optional(),
  buyClosingPct: num(20).optional(),
  sellCostPct: num(20).optional(),
  holdMonths: num(60).optional(),
  annualTaxes: opt(1e7),
  annualInsurance: opt(1e7),
  monthlyUtilities: opt(1e5),
  financed: z.boolean().optional(),
  loanToCostPct: num(100).optional(),
  financeRehab: z.boolean().optional(),
  interestRatePct: num(30).optional(),
  pointsPct: num(10).optional(),
  monthlyRent: opt(1e6),
  vacancyPct: num(100).optional(),
  managementPct: num(100).optional(),
  maintenancePct: num(100).optional(),
  capexPct: num(100).optional(),
  monthlyHoa: opt(1e5),
  downPaymentPct: num(100).optional(),
  mortgageRatePct: num(30).optional(),
  mortgageYears: z.number().int().min(1).max(40).optional(),
  maxOfferRulePct: z.number().min(40).max(90).optional(),
});

export type AnalysisInput = z.infer<typeof analysisInputSchema> & DealInputs;

export const emptyInput = (): AnalysisInput => ({
  address: "",
  purchasePrice: 0,
  condition: null,
  repairItems: [],
  customRepairs: [],
  comps: [],
  regionalFactor: 1,
  contingencyPct: 10,
  buyClosingPct: 2,
  sellCostPct: 8,
  holdMonths: 6,
  monthlyUtilities: 250,
  financed: false,
  loanToCostPct: 90,
  financeRehab: true,
  interestRatePct: 12,
  pointsPct: 2,
  vacancyPct: 8,
  managementPct: 10,
  maintenancePct: 5,
  capexPct: 5,
  downPaymentPct: 25,
  mortgageRatePct: 7,
  mortgageYears: 30,
  maxOfferRulePct: 70,
  sourceId: "",
  listingUrl: "",
  notes: "",
});
