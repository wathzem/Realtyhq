import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Fair Housing" };

export default function FairHousing() {
  return (
    <LegalPage title="Fair Housing" updated="November 28, 2026">
      <p>RealtyHQ supports equal housing opportunity. We build our tools to help agents market property and serve clients without discrimination based on race, color, religion, sex, disability, familial status, national origin, or any other class protected by federal, state or local law.</p>
      <h2>How the product helps</h2>
      <ul>
        <li>Listing and marketing drafts are checked for words and phrases that can signal a preference or limitation, and any match is flagged for your review before you publish.</li>
        <li>Lead scoring uses only behavior and stated needs such as timeline, budget and engagement. It never uses protected characteristics.</li>
        <li>Property recommendations are based on the criteria a client gives you, never on the makeup of a neighborhood.</li>
      </ul>
      <p>Automated checks can&apos;t catch everything. You are always the final reviewer of what you publish.</p>
    </LegalPage>
  );
}
