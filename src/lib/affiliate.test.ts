import { describe, expect, it } from "vitest";
import { licenseSchools, schoolHref } from "./affiliate";

describe("schoolHref", () => {
  it("uses the affiliate link when one is set", () => {
    expect(schoolHref({ affiliateUrl: "https://track.example.com/abc", websiteUrl: "https://school.example.com/" })).toBe(
      "https://track.example.com/abc",
    );
  });
  it("falls back to the school website when the link is empty or not https", () => {
    expect(schoolHref({ affiliateUrl: "", websiteUrl: "https://school.example.com/" })).toBe("https://school.example.com/");
    expect(schoolHref({ affiliateUrl: "  ", websiteUrl: "https://school.example.com/" })).toBe("https://school.example.com/");
    expect(schoolHref({ affiliateUrl: "javascript:alert(1)", websiteUrl: "https://school.example.com/" })).toBe(
      "https://school.example.com/",
    );
  });
  it("every listed school has a valid https website", () => {
    for (const s of licenseSchools) expect(s.websiteUrl).toMatch(/^https:\/\//);
  });
});
