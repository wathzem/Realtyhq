import { test, expect } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const email = `agent${Date.now()}@example.com`;
const password = "correct horse battery";

test("waitlist signup with referral", async ({ page, request }) => {
  const res = await request.post("/api/waitlist", {
    data: { name: "Ref Owner", email: `ref${Date.now()}@example.com`, role: "solo_agent", state: "TX" },
  });
  const { refCode } = await res.json();
  await page.goto(`/?ref=${refCode}&utm_source=e2e#join`);
  await page.getByPlaceholder("Your name").fill("Jamie Agent");
  await page.getByPlaceholder("you@brokerage.com").fill(`wl${Date.now()}@example.com`);
  await page.locator("#wl-role").selectOption("team_lead");
  await page.locator("#wl-state").selectOption("FL");
  await page.getByRole("button", { name: "Join early access" }).click();
  await expect(page.getByText("You're on the list.")).toBeVisible();
  await expect(page.getByTestId("referral-url")).toContainText("?ref=");
});

test("agent signs up, manages a client, approves a draft, tracks a deal", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Dana Rivers");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Start 14-day trial" }).click();
  await expect(page.getByRole("heading", { name: "Nice to meet you, Dana." })).toBeVisible();
  await page.getByRole("button", { name: "Go to my dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Dana." })).toBeVisible();

  // Add a client
  await page.goto("/app/leads/new");
  await page.locator('input[name="firstName"]').fill("Maya");
  await page.locator('input[name="lastName"]').fill("Chen");
  await page.locator('input[name="email"]').fill("maya@example.com");
  await page.locator('input[name="phone"]').fill("5125550100");
  await page.locator('select[name="timeline"]').selectOption("0-3 months");
  await page.locator('select[name="preapproved"]').selectOption("yes");
  await page.locator('input[name="budgetMax"]').fill("650,000");
  await page.locator('input[name="areas"]').fill("Lincoln Park");
  await page.getByRole("button", { name: "Add client" }).click();
  await expect(page.getByRole("heading", { name: "Maya Chen" })).toBeVisible();
  await expect(page.getByText("Pre-approved for financing")).toBeVisible();

  // Log a call
  await page.locator("label").filter({ hasText: /^Call$/ }).click();
  await page.getByPlaceholder("What happened?").fill("Wants 3 bed, needs a yard for the dog.");
  await page.getByRole("button", { name: "Log it" }).click();
  await expect(page.getByText("Wants 3 bed, needs a yard for the dog.")).toBeVisible();

  // Draft and approve
  await page.getByRole("button", { name: "Draft follow-up email" }).click();
  await expect(page.getByText("Draft ready for your review")).toBeVisible();
  await page.goto("/app/inbox");
  await expect(page.getByText("Email to")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Approved, ready to send")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Mail" })).toHaveAttribute("href", /^mailto:maya@example.com/);
  await page.getByRole("button", { name: "Mark sent" }).click();
  await expect(page.getByText("Nothing waiting")).toBeVisible();

  // Deal with deadlines
  await page.goto("/app/deals/new");
  await page.locator('input[name="propertyAddress"]').fill("412 Alder St, Austin, TX");
  await page.locator('input[name="price"]').fill("600000");
  await page.locator('input[name="commissionPct"]').fill("2.5");
  const d = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  await page.locator('input[name="acceptanceDate"]').fill(d(-5));
  await page.locator('input[name="closingDate"]').fill(d(30));
  await page.locator('input[name="inspectionDays"]').fill("10");
  await page.getByRole("button", { name: "Create deal" }).click();
  await expect(page.getByRole("heading", { name: "412 Alder St, Austin, TX" })).toBeVisible();
  await expect(page.getByText("Inspection contingency ends")).toBeVisible();
  await expect(page.getByText("$15,000")).toBeVisible();

  // Dashboard reflects it
  await page.goto("/app");
  await expect(page.getByText("Inspection contingency ends")).toBeVisible();
  await expect(page.getByText("Maya Chen")).toBeVisible();

  // Export
  const resp = await page.request.get("/api/export/contacts");
  expect(resp.status()).toBe(200);
  expect(await resp.text()).toContain("maya@example.com");

  // Log out and back in
  await page.getByRole("button", { name: "Log out" }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That email and password don't match.")).toBeVisible();
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Dana." })).toBeVisible();
});

test("one agent cannot see another agent's client", async ({ page, browser }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Dana." })).toBeVisible();
  await page.goto("/app/leads");
  await page.getByText("Maya Chen").click();
  await page.waitForURL(/\/app\/leads\/[0-9a-f-]{36}$/);
  const url = page.url();

  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto("/signup");
  await p2.getByLabel("Full name").fill("Other Agent");
  await p2.getByLabel("Email").fill(`other${Date.now()}@example.com`);
  await p2.getByLabel("Password").fill(password);
  await p2.getByRole("button", { name: "Start 14-day trial" }).click();
  await expect(p2.getByRole("heading", { name: "Nice to meet you, Other." })).toBeVisible();
  await p2.goto(url);
  await expect(p2.getByText("Not found")).toBeVisible();
  await expect(p2.getByText("Maya Chen")).toHaveCount(0);
  const csv = await (await p2.request.get("/api/export/contacts")).text();
  expect(csv).not.toContain("maya@example.com");
  await other.close();
});
