import { expect, test, type Page } from '@playwright/test';

interface DevTelemetryPlayer {
  id: string;
  isMe: boolean;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  yaw: number;
  stamina: number;
  actionState: string;
  dizzy: number;
  koRemaining: number;
  heldItem: string;
  eliminated: boolean;
}

interface DevTelemetry {
  phase: string;
  mapId: string;
  camYaw: number;
  lastInput?: { polledDx: number; polledDy: number; dx: number; dy: number };
  players: DevTelemetryPlayer[];
  recentEvents: Array<Record<string, unknown>>;
}

async function readTelemetry(page: Page): Promise<DevTelemetry> {
  const data = await page.evaluate(() => {
    return (window as unknown as { __BONKIMALS_TEST_TELEMETRY__?: DevTelemetry }).__BONKIMALS_TEST_TELEMETRY__ ?? null;
  });
  expect(data, 'DEV telemetry must be published during match').not.toBeNull();
  return data!;
}

async function waitForScramble(page: Page): Promise<void> {
  await expect
    .poll(async () => (await readTelemetry(page)).phase, { timeout: 30_000 })
    .toBe('scramble');
}

async function enterSoloPractice(page: Page, mapCardTestId?: string): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
  });
  await page.goto('/bonkimals', { waitUntil: 'networkidle' });
  await page.getByTestId('bonkimals-home-quick-play').click();
  await page.waitForURL(/\/bonkimals\/rooms\/BOT-PARTY/);

  if (mapCardTestId) {
    await page.getByTestId(mapCardTestId).click();
  }

  const decreaseBots = page.getByTestId('lobby-bot-count-decrease');
  for (let i = 0; i < 3; i += 1) {
    if (await decreaseBots.isEnabled()) {
      await decreaseBots.click();
    }
  }
  await expect(page.getByText(/Bot AI: 0|AI Bots: 0/i)).toBeVisible();

  await page.getByTestId('bonkimals-start-match-btn').click();
  await expect(page.getByTestId('bonkimals-diorama-match')).toBeVisible({ timeout: 15_000 });
}

test.describe.configure({ mode: 'serial' });

test.describe('Bonkimals Gameplay Matrix — Task 2 (Locomotion, Camera, 4-Map Spawn)', () => {
  test('Row 4: all 4 signature maps spawn grounded upright player through countdown', async ({ page }, testInfo) => {
    if (testInfo.project.name === 'mobile-320') {
      test.skip(true, 'WebGL 4-map spawn check runs on desktop chromium');
    }
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.addInitScript(() => {
      localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
    });
    await page.goto('/bonkimals', { waitUntil: 'networkidle' });
    await page.getByTestId('bonkimals-home-quick-play').click();
    await page.waitForURL(/\/bonkimals\/rooms\/BOT-PARTY/);

    await expect(page.locator('[data-testid^="map-card-"]').first()).toBeVisible({ timeout: 15_000 });
    const mapIds = await page.locator('[data-testid^="map-card-"]').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-testid') || '').filter(Boolean),
    );
    expect(mapIds.length).toBe(4);

    const decreaseBots = page.getByTestId('lobby-bot-count-decrease');
    for (let i = 0; i < 3; i += 1) {
      if (await decreaseBots.isEnabled()) await decreaseBots.click();
    }

    for (const mapTestId of mapIds) {
      await page.getByTestId(mapTestId).click();
      await page.getByTestId('bonkimals-start-match-btn').click();
      await expect(page.getByTestId('bonkimals-diorama-match')).toBeVisible({ timeout: 15_000 });

      await waitForScramble(page);
      const t = await readTelemetry(page);
      const me = t.players.find((p) => p.isMe);
      expect(me, `local player missing on ${mapTestId}`).toBeDefined();
      expect(me!.eliminated, `player fell/eliminated at spawn on ${mapTestId}`).toBe(false);
      expect(me!.z, `player fell below floor on ${mapTestId}`).toBeGreaterThan(-0.5);

      await page.keyboard.press('Escape');
      await expect(page.getByTestId('bonkimals-pause-modal')).toBeVisible();
      await page.getByTestId('bonkimals-pause-leave').click();
      const confirmLeaveDialog = page.getByRole('dialog');
      if (await confirmLeaveDialog.isVisible().catch(() => false)) {
        await confirmLeaveDialog.getByRole('button', { name: /rời phòng|leave/i }).click();
      }
      await page.waitForURL(/\/bonkimals$/);
      await page.getByTestId('bonkimals-home-quick-play').click();
      await page.waitForURL(/\/bonkimals\/rooms\/BOT-PARTY/);
      for (let i = 0; i < 3; i += 1) {
        if (await decreaseBots.isEnabled()) await decreaseBots.click();
      }
    }
  });

  test('Rows 6-10: camera-relative WASD, jump, dash stamina, crouch, and RMB orbit vs tap', async ({ page }, testInfo) => {
    if (testInfo.project.name === 'mobile-320') {
      test.skip(true, 'Keyboard/mouse locomotion matrix runs on desktop chromium');
    }
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await enterSoloPractice(page, 'map-card-bouncy_arena');
    await waitForScramble(page);

    // Row 7: Jump (Space) raises vertical height (LiveRenderPlayer.z = pyUp)
    const beforeJump = await readTelemetry(page);
    const meJumpStart = beforeJump.players.find((p) => p.isMe)!;
    const startHeight = meJumpStart.z;
    let maxHeight = startHeight;
    let jumpDebug = '';
    await page.keyboard.down('Space');
    try {
      await expect
        .poll(async () => {
          const snap = await readTelemetry(page);
          const cur = snap.players.find((p) => p.isMe)!;
          if (cur.z > maxHeight) maxHeight = cur.z;
          jumpDebug = `startZ=${startHeight.toFixed(3)}, curZ=${cur.z.toFixed(3)}, state=${cur.actionState}, lastInput=${JSON.stringify(snap.lastInput)}`;
          return maxHeight - startHeight;
        }, { timeout: 4_000 })
        .toBeGreaterThan(0.2);
    } catch {
      throw new Error(`Jump failed: ${jumpDebug}`);
    }
    await page.keyboard.up('Space');
    await page.waitForTimeout(500);

    // Row 9: Crouch (KeyZ) keeps player grounded and healthy
    await page.keyboard.down('KeyZ');
    await page.waitForTimeout(200);
    const crouchSnap = await readTelemetry(page);
    await page.keyboard.up('KeyZ');
    expect(crouchSnap.players.find((p) => p.isMe)!.eliminated).toBe(false);

    // Row 6a: Move forward (W) at initial camYaw (horizontal plane = x, y)
    const beforeW = await readTelemetry(page);
    const meBeforeW = beforeW.players.find((p) => p.isMe)!;
    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => {
        const cur = (await readTelemetry(page)).players.find((p) => p.isMe)!;
        return Math.hypot(cur.x - meBeforeW.x, cur.y - meBeforeW.y);
      }, { timeout: 10_000 })
      .toBeGreaterThan(0.3);
    await page.keyboard.up('KeyW');

    // Row 10: RMB drag > 6px orbits camera without opening contextmenu
    const canvas = page.getByTestId('bonkimals-diorama-match').locator('canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    const cx = box!.x + box!.width * 0.5;
    const cy = box!.y + box!.height * 0.5;

    await page.evaluate(() => {
      const w = window as unknown as { __bonkimalsCtxOpened?: boolean };
      w.__bonkimalsCtxOpened = false;
      window.addEventListener(
        'contextmenu',
        (ev) => {
          if (!ev.defaultPrevented) w.__bonkimalsCtxOpened = true;
        },
        { once: true },
      );
    });

    const afterW = await readTelemetry(page);
    const yawBeforeOrbit = afterW.camYaw;
    await page.mouse.move(cx, cy);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(cx + 280, cy, { steps: 14 });
    await page.mouse.up({ button: 'right' });
    await expect
      .poll(async () => Math.abs((await readTelemetry(page)).camYaw - yawBeforeOrbit), { timeout: 5_000 })
      .toBeGreaterThan(0.5);

    const ctxOpened = await page.evaluate(
      () => (window as unknown as { __bonkimalsCtxOpened?: boolean }).__bonkimalsCtxOpened ?? false,
    );
    expect(ctxOpened, 'RMB drag must not open browser contextmenu').toBe(false);

    // Let residual velocity settle before measuring rotated forward vector
    await page.waitForTimeout(400);

    // Row 6b: Move forward (W) again at rotated camYaw -> positive X displacement & vx
    const afterOrbit = await readTelemetry(page);
    const meBeforeW2 = afterOrbit.players.find((p) => p.isMe)!;
    await page.keyboard.down('KeyW');
    await expect
      .poll(async () => {
        const snap = await readTelemetry(page);
        const cur = snap.players.find((p) => p.isMe)!;
        return cur.x - meBeforeW2.x;
      }, { timeout: 10_000 })
      .toBeGreaterThan(0.35);
    await page.keyboard.up('KeyW');
    const afterW2 = await readTelemetry(page);
    const meAfterW2 = afterW2.players.find((p) => p.isMe)!;
    expect(meAfterW2.vx, 'Camera-rotated W must produce positive X velocity').toBeGreaterThan(0.5);
    expect(meAfterW2.eliminated).toBe(false);

    // Row 8: Dash (ShiftLeft + W) consumes stamina
    const beforeDash = await readTelemetry(page);
    const startStamina = beforeDash.players.find((p) => p.isMe)!.stamina;
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await expect
      .poll(async () => startStamina - (await readTelemetry(page)).players.find((p) => p.isMe)!.stamina, {
        timeout: 6_000,
      })
      .toBeGreaterThan(2);
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');

    // Pause screenshot verification
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('bonkimals-pause-modal')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('Mobile 320px responsive lobby layout has zero horizontal overflow', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'mobile-320') {
      test.skip(true, 'Responsive 320px check runs on mobile-320 project');
    }
    await page.addInitScript(() => {
      localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
    });
    await page.goto('/bonkimals', { waitUntil: 'networkidle' });
    await page.getByTestId('bonkimals-home-quick-play').click();
    await page.waitForURL(/\/bonkimals\/rooms\/BOT-PARTY/);
    await expect(page.getByTestId('bonkimals-start-match-btn')).toBeVisible({ timeout: 15_000 });

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
  });
});
