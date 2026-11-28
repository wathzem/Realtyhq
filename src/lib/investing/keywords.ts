import { REPAIR_ITEMS } from "./analyze";

// Deterministic fallback for the AI repair review: map words in the
// property notes to likely repair items. Used when no AI key is configured.
const RULES: { id: string; re: RegExp; note: string }[] = [
  { id: "roof", re: /\broof|shingle|leak(s|ing)? (from|in) (the )?ceiling/i, note: "Notes mention the roof" },
  { id: "hvac", re: /\bhvac|furnace|a\/?c\b|air condition|heat pump/i, note: "Notes mention heating or cooling" },
  { id: "kitchen", re: /\bkitchen|cabinets|countertop/i, note: "Notes mention the kitchen" },
  { id: "bathroom", re: /\bbath(room)?s?\b(?! *\d)|shower|toilet|vanity/i, note: "Notes mention a bathroom" },
  { id: "flooring", re: /\bfloor(s|ing)?|carpet|hardwood|tile/i, note: "Notes mention flooring" },
  { id: "paint_interior", re: /\bpaint|drywall|walls/i, note: "Notes mention paint or walls" },
  { id: "foundation", re: /\bfoundation|settling|crack(s|ed)? in (the )?(slab|basement)|structural/i, note: "Notes mention the foundation or structure" },
  { id: "electrical", re: /\belectric(al)?|wiring|knob and tube|panel/i, note: "Notes mention electrical" },
  { id: "plumbing", re: /\bplumbing|pipes?|sewer|galvanized/i, note: "Notes mention plumbing" },
  { id: "windows", re: /\bwindows?\b/i, note: "Notes mention windows" },
  { id: "water_heater", re: /\bwater heater/i, note: "Notes mention the water heater" },
  { id: "landscaping", re: /\byard|landscap|overgrown|curb appeal/i, note: "Notes mention the yard" },
  { id: "appliances", re: /\bappliances?\b/i, note: "Notes mention appliances" },
];

export function repairsFromNotes(text: string, sqft: number | null | undefined) {
  const lines: { label: string; low: number; high: number; note: string }[] = [];
  for (const r of RULES) {
    if (!r.re.test(text)) continue;
    const item = REPAIR_ITEMS.find((i) => i.id === r.id)!;
    const mult = item.unit === "sqft" ? sqft ?? 0 : 1;
    if (mult <= 0) continue;
    lines.push({ label: item.label, low: item.low * mult, high: item.high * mult, note: r.note });
  }
  return lines;
}
