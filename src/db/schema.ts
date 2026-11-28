import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  date,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/* ---------- Marketing ---------- */

export const waitlistRole = pgEnum("waitlist_role", ["solo_agent", "team_lead", "broker"]);

export const waitlist = pgTable(
  "waitlist",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: waitlistRole("role").notNull(),
    state: text("state").notNull(),
    brokerage: text("brokerage"),
    marketingConsent: boolean("marketing_consent").notNull().default(false),
    consentText: text("consent_text"),
    consentAt: timestamp("consent_at", { withTimezone: true }),
    refCode: text("ref_code").notNull(),
    referredBy: text("referred_by"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    landingPath: text("landing_path"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("waitlist_email_idx").on(t.email),
    uniqueIndex("waitlist_ref_code_idx").on(t.refCode),
    index("waitlist_referred_by_idx").on(t.referredBy),
  ],
);

/* ---------- Accounts ---------- */

export const userRole = pgEnum("user_role", ["agent", "admin"]);

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("agent"),
    brokerage: text("brokerage"),
    licenseState: text("license_state"),
    phone: text("phone"),
    plan: text("plan").notNull().default("trial"),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    subscriptionStatus: text("subscription_status"),
    inboxKey: text("inbox_key").notNull(),
    onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email), uniqueIndex("users_inbox_key_idx").on(t.inboxKey)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256 of the cookie token
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    userAgent: text("user_agent"),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ---------- CRM ---------- */

export const contactType = pgEnum("contact_type", ["buyer", "seller", "both", "past_client", "sphere", "vendor", "other"]);
export const contactStage = pgEnum("contact_stage", ["new", "contacted", "qualified", "active", "under_contract", "closed", "nurture", "lost"]);

export const contacts = pgTable(
  "contacts",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name"),
    email: text("email"),
    phone: text("phone"),
    type: contactType("type").notNull().default("buyer"),
    stage: contactStage("stage").notNull().default("new"),
    source: text("source"),
    timeline: text("timeline"), // e.g. "0-3 months"
    budgetMin: integer("budget_min"),
    budgetMax: integer("budget_max"),
    preapproved: boolean("preapproved"),
    areas: text("areas"),
    preferences: text("preferences"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    score: integer("score").notNull().default(0),
    scoreReasons: jsonb("score_reasons").$type<string[]>().notNull().default([]),
    lastContactedAt: timestamp("last_contacted_at", { withTimezone: true }),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("contacts_user_idx").on(t.userId), index("contacts_user_stage_idx").on(t.userId, t.stage)],
);

export const activityKind = pgEnum("activity_kind", ["note", "call", "email", "text", "meeting", "showing", "system"]);

export const activities = pgTable(
  "activities",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id"),
    kind: activityKind("kind").notNull(),
    body: text("body").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [index("activities_contact_idx").on(t.contactId), index("activities_user_idx").on(t.userId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    dealId: uuid("deal_id"),
    title: text("title").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("tasks_user_idx").on(t.userId)],
);

/* ---------- Approval queue (all outbound is a draft first) ---------- */

export const draftChannel = pgEnum("draft_channel", ["email", "sms", "social", "listing", "update"]);
export const draftStatus = pgEnum("draft_status", ["pending", "approved", "sent", "discarded"]);

export const drafts = pgTable(
  "drafts",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id"),
    channel: draftChannel("channel").notNull(),
    subject: text("subject"),
    body: text("body").notNull(),
    status: draftStatus("status").notNull().default("pending"),
    complianceFlags: jsonb("compliance_flags").$type<{ term: string; reason: string }[]>().notNull().default([]),
    generatedBy: text("generated_by"), // model id or "template"
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("drafts_user_status_idx").on(t.userId, t.status)],
);

/* ---------- Transactions ---------- */

export const dealSide = pgEnum("deal_side", ["buyer", "seller", "dual"]);
export const dealStatus = pgEnum("deal_status", ["pre_contract", "under_contract", "closed", "cancelled"]);

export const deals = pgTable(
  "deals",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    propertyAddress: text("property_address").notNull(),
    side: dealSide("side").notNull(),
    status: dealStatus("status").notNull().default("under_contract"),
    price: integer("price"),
    commissionPct: real("commission_pct"),
    commissionFlat: integer("commission_flat"),
    closingDate: date("closing_date"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("deals_user_idx").on(t.userId)],
);

export const deadlines = pgTable(
  "deadlines",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").notNull().references(() => deals.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    dueDate: date("due_date").notNull(),
    // Extracted deadlines stay inactive until an agent verifies them.
    source: text("source").notNull().default("manual"), // manual | extracted
    sourceCitation: text("source_citation"),
    confidence: real("confidence"),
    verifiedBy: uuid("verified_by"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("deadlines_deal_idx").on(t.dealId), index("deadlines_user_due_idx").on(t.userId, t.dueDate)],
);

export const documents = pgTable(
  "documents",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    dealId: uuid("deal_id").references(() => deals.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id").references(() => contacts.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    category: text("category"),
    mimeType: text("mime_type").notNull(),
    size: integer("size").notNull(),
    storageKey: text("storage_key").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("documents_deal_idx").on(t.dealId)],
);

/* ---------- Listings ---------- */

export const listings = pgTable(
  "listings",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    address: text("address").notNull(),
    city: text("city"),
    state: text("state"),
    price: integer("price"),
    beds: real("beds"),
    baths: real("baths"),
    sqft: integer("sqft"),
    status: text("status").notNull().default("coming_soon"),
    features: text("features"), // agent-entered facts only
    description: text("description"),
    slug: text("slug"),
    published: boolean("published").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("listings_user_idx").on(t.userId), uniqueIndex("listings_slug_idx").on(t.slug)],
);

/* ---------- Audit + usage ---------- */

export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity"),
    entityId: text("entity_id"),
    detail: jsonb("detail").$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index("audit_user_idx").on(t.userId, t.createdAt)],
);

export const usage = pgTable(
  "usage",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    month: text("month").notNull(), // YYYY-MM
    aiActions: integer("ai_actions").notNull().default(0),
  },
  (t) => [uniqueIndex("usage_user_month_idx").on(t.userId, t.month)],
);

/* ---------- Investment deal analyzer ---------- */

export const propertyAnalyses = pgTable(
  "property_analyses",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    address: text("address").notNull(),
    // Facts typed or pasted by the user, plus the assumptions behind each estimate.
    inputs: jsonb("inputs").$type<Record<string, unknown>>().notNull(),
    // Denormalized results for sorting the deal list. Recomputed on every save.
    arv: integer("arv"),
    maxOffer: integer("max_offer"),
    flipProfit: integer("flip_profit"),
    cashFlow: integer("cash_flow"),
    grade: text("grade").notNull().default("incomplete"),
    // AI photo review: suggested repair lines and what it saw. Always labelled as estimates.
    aiReview: jsonb("ai_review").$type<{ lines: { label: string; low: number; high: number; note?: string }[]; observations: string[]; generatedBy: string; at: string } | null>(),
    // Where outside data came from (e.g. "rentcast"), for audit.
    dataSources: text("data_sources").array().notNull().default(sql`'{}'::text[]`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("property_analyses_user_idx").on(t.userId, t.updatedAt)],
);
