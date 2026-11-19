import { expect, test, type ConsoleMessage, type Page } from '@playwright/test';
import zlib from 'node:zlib';

const BENIGN_ERROR =
  /net::ERR_(ABORTED|CONNECTION_REFUSED|CONNECTION_CLOSED)|WebSocket (connection|is closed|to .* closed)|Failed to load resource/i;

const SPECIES_LABELS = [
  { id: 'bo', pattern: /Bơ/i },
  { id: 'miu', pattern: /Miu/i },
  { id: 'mochi', pattern: /Mochi/i },
  { id: 'bep', pattern: /Bếp/i },
  { id: 'com', pattern: /Cốm/i },
  { id: 'bong', pattern: /Xù|Bông/i },
  { id: 'hatde', pattern: /Hạt Dẻ/i },
  { id: 'bu', pattern: /Bự/i },
];

function trackConsole(page: Page) {
  const errors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  return { errors, pageErrors };
}

function analyzePngMetrics(pngBuffer: Buffer): { uniqueColors: number; avgLuma: number; clippedWhiteRatio: number } {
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
  let clippedWhite = 0;
  let count = 0;
  const stepY = Math.max(1, Math.floor(height / 36));
  const stepX = Math.max(1, Math.floor(width / 36));
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * bpp;
      const r = recon[idx];
      const g = recon[idx + 1];
      const b = recon[idx + 2];
      colors.add(`${r >> 2},${g >> 2},${b >> 2}`);
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      totalLuma += luma;
      if (r >= 250 && g >= 250 && b >= 250) clippedWhite += 1;
      count += 1;
    }
  }

  return {
    uniqueColors: colors.size,
    avgLuma: count > 0 ? totalLuma / count : 0,
    clippedWhiteRatio: count > 0 ? clippedWhite / count : 0,
  };
}

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test.describe('Bonkimals Phase D: 9189916 matte plushies & zero glare lighting', () => {
  test('all 8 species load cleanly in 360 preview & BOT-PARTY match with matte non-glare luminance and 0 errors', async ({ page }) => {
    const trace = trackConsole(page);
    await page.goto('/bonkimals/rooms/BOT-PARTY');

    await expect(page.locator('[data-testid="bonkimals-diorama-lobby"] canvas')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-testid="bonkimals-stage-loading"]')).toBeHidden({ timeout: 10_000 });

    const previewCanvas = page.locator('canvas[aria-label*="3D"]').first();
    await expect(previewCanvas).toBeVisible({ timeout: 10_000 });
    const previewBox = await previewCanvas.boundingBox();
    expect(previewBox).toBeTruthy();

    // Select each of the 8 species and verify the 360 preview renders non-uniform matte pixels without clipped white glare
    for (const sp of SPECIES_LABELS) {
      await page.getByRole('button', { name: sp.pattern }).first().click();
      await page.waitForTimeout(220);
      const png = await page.screenshot({ clip: previewBox! });
      const stats = analyzePngMetrics(png);
      expect(stats.uniqueColors, `${sp.id} preview should render distinct 3D colors`).toBeGreaterThan(12);
      expect(stats.clippedWhiteRatio, `${sp.id} preview should not have blown-out white glare`).toBeLessThan(0.25);
    }

    // Start BOT-PARTY match and verify matte arena + plushies render cleanly
    const matchTab = page.getByRole('tab', { name: /trận đấu|match/i });
    if (await matchTab.isVisible().catch(() => false)) {
      await matchTab.click();
    }
    await page.getByRole('button', { name: /bắt đầu trận|start match/i }).first().click();

    const matchCanvas = page.locator('[data-testid="bonkimals-diorama-match"] canvas');
    await expect(matchCanvas).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(700);
    const matchBox = await matchCanvas.boundingBox();
    expect(matchBox).toBeTruthy();

    const matchStats = analyzePngMetrics(await page.screenshot({ clip: matchBox! }));
    expect(matchStats.uniqueColors).toBeGreaterThan(20);
    expect(matchStats.avgLuma).toBeGreaterThan(90);
    expect(matchStats.clippedWhiteRatio, 'match canvas should not have blown-out glare').toBeLessThan(0.20);

    const realErrors = trace.errors.filter((e) => !BENIGN_ERROR.test(e));
    expect(trace.pageErrors, 'no uncaught page errors').toEqual([]);
    expect(realErrors, 'no fatal console/WebGL errors').toEqual([]);
  });
});
