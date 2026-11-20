import { expect, test, type ConsoleMessage, type Page, type TestInfo } from '@playwright/test';
import zlib from 'node:zlib';

const BENIGN_ERROR =
  /net::ERR_(ABORTED|CONNECTION_REFUSED|CONNECTION_CLOSED)|WebSocket (connection|is closed|to .* closed)|Failed to load resource|CORS|Access-Control-Allow-Origin/i;

function trackConsole(page: Page) {
  const errors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  return { errors, pageErrors };
}

/** Skip WebGL-heavy tests on mobile-320 project (no WebGL in CI). */
function skipOnMobile320(testInfo: TestInfo): void {
  if (testInfo.project.name === 'mobile-320') {
    test.skip(true, 'WebGL-heavy test skipped on mobile-320');
  }
}

function analyzePngMetrics(pngBuffer: Buffer): { uniqueColors: number; avgLuma: number } {
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatChunks: Buffer[] = [];

  while (offset < pngBuffer.length) {
    const len = pngBuffer.readUInt32BE(offset);
    const type = pngBuffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = pngBuffer.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const recon = Buffer.alloc(height * stride);

  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const byte = raw[rowStart + x];
      const left = x >= bpp ? recon[outStart + x - bpp] : 0;
      const up = y > 0 ? recon[outStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? recon[outStart - stride + x - bpp] : 0;
      let val = byte;
      if (filter === 1) val = (byte + left) & 0xff;
      else if (filter === 2) val = (byte + up) & 0xff;
      else if (filter === 3) val = (byte + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paeth(left, up, upLeft)) & 0xff;
      recon[outStart + x] = val;
    }
  }

  const colors = new Set<string>();
  let totalLuma = 0;
  let count = 0;
  const stepY = Math.max(1, Math.floor(height / 36));
  const stepX = Math.max(1, Math.floor(width / 48));
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * bpp;
      const r = recon[idx];
      const g = recon[idx + 1];
      const b = recon[idx + 2];
      colors.add(`${r >> 2},${g >> 2},${b >> 2}`);
      totalLuma += 0.299 * r + 0.587 * g + 0.114 * b;
      count += 1;
    }
  }

  return {
    uniqueColors: colors.size,
    avgLuma: count > 0 ? totalLuma / count : 0,
  };
}

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test.describe('Bonkimals Full E2E: Home -> Roster -> BOT-PARTY -> Party Animals Controls -> Pause/Settings -> Touch HUD', () => {
  test('Desktop flow: Home -> Roster -> BOT-PARTY -> Party Animals PC controls -> Pause Settings -> Resume (0 errors)', async ({
    page,
  }, testInfo) => {
    skipOnMobile320(testInfo);
    const trace = trackConsole(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => {
      localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
    });
    const backdropPropResponses = new Map<string, number>();
    page.on('response', (response) => {
      const pathname = new URL(response.url()).pathname;
      if (pathname.startsWith('/assets/bonkimals/props/kenney-mini-arcade/')) {
        backdropPropResponses.set(pathname, response.status());
      }
    });
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Home screen
    await page.goto('/bonkimals');
    await expect(page.getByTestId('bonkimals-home-quick-play')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('bonkimals-home-create-room')).toBeVisible();
    await expect(page.getByTestId('bonkimals-home-rooms-btn')).toBeVisible();
    await expect(page.getByTestId('bonkimals-home-roster-btn')).toBeVisible();
    await expect(page.getByTestId('bonkimals-tutorial-btn')).toBeVisible();

    // 2. Plushie Roster modal (8 species + 360 preview)
    await page.getByTestId('bonkimals-home-roster-btn').click();
    await expect(page.getByTestId('bonkimals-roster-modal')).toBeVisible();
    for (const sid of ['bo', 'miu', 'mochi', 'bep', 'com', 'bong', 'hatde', 'bu']) {
      await expect(page.getByTestId(`roster-species-${sid}`)).toBeVisible();
    }
    await page.getByTestId('roster-species-miu').click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('bonkimals-roster-modal')).toBeHidden();

    // 3. Navigate via Quick Play to /bonkimals/rooms/BOT-PARTY
    await page.getByTestId('bonkimals-home-quick-play').click();
    await expect(page).toHaveURL(/\/bonkimals\/rooms\/BOT-PARTY/);

    // Verify Arena-only lobby badge & 3D lobby canvas
    await expect(page.getByTestId('bonkimals-arena-mode-badge')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-testid="bonkimals-diorama-lobby"] canvas')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('bonkimals-stage-loading')).toBeHidden({ timeout: 10_000 });
    await expect.poll(() => backdropPropResponses.size).toBe(2);
    expect(Array.from(backdropPropResponses.values()).every((status) => status === 200)).toBe(true);

    // 4. Start BOT-PARTY Match
    await page.getByRole('button', { name: /bắt đầu trận|start match/i }).first().click();

    const matchStage = page.getByTestId('bonkimals-diorama-match');
    await expect(matchStage).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('bonkimals-live-scoreboard')).toBeVisible({ timeout: 10_000 });

    // Wait for intro + countdown to render active frames
    await page.waitForTimeout(800);

    // Desktop HUD visibility: DesktopKeyHints visible, Touch HUD hidden
    await expect(page.getByTestId('bonkimals-desktop-key-hints')).toBeVisible();
    await expect(page.getByTestId('bonkimals-touch-hud')).toHaveCount(0);

    // >= 2 overhead actor bars visible in arena
    const overheadCount = await page.getByTestId('bonkimals-overhead-bar').count();
    expect(overheadCount).toBeGreaterThanOrEqual(2);

    // Canvas pixel verification
    const matchCanvas = matchStage.locator('canvas');
    const matchBox = await matchCanvas.boundingBox();
    expect(matchBox).toBeTruthy();
    const matchStats = analyzePngMetrics(await page.screenshot({ clip: matchBox! }));
    expect(matchStats.uniqueColors).toBeGreaterThan(20);
    expect(matchStats.avgLuma).toBeGreaterThan(90);

    // 5. Exercise official Party Animals PC controls & combos
    const cx = (matchBox?.x ?? 400) + (matchBox?.width ?? 400) * 0.5;
    const cy = (matchBox?.y ?? 300) + (matchBox?.height ?? 300) * 0.5;

    // Movement WASD + Sprint Shift + Jump Space
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await page.waitForTimeout(100);
    await page.keyboard.press('Space');
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');

    // LMB tap (Punch)
    await page.mouse.move(cx, cy);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(45);
    await page.mouse.up({ button: 'left' });

    // LMB hold (>= 180ms Grab) + RMB click (Throw while holding LMB)
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(210);
    await page.mouse.click(cx, cy, { button: 'right' });
    await page.mouse.up({ button: 'left' });

    // RMB click without LMB (Kick) + MMB click (Headbutt)
    await page.mouse.click(cx, cy, { button: 'right' });
    await page.mouse.click(cx, cy, { button: 'middle' });

    // Keyboard fallbacks: J (Punch), K (Headbutt), L (Kick), I (Grab), F (Item), R (Skill), C (Dive)
    for (const code of ['KeyJ', 'KeyK', 'KeyL', 'KeyF', 'KeyR', 'KeyC']) {
      await page.keyboard.press(code);
    }

    // 6. Pause & Settings modal via ESC -> Graphics preset toggle -> Resume
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('bonkimals-pause-modal')).toBeVisible();
    await page.getByTestId('bonkimals-graphics-low').click();
    await page.getByTestId('bonkimals-graphics-high').click();
    await page.getByTestId('bonkimals-pause-resume').click();
    await expect(page.getByTestId('bonkimals-pause-modal')).toBeHidden();

    const realErrors = trace.errors.filter((e) => !BENIGN_ERROR.test(e));
    expect(trace.pageErrors, 'no uncaught page errors on desktop').toEqual([]);
    expect(realErrors, 'no fatal console/WebGL errors on desktop').toEqual([]);
  });

  test('Mobile Touch flow: coarse pointer displays VirtualJoystick & touch action buttons and hides DesktopKeyHints', async ({
    page,
  }, testInfo) => {
    skipOnMobile320(testInfo);
    const trace = trackConsole(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      localStorage.setItem('bonkimals:tutorial_completed_v1', '1');
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
      const origMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query: string) => {
        if (query.includes('pointer: coarse')) {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
          } as MediaQueryList;
        }
        if (query.includes('pointer: fine')) {
          return {
            matches: false,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
          } as MediaQueryList;
        }
        return origMatchMedia(query);
      };
    });

    await page.goto('/bonkimals/rooms/BOT-PARTY');
    await expect(page.getByTestId('bonkimals-stage-loading')).toBeHidden({ timeout: 15_000 });

    const matchTab = page.getByRole('tab', { name: /trận đấu|match/i });
    await expect(matchTab).toBeVisible({ timeout: 10_000 });
    await matchTab.click();

    const startBtn = page.getByRole('button', { name: /bắt đầu trận|start match/i }).first();
    await expect(startBtn).toBeVisible({ timeout: 10_000 });
    await startBtn.click();

    await expect(page.getByTestId('bonkimals-diorama-match')).toBeVisible({ timeout: 10_000 });
    // Give the local match loop a tick to set HUD and mount MatchHudOverlay (touch/desktop detection).
    await page.waitForTimeout(500);
    await expect(page.getByTestId('bonkimals-touch-hud')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('bonkimals-virtual-joystick')).toBeVisible();
    await expect(page.getByTestId('bonkimals-desktop-key-hints')).toHaveCount(0);

    const realErrors = trace.errors.filter((e) => !BENIGN_ERROR.test(e));
    expect(trace.pageErrors, 'no uncaught page errors on mobile touch').toEqual([]);
    expect(realErrors, 'no fatal console/WebGL errors on mobile touch').toEqual([]);
  });

  test('falls back cleanly to ObliqueArena25D with warning banner when WebGL is unavailable', async ({ page }, testInfo) => {
    skipOnMobile320(testInfo);
    const trace = trackConsole(page);
    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') {
          return null;
        }
        return origGetContext.apply(this, [type, ...args] as never);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await page.goto('/bonkimals/rooms/BOT-PARTY');
    await expect(page.locator('[data-testid="bonkimals-webgl-fallback-banner"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[data-testid="bonkimals-oblique25d-lobby"]')).toBeVisible({ timeout: 10_000 });

    const realErrors = trace.errors.filter(
      (e) => !BENIGN_ERROR.test(e) && !/THREE\.WebGLRenderer:.*Error creating WebGL context/i.test(e),
    );
    expect(trace.pageErrors).toEqual([]);
    expect(realErrors).toEqual([]);
  });
});
