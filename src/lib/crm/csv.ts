// Minimal RFC 4180 CSV parser plus header mapping for common CRM exports
// (Follow Up Boss, kvCORE, Google Contacts, Outlook, generic spreadsheets).

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");

const ALIASES: Record<string, string[]> = {
  firstName: ["firstname", "first", "givenname", "fname"],
  lastName: ["lastname", "last", "surname", "familyname", "lname"],
  name: ["name", "fullname", "contactname", "displayname"],
  email: ["email", "emailaddress", "email1", "primaryemail", "email1value", "emailaddress1"],
  phone: ["phone", "phonenumber", "mobile", "mobilephone", "cell", "cellphone", "phone1", "primaryphone", "phone1value"],
  source: ["source", "leadsource"],
  type: ["type", "contacttype", "clienttype"],
  notes: ["notes", "note", "comments", "description"],
  areas: ["areas", "area", "city", "location", "neighborhood"],
};

export type ImportedContact = {
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  source: string | null;
  type: "buyer" | "seller" | "both" | "past_client" | "sphere" | "vendor" | "other";
  preferences: string | null;
  areas: string | null;
};

function mapType(v: string): ImportedContact["type"] {
  const t = v.toLowerCase();
  if (t.includes("seller") && t.includes("buyer")) return "both";
  if (t.includes("seller") || t.includes("listing")) return "seller";
  if (t.includes("past") || t.includes("closed")) return "past_client";
  if (t.includes("sphere") || t.includes("friend") || t.includes("family")) return "sphere";
  if (t.includes("vendor") || t.includes("lender") || t.includes("inspector")) return "vendor";
  if (t.includes("buyer")) return "buyer";
  return t ? "other" : "buyer";
}

export function parseContactsCsv(text: string): { rows: ImportedContact[]; skipped: number } {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [], skipped: 0 };
  const header = table[0].map(norm);
  const idx: Record<string, number> = {};
  for (const [key, aliases] of Object.entries(ALIASES)) {
    const i = header.findIndex((h) => aliases.includes(h));
    if (i >= 0) idx[key] = i;
  }
  const get = (r: string[], k: string) => (idx[k] !== undefined ? (r[idx[k]] ?? "").trim() : "");
  const rows: ImportedContact[] = [];
  let skipped = 0;
  for (const r of table.slice(1)) {
    let first = get(r, "firstName");
    let last = get(r, "lastName");
    if (!first && get(r, "name")) {
      const parts = get(r, "name").split(/\s+/);
      first = parts.shift() ?? "";
      last = last || parts.join(" ");
    }
    if (!first) { skipped++; continue; }
    const email = get(r, "email").toLowerCase();
    rows.push({
      firstName: first.slice(0, 80),
      lastName: last ? last.slice(0, 80) : null,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.slice(0, 254) : null,
      phone: get(r, "phone").slice(0, 40) || null,
      source: get(r, "source").slice(0, 80) || null,
      type: mapType(get(r, "type")),
      preferences: get(r, "notes").slice(0, 1000) || null,
      areas: get(r, "areas").slice(0, 300) || null,
    });
  }
  return { rows, skipped };
}
