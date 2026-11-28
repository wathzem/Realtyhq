import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy" updated="November 28, 2026">
      <p>This policy explains what RealtyHQ collects, why, and the choices you have. It is a working draft that will be reviewed before general launch.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Early access sign-ups: your name, email, role, state, optional brokerage, how you found us (campaign tags and referral code) and whether you agreed to marketing email.</li>
        <li>Accounts: your login details and the business data you add, such as contacts, notes, transactions, documents and listings.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run the service you signed up for and to contact you about your account.</li>
        <li>To send product news only if you opted in. Every marketing email has an unsubscribe link.</li>
        <li>To generate drafts and summaries with AI providers that process data on our behalf and do not use it to train their models.</li>
      </ul>
      <h2>What we never do</h2>
      <ul>
        <li>We never sell your data or your clients&apos; data.</li>
        <li>We never access MLS or other restricted data without an authorized integration you connect.</li>
      </ul>
      <h2>Your choices</h2>
      <p>You can export or delete your data at any time. To remove an early access sign-up, reply to any email from us or contact us and we will delete it.</p>
    </LegalPage>
  );
}
