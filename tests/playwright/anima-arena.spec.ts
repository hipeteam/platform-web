import { expect, test } from "@playwright/test";

test.describe("Anima Arena product page", () => {
  test("navigates to Anima Arena and renders slither game arena", async ({ page }) => {
    await page.goto("/arena");

    // Check heading & arena online chip
    await expect(page.getByRole("heading", { name: /Slither Arena Online/i }).first()).toBeVisible();
    await expect(page.getByText(/Đấu Trường Online/i).first()).toBeVisible();
  });

  test("renders arena canvas and game screen", async ({ page }) => {
    await page.goto("/arena");
    await expect(page.getByRole("heading", { name: /Slither Arena Online/i }).first()).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible();
  });
});
