import { expect, test, type Page } from '@playwright/test';

interface DevTelemetry {
  phase: string;
  mapId: string;
  camYaw: number;
  players: Array<{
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
  }>;
  recentEvents: Array<Record<string, unknown>>;
}

async function readTelemetry(page: Page): Promise<DevTelemetry> {
  const data = await page.evaluate(() => {
    return (window as unknown as { __BONKIMALS_TEST_TELEMETRY__?: DevTelemetry }).__BONKIMALS_TEST_TELEMETRY__ ?? null;
  });
  expect(data, 'DEV telemetry must be published during match').not.toBeNull();
  return data!;
}

test.describe('Bonkimals Combat, Skill & Emote Matrix — Task 3 (Rows 11-24)', () => {
  test('2-actor match: combat inputs, grab hands, species skill event, and emote wheel', async ({
    page,
  }, testInfo) => {
    if (testInfo.project.name === 'mobile-320') {
      test.skip(true, 'Desktop keyboard combat & emote matrix runs on desktop chromium');
    }
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });

    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
    });
    await page.goto('/bonkimals', { waitUntil: 'networkidle' });
    await page.getByTestId('bonkimals-home-quick-play').click();
    await page.waitForURL(/\/bonkimals\/rooms\/BOT-PARTY/);

    // Configure 1 AI bot (2-actor deterministic match) on Bouncy Arena
    await page.getByTestId('map-card-bouncy_arena').click();
    const decreaseBots = page.getByTestId('lobby-bot-count-decrease');
    await decreaseBots.click();
    await decreaseBots.click();
    await expect(page.getByText(/Bot AI: 1\b|AI Bots: 1\b/i)).toBeVisible();

    await page.getByTestId('bonkimals-start-match-btn').click();
    await expect(page.getByTestId('bonkimals-diorama-match')).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(async () => (await readTelemetry(page)).phase, { timeout: 30_000 })
      .toBe('scramble');

    const startSnap = await readTelemetry(page);
    expect(startSnap.players.length).toBe(2);

    // Row 20: Species skill (KeyR) emits real SkillTriggered SimEvent
    await page.keyboard.press('KeyR');
    await expect
      .poll(
        async () => {
          const t = await readTelemetry(page);
          return t.recentEvents.some((ev) => 'SkillTriggered' in ev);
        },
        { timeout: 6_000 },
      )
      .toBe(true);

    // Row 11-16: Combat actions (Punch, Charge Punch, Kick, Dropkick, Headbutt, Roll, Guard)
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(150);
    await page.keyboard.down('KeyJ');
    await page.waitForTimeout(650);
    await page.keyboard.up('KeyJ');
    await page.keyboard.press('KeyK');
    await page.keyboard.down('Space');
    await page.keyboard.press('KeyK');
    await page.keyboard.up('Space');
    await page.keyboard.press('KeyC');
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.press('KeyC');
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.down('KeyB');
    await page.waitForTimeout(180);
    await page.keyboard.up('KeyB');

    // Row 17: Independent two-hand grab (Q / E)
    await page.keyboard.down('KeyQ');
    await page.keyboard.down('KeyE');
    await page.waitForTimeout(180);
    await page.keyboard.up('KeyE');
    await page.keyboard.up('KeyQ');

    // Row 24: Emote wheel open (Tab) -> select slot 1 -> closes & shows toast
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('bonkimals-emote-wheel')).toBeVisible({ timeout: 5_000 });
    await page.keyboard.press('1');
    await expect(page.getByTestId('bonkimals-emote-wheel')).toBeHidden({ timeout: 5_000 });
    await expect(page.getByTestId('bonkimals-emote-toast')).toBeVisible({ timeout: 5_000 });

    const endSnap = await readTelemetry(page);
    expect(endSnap.players.find((p) => p.isMe)).toBeDefined();
    expect(pageErrors).toEqual([]);
  });
});
