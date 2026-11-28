import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <LegalPage title="Terms" updated="November 28, 2026">
      <p>These terms are a working draft and will be finalized before paid plans launch.</p>
      <h2>Your responsibility</h2>
      <p>RealtyHQ is a productivity tool. AI-generated drafts, extracted contract dates and suggested actions must be reviewed by you before you rely on them. RealtyHQ does not provide legal, tax, financial or brokerage advice, and you remain responsible for complying with your license law, brokerage policies, Fair Housing rules and marketing regulations.</p>
      <h2>Your data</h2>
      <p>You own the data you put into RealtyHQ. You give us permission to store and process it only to provide the service to you.</p>
      <h2>Acceptable use</h2>
      <p>Don&apos;t use RealtyHQ to send unsolicited messages without consent, to discriminate against anyone, or to upload data you don&apos;t have the right to use.</p>
    </LegalPage>
  );
}
