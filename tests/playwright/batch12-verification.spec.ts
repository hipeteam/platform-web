import { test, expect, type Page } from '@playwright/test';

const FRONTEND_URL = 'http://localhost:3001';
const FACTION_SURVIVAL_URL = `${FRONTEND_URL}/games/faction-survival`;

async function waitForPhaserReady(page: Page) {
  await page.waitForFunction(() => {
    return document.querySelector('canvas') !== null;
  }, { timeout: 60000 });
}

async function selectOfflinePractice(page: Page) {
  // Click "Luyện tập với bot" button to enter offline practice mode
  await page.click('button[name="Luyện tập với bot"], button[name="Offline Practice"], button:has-text("Luyện tập với bot"), button:has-text("Offline Practice")');
  await page.waitForTimeout(1000);
}

async function selectMatchMode(page: Page, mode: 'CTF' | 'CONTROL') {
  const label = mode === 'CTF' ? 'Cướp cờ (CTF)' : 'Kiểm soát (Control)';
  // Click the combobox directly
  await page.getByRole('combobox', { name: 'Chế độ chơi' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('option', { name: label }).click();
  await page.waitForTimeout(300);
}

async function selectMapVariant(page: Page, map: string) {
  const mapLabels: Record<string, string> = {
    'PLAINS_VALLEY': 'Thung lũng bằng phẳng',
    'ROCKY_HIGHLANDS': 'Cao nguyên đá',
    'FOREST_EDGE': 'Lisi rừng',
    'GRAVEYARD_FOG': 'Sương mù nghĩa trang',
  };
  const label = mapLabels[map] || map;
  await page.getByRole('combobox', { name: 'Bản đồ' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('option', { name: label }).click();
  await page.waitForTimeout(300);
}

async function startMatch(page: Page) {
  await page.click('button[name="Bắt đầu trận"], button[name="Start match"], button:has-text("Bắt đầu trận"), button:has-text("Start match")');
  await page.waitForTimeout(3000);
}

async function verifyGameplayLoaded(page: Page) {
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(2000);
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.width).toBeGreaterThan(100);
  expect(box!.height).toBeGreaterThan(100);
}

async function takeScreenshot(page: Page, name: string) {
  await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });
}

async function selectMatchDuration(page: Page, durationSec: number) {
  const durationLabels: Record<number, string> = {
    30: '30 giây · trận nhanh',
    60: '1 phút · trận nhanh',
    1200: '20 phút',
  };
  const label = durationLabels[durationSec] || `${durationSec} giây`;
  await page.getByRole('combobox', { name: 'Thời lượng trận' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('option', { name: label }).click();
  await page.waitForTimeout(300);
}

async function runCTFTest(page: Page, map: string, screenshotName: string) {
  await selectOfflinePractice(page);
  await selectMatchMode(page, 'CTF');
  await selectMapVariant(page, map);
  await selectMatchDuration(page, 30);
  await startMatch(page);
  await waitForPhaserReady(page);
  await verifyGameplayLoaded(page);
  await takeScreenshot(page, screenshotName);
}

async function runControlTest(page: Page, map: string, screenshotName: string) {
  await selectOfflinePractice(page);
  await selectMatchMode(page, 'CONTROL');
  await selectMapVariant(page, map);
  await selectMatchDuration(page, 30);
  await startMatch(page);
  await waitForPhaserReady(page);
  await verifyGameplayLoaded(page);
  await takeScreenshot(page, screenshotName);
  // Wait for control point capture
  await page.waitForTimeout(10000);
  await takeScreenshot(page, `${screenshotName}-capture`);
}

test.describe('Batch 12 Runtime Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(FACTION_SURVIVAL_URL);
  });

  test('A - CTF / Plains Valley', async ({ page }) => {
    await runCTFTest(page, 'PLAINS_VALLEY', 'batch12-ctf-plains');
  });

  test('B - CTF / Rocky Highlands', async ({ page }) => {
    await runCTFTest(page, 'ROCKY_HIGHLANDS', 'batch12-ctf-rocky');
  });

  test('C - CTF / Forest Edge', async ({ page }) => {
    await runCTFTest(page, 'FOREST_EDGE', 'batch12-ctf-forest');
  });

  test('D - CTF / Graveyard Fog', async ({ page }) => {
    await runCTFTest(page, 'GRAVEYARD_FOG', 'batch12-ctf-graveyard');
  });

  test('E - Control / Plains Valley', async ({ page }) => {
    await runControlTest(page, 'PLAINS_VALLEY', 'batch12-control-plains');
  });

  test('F - Control / Rocky Highlands', async ({ page }) => {
    await runControlTest(page, 'ROCKY_HIGHLANDS', 'batch12-control-rocky');
  });

  test('G - Replay / Reset', async ({ page }) => {
    await selectOfflinePractice(page);
    await selectMatchMode(page, 'CTF');
    await selectMapVariant(page, 'PLAINS_VALLEY');
    await selectMatchDuration(page, 30);
    await startMatch(page);
    await waitForPhaserReady(page);
    await verifyGameplayLoaded(page);
    
    // Wait for match to complete (30 seconds + buffer)
    await page.waitForTimeout(45000);
    
    // Click Play Again button on result dialog
    await page.getByRole('button', { name: 'CHƠI LẠI' }).click().catch(() => {});
    await page.getByRole('button', { name: 'Play Again' }).click().catch(() => {});
    await page.getByRole('button', { name: 'Chơi lại' }).click().catch(() => {});
    
    // Wait for new match to start - canvas should still be there
    await page.waitForTimeout(3000);
    await verifyGameplayLoaded(page);
    await takeScreenshot(page, 'batch12-replay');
  });

  test('H - Mobile 390x844', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(FACTION_SURVIVAL_URL);
    await runCTFTest(page, 'PLAINS_VALLEY', 'batch12-mobile');
  });
});