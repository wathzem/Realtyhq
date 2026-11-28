// Flags marketing language that can signal a preference or limitation based on
// a protected class. Advisory only: the agent is always the final reviewer.
// Sources: HUD advertising guidance and common state association word lists.

export type ComplianceFlag = { term: string; reason: string };

const RULES: { pattern: RegExp; reason: string }[] = [
  // Familial status
  { pattern: /\b(adults?[- ]only|no (kids|children)|perfect for (singles|couples)|ideal for (young )?(couples|singles))\b/i, reason: "May signal a preference based on familial status." },
  { pattern: /\b(empty[- ]nesters?|bachelor pad|mature (persons?|individuals?|adults?))\b/i, reason: "May signal a preference based on familial status or age." },
  { pattern: /\bfamily[- ]friendly neighborhood\b/i, reason: "Describes people rather than the property. Describe features instead." },
  // Religion
  { pattern: /\b(christian|jewish|muslim|catholic|hindu|buddhist)\b/i, reason: "References religion. Describe the property, not who should live there." },
  { pattern: /\bnear (churches|synagogues|mosques|temples)\b/i, reason: "Can imply a religious preference. Use neutral landmarks." },
  // Race, color, national origin
  { pattern: /\b(white|black|hispanic|latino|asian|caucasian|african[- ]american)s? (neighborhood|community|area|families|residents)\b/i, reason: "References race or ethnicity." },
  { pattern: /\b(ethnic|integrated|segregated|exclusive) (neighborhood|community|area)\b/i, reason: "Can signal a racial or ethnic preference." },
  { pattern: /\b(english[- ]speaking only|no (section 8|vouchers?))\b/i, reason: "May exclude people by national origin or, in many states, source of income." },
  // Disability
  { pattern: /\b(no wheelchairs?|able[- ]bodied|must be able to climb|not suitable for (the )?(handicapped|disabled))\b/i, reason: "May discriminate based on disability. Describe accessibility features factually." },
  { pattern: /\b(handicapped|crippled|mentally ill)\b/i, reason: "Outdated or exclusionary disability language." },
  // Sex
  { pattern: /\b(man cave|ideal for (a )?(man|woman|gentleman|lady)|female (roommate|tenant)s? only|male (roommate|tenant)s? only)\b/i, reason: "May signal a preference based on sex." },
  // Coded neighborhood language
  { pattern: /\b(safe neighborhood|low[- ]crime|good (schools )?area for (your )?family|desirable (neighborhood|community))\b/i, reason: "Subjective claims about safety or desirability can be read as steering. Use verifiable facts." },
  { pattern: /\b(walking distance|walk to)\b/i, reason: "Fine in most uses. Consider 'close to' so the ad doesn't imply a physical ability requirement." },
];

export function checkFairHousing(text: string): ComplianceFlag[] {
  const flags: ComplianceFlag[] = [];
  const seen = new Set<string>();
  for (const { pattern, reason } of RULES) {
    const global = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g");
    for (const m of text.matchAll(global)) {
      const key = m[0].toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      flags.push({ term: m[0], reason });
    }
  }
  return flags;
}
