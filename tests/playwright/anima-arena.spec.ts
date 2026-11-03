import { expect, test } from "@playwright/test";

test.describe("Anima Arena product page", () => {
  test("navigates to Anima Arena from sidebar and renders tabs", async ({ page }) => {
    await page.goto("/anima-arena");

    // Check heading
    await expect(page.getByRole("heading", { name: "Anima Arena" })).toBeVisible();

    // Check tabs
    await expect(page.getByRole("tab", { name: /Đấu Trường 1v1/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Boss Thế Giới/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Đội Hình/i })).toBeVisible();

    // Switch to Boss Thế Giới tab
    await page.getByRole("tab", { name: /Boss Thế Giới/i }).click();
    await expect(page.getByText(/Đại Boss Thế Giới: Cự Thạch Hộ Vệ/i)).toBeVisible();
  });

  test("displays connection status bar with guest profile", async ({ page }) => {
    await page.goto("/anima-arena");
    await expect(page.getByText(/Máy chủ Realtime:/i)).toBeVisible();
    await expect(page.getByText(/Tamer /i)).toBeVisible();
  });
});
