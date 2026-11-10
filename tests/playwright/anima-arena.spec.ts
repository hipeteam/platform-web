import { expect, test } from "@playwright/test";

test.describe("Anima Arena Slither game", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("devnexus_clean_slate_epoch", "production_clean_slate_2026_11_08_v2_4v4");
      window.localStorage.setItem("anima_beasts_starter_claimed_v1", "1");
      window.localStorage.setItem("anima_beasts_starter_welcome_v1", "1");
      window.localStorage.setItem("anima_beasts_starter_claimed_v1::guest", "1");
      window.localStorage.setItem("anima_beasts_starter_welcome_v1::guest", "1");
      window.localStorage.setItem("anima_beasts_full_deploy_reset_v6_migrated::guest", "true");
      window.sessionStorage.setItem("anima_checkin_prompted_today", "true");
    });
  });

  test("opens Slither from the Anima Arena page", async ({ page }) => {
    await page.goto("/anima-arena");
    await page.getByTestId("slither-button").click();

    await expect(page).toHaveURL(/\/anima-arena\/slither$/);
    await expect(page.getByRole("button", { name: "Vào trận" })).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("renders the Slither lobby and game canvas", async ({ page }) => {
    await page.goto("/anima-arena/slither");

    await expect(page.getByRole("button", { name: "Vào trận" })).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible();
  });
});
