import { expect, test } from "@playwright/test";

test("home page shows the Glow & Co brand", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Glow & Co/i })).toBeVisible();
});
