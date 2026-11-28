// Real estate license school partners shown on /get-licensed.
//
// HOW TO TURN ON COMMISSIONS: once a school approves the affiliate application,
// paste your personal tracking link into `affiliateUrl` below (or set the matching
// environment variable in Netlify). Until a link is added, the button goes to the
// school's normal website, so the page always works but earns nothing.

export type LicenseSchool = {
  id: string;
  name: string;
  /** One line on why we recommend it. Keep it factual: no prices or pass rates we can't verify. */
  blurb: string;
  highlights: string[];
  /** Your personal affiliate tracking link. Empty until approved. */
  affiliateUrl: string;
  /** The school's public website, used while no affiliate link is set. */
  websiteUrl: string;
};

export const licenseSchools: LicenseSchool[] = [
  {
    id: "aceable",
    name: "AceableAgent",
    blurb: "A modern, mobile-first pre-licensing course you can finish on your phone, at your own pace.",
    highlights: ["Learn on your phone or laptop", "Self-paced lessons", "Exam prep included in many packages"],
    affiliateUrl: process.env.NEXT_PUBLIC_AFFILIATE_ACEABLE_URL ?? "",
    websiteUrl: "https://www.aceableagent.com/",
  },
  {
    id: "real-estate-express",
    name: "Real Estate Express",
    blurb: "One of the longest-running online real estate schools, with courses offered in many states.",
    highlights: ["Available in many states", "Online, self-paced courses", "Exam prep options"],
    affiliateUrl: process.env.NEXT_PUBLIC_AFFILIATE_REAL_ESTATE_EXPRESS_URL ?? "",
    websiteUrl: "https://www.realestateexpress.com/",
  },
];

/** The link a visitor should be sent to: your affiliate link when set, otherwise the school's website. */
export function schoolHref(school: Pick<LicenseSchool, "affiliateUrl" | "websiteUrl">): string {
  const url = school.affiliateUrl.trim();
  return /^https:\/\//i.test(url) ? url : school.websiteUrl;
}

export const affiliateDisclosure =
  "RealtyHQ may earn a commission if you enroll through the links on this page, at no extra cost to you. We only list schools we would point a friend to, and our recommendation is not affected by that commission.";
