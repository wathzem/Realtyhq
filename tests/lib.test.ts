import { describe, expect, it } from "vitest";
import { scoreLead } from "../src/lib/crm/score";
import { checkFairHousing } from "../src/lib/compliance/fair-housing";
import { parseContactsCsv, parseCsv } from "../src/lib/crm/csv";

const base = { stage: "new", timeline: null, preapproved: null, budgetMax: null, phone: null, email: null, lastContactedAt: null, createdAt: new Date(), activityCount: 0 };

describe("scoreLead", () => {
  it("ranks a pre-approved, near-term buyer above a browser", () => {
    const hot = scoreLead({ ...base, timeline: "0-3 months", preapproved: true, stage: "active" });
    const cold = scoreLead({ ...base, timeline: "Just browsing" });
    expect(hot.score).toBeGreaterThan(cold.score);
    expect(hot.reasons).toContain("Pre-approved for financing");
  });
  it("decays leads with no contact for over 30 days", () => {
    const old = new Date(Date.now() - 40 * 864e5);
    const r = scoreLead({ ...base, timeline: "3-6 months", createdAt: old, lastContactedAt: old });
    expect(r.reasons).toContain("No contact in over 30 days");
  });
  it("zeros closed and lost contacts and stays in 0..100", () => {
    expect(scoreLead({ ...base, stage: "closed" }).score).toBe(0);
    const max = scoreLead({ ...base, stage: "under_contract", timeline: "0-3 months", preapproved: true, budgetMax: 1, phone: "1", email: "a", activityCount: 50 });
    expect(max.score).toBeLessThanOrEqual(100);
  });
});

describe("checkFairHousing", () => {
  it("flags steering and familial-status language", () => {
    const flags = checkFairHousing("Perfect for couples in a safe neighborhood, adults only.");
    expect(flags.map((f) => f.term.toLowerCase())).toEqual(expect.arrayContaining(["perfect for couples", "safe neighborhood", "adults only"]));
  });
  it("passes neutral property descriptions", () => {
    expect(checkFairHousing("3 bed, 2 bath home with a fenced yard and updated kitchen.")).toEqual([]);
  });
});

describe("CSV import", () => {
  it("parses quoted fields with commas, quotes and newlines", () => {
    expect(parseCsv('a,b\n"x, y","he said ""hi""\nthere"\n')).toEqual([["a", "b"], ["x, y", 'he said "hi"\nthere']]);
  });
  it("maps common CRM headers and splits full names", () => {
    const { rows, skipped } = parseContactsCsv("Name,Email Address,Mobile Phone,Lead Source,Type\nMaya Chen,MAYA@x.com,512-555-0100,Zillow,Seller\n,nobody@x.com,,,\n");
    expect(skipped).toBe(1);
    expect(rows[0]).toMatchObject({ firstName: "Maya", lastName: "Chen", email: "maya@x.com", phone: "512-555-0100", source: "Zillow", type: "seller" });
  });
  it("drops invalid emails instead of failing", () => {
    const { rows } = parseContactsCsv("First Name,Email\nSam,not-an-email\n");
    expect(rows[0].email).toBeNull();
  });
});
