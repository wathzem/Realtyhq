# RealtyHQ

**Your AI employee for real estate.** One affordable platform that follows up with leads, tracks every contract deadline, drafts listings and marketing, and briefs agents each morning.

## What's built

| Area | Status |
|---|---|
| Marketing site, pricing, FAQ, legal pages | Done |
| Early access waitlist with referral links and UTM capture | Done |
| Accounts: signup, login, logout, 30-day sessions, rate limiting | Done |
| Today dashboard: priorities, hot leads, pending commission | Done |
| Clients CRM: add, edit, import CSV, export CSV, stages, activity log | Done |
| Explainable lead scoring (no protected characteristics) | Done |
| AI follow-up drafts (Claude, with template fallback) | Done |
| Approval queue: nothing is sent without the agent's OK | Done |
| Fair Housing language check on every draft | Done |
| Deals: contract dates to deadlines, verification flow, commission | Done |
| Audit log of AI and data actions, monthly AI usage metering | Done |
| Contract upload and AI date extraction | Next |
| Listings, marketing center, showings, billing | Planned |

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Postgres with Drizzle ORM · Anthropic Claude API.
Local development uses an embedded Postgres (PGlite), so no database setup is needed.

## Develop

```bash
npm install
npm run dev            # http://localhost:3000, data in .data/
npm test               # unit tests
npm run test:e2e       # browser tests (needs the dev server running)
```

Copy `.env.example` to `.env.local` to set options. Everything works without an API key; drafts fall back to templates.

## Deploy

Any Node host with a Postgres database. `npm run build` applies migrations when `DATABASE_URL` is set.
`netlify.toml` is included for Netlify (free tier allows commercial use) with Netlify DB or Neon.

## Principles

- Human verification for contractual, financial and legal information. Extracted dates stay inactive until confirmed.
- Never fabricate property information or access MLS data without an authorized integration.
- Outbound messages are drafts until approved.
