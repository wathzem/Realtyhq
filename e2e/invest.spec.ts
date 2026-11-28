import { test, expect } from "@playwright/test";

test.skip(process.env.NEXT_PUBLIC_DASHBOARD_ENABLED !== "1", "dashboard is off in this build");

test("investor analyzes a HUD flip, saves it and sees it ranked", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Rae Investor");
  await page.getByLabel("Email").fill(`inv${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Start 14-day trial" }).click();
  await expect(page.getByRole("heading", { name: "Nice to meet you, Rae." })).toBeVisible();

  await page.goto("/app/invest");
  await expect(page.getByRole("heading", { name: "Deal finder" })).toBeVisible();
  await expect(page.getByText("HUD Homes", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open site ↗" }).first()).toHaveAttribute("href", "https://www.hudhomestore.gov/");

  // Start from the HUD source card
  await page.getByRole("link", { name: "Analyze a HUD Homes property →" }).click();
  await expect(page.getByRole("heading", { name: "Analyze a property" })).toBeVisible();
  await expect(page.getByText("HUD Homes: buying rules")).toBeVisible();

  // Paste listing text: only written facts are filled in
  await page.getByLabel("Listing text").fill("3 bd, 2 ba ranch, 1,400 sq ft, built in 1962. Listed at $150,000. Needs a new roof.");
  await page.getByRole("button", { name: "Fill in details" }).click();
  await expect(page.getByText(/Filled in 5 details/)).toBeVisible();
  await page.locator('input[name="address"]').fill("88 Elm St, Dayton, OH 45402");

  // Moderate condition: 1400 * $45 mid = $63,000 + 10% = $69,300
  await page.locator("label").filter({ hasText: "Moderate" }).click();
  await expect(page.getByTestId("rehab")).toHaveText("$69,300");

  // ARV from 3 comps at $200, $220, $180 / sq ft → median $200 × 1400 = $280,000
  for (const [addr, price] of [["1 Oak St", "300,000"], ["2 Oak St", "330,000"], ["3 Oak St", "270,000"]]) {
    await page.getByRole("button", { name: "+ Add a comp" }).click();
    await page.getByLabel("Comp address").last().fill(addr);
    await page.getByLabel("Comp price").last().fill(price);
    await page.getByLabel("Comp square feet").last().fill("1500");
  }
  await expect(page.getByTestId("arv")).toHaveText("$280,000");
  // 70% rule: 280,000 * 0.7 - 69,300 = 126,700
  await expect(page.getByTestId("max-offer")).toHaveText("$126,700");
  await expect(page.getByTestId("verdict")).toContainText("above the 70% rule max offer");

  // Rental
  await page.locator('input[name="monthlyRent"]').fill("1,900");
  await expect(page.getByTestId("rental")).toContainText("Cash flow");

  // Keyword repair suggestions (no AI key in CI)
  await page.getByRole("button", { name: "List repairs" }).click();
  await page.getByLabel("Condition notes").fill("Roof is old and the kitchen is dated.");
  await page.getByRole("button", { name: "Suggest repairs" }).click();
  await expect(page.getByLabel("Repair").first()).toHaveValue("Roof replacement");
  await expect(page.getByLabel("Repair").nth(1)).toHaveValue("Kitchen remodel");
  // Roof 9k-20k + kitchen 15k-40k → mid 42,000 + 10% = 46,200
  await expect(page.getByTestId("rehab")).toHaveText("$46,200");

  await page.getByRole("button", { name: "Save this deal" }).click();
  await expect(page.getByRole("heading", { name: "88 Elm St, Dayton, OH 45402" })).toBeVisible();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.getByTestId("rehab")).toHaveText("$46,200");

  // Edit and save again
  await page.locator('input[name="purchasePrice"]').fill("120,000");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator('input[name="purchasePrice"]')).toHaveValue("120,000");

  await page.goto("/app/invest");
  const card = page.getByRole("link", { name: /88 Elm St/ });
  await expect(card).toContainText("HUD Homes");
  await expect(card).toContainText("$120,000");
  await expect(card).toContainText("Worth a closer look");

  // Delete
  await card.click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/app\/invest$/);
  await expect(page.getByText("No deals analyzed yet")).toBeVisible();
});
