import { test, expect } from "@playwright/test";

// Runs only against a build with the dashboard switched off.
test.skip(process.env.NEXT_PUBLIC_DASHBOARD_ENABLED === "1", "dashboard is enabled in this build");

test("website-only mode hides the agent dashboard", async ({ page }) => {
  for (const path of ["/app", "/login", "/signup", "/app/leads"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/#join$/);
  }
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Join early access" })).toBeVisible();
});
