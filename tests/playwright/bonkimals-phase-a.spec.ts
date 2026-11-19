import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';
import zlib from 'node:zlib';

const BENIGN_ERROR =
  /net::ERR_(ABORTED|CONNECTION_REFUSED|CONNECTION_CLOSED)|WebSocket (connection|is closed|to .* closed)|Failed to load resource/i;

function trackConsole(page: Page) {
  const errors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  return { errors, pageErrors };
}

/** Decode a PNG buffer (8-bit RGB/RGBA) into sampled unique hex colors and average luminance. */
function analyzePngPixels(pngBuffer: Buffer): { uniqueColors: number; avgLuma: number; topColors: string[] } {
  // Parse IHDR and IDAT chunks
  let offset = 8; // skip PNG signature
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
  const stepY = Math.max(1, Math.floor(height / 40));
  const stepX = Math.max(1, Math.floor(width / 64));
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * bpp;
      const r = recon[idx];
      const g = recon[idx + 1];
      const b = recon[idx + 2];
      // Quantize slightly to count distinct hues/shades meaningfully
      const qr = r >> 2;
      const qg = g >> 2;
      const qb = b >> 2;
      colors.add(`${qr},${qg},${qb}`);
      totalLuma += 0.299 * r + 0.587 * g + 0.114 * b;
      count += 1;
    }
  }

  return {
    uniqueColors: colors.size,
    avgLuma: count > 0 ? totalLuma / count : 0,
    topColors: Array.from(colors).slice(0, 8),
  };
}

test.describe.configure({ mode: 'serial', timeout: 60_000 });

test.describe('Bonkimals Phase A: 3D stage visibility on /bonkimals/rooms/BOT-PARTY', () => {
  test('renders bright 3D lobby & BOT-PARTY plushie_knockout match with >= 2 actors and zero fatal errors', async ({ page }) => {
    const trace = trackConsole(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/bonkimals/rooms/BOT-PARTY');

    const canvas = page.locator('[data-testid="bonkimals-diorama-lobby"] canvas');
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    // Loading overlay clears once assets/first frame settle
    await expect(page.locator('[data-testid="bonkimals-stage-loading"]')).toBeHidden({ timeout: 10_000 });

    const lobbyBox = await canvas.boundingBox();
    expect(lobbyBox?.width ?? 0).toBeGreaterThan(200);
    expect(lobbyBox?.height ?? 0).toBeGreaterThan(200);

    // Allow a couple animation frames for GLB/3D render
    await page.waitForTimeout(400);
    const lobbyStats = analyzePngPixels(await canvas.screenshot());
    expect(lobbyStats.uniqueColors, `lobby canvas must not be solid color (${lobbyStats.topColors.join(';')})`).toBeGreaterThan(15);
    expect(lobbyStats.avgLuma, 'lobby canvas must be brightly lit even in dark mode').toBeGreaterThan(90);

    // Switch to Match tab on narrow viewport if needed, then start BOT-PARTY match
    const matchTab = page.getByRole('tab', { name: /trận đấu|match/i });
    if (await matchTab.isVisible().catch(() => false)) {
      await matchTab.click();
    }
    await page.getByRole('button', { name: /bắt đầu trận|start match/i }).first().click();

    const matchStage = page.locator('[data-testid="bonkimals-diorama-match"]');
    await expect(matchStage).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Hiệp 1\/(3|5|6)|R1\/(3|5|6)/).first()).toBeVisible({ timeout: 10_000 });

    // Wait for intro camera sweep + multiple rendered frames
    await page.waitForTimeout(900);

    // Verify >= 2 actor floating name labels are projected on-screen inside the viewport
    const labelCount = await matchStage.locator('div > div').evaluateAll((els) => {
      return els.filter((el) => {
        const text = (el.textContent ?? '').trim();
        const rect = el.getBoundingClientRect();
        return text.length > 0 && rect.left >= 0 && rect.top >= 0 && rect.right <= window.innerWidth && rect.bottom <= window.innerHeight;
      }).length;
    });
    expect(labelCount, 'at least 2 plushie actors should project inside the camera frustum').toBeGreaterThanOrEqual(2);

    const matchCanvas = matchStage.locator('canvas');
    const matchStats = analyzePngPixels(await matchCanvas.screenshot());
    expect(matchStats.uniqueColors, `match canvas must render arena + plushies (${matchStats.topColors.join(';')})`).toBeGreaterThan(20);
    expect(matchStats.avgLuma, 'match canvas must have bright arena/sky colors, not dark navy #231942').toBeGreaterThan(90);

    const realErrors = trace.errors.filter((e) => !BENIGN_ERROR.test(e));
    expect(trace.pageErrors, 'no uncaught page errors').toEqual([]);
    expect(realErrors, 'no fatal console/WebGL errors').toEqual([]);
  });

  test('falls back cleanly to ObliqueArena25D with warning banner when WebGL is unavailable', async ({ page }) => {
    const trace = trackConsole(page);
    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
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
