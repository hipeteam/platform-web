import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const out = path.resolve('tmp/facing-audit');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(40000);
await page.goto('http://localhost:3000/anima-arena/beasts', { waitUntil: 'domcontentloaded' });
await page.evaluate(() => import('/src/facing-audit.ts?check=4'));
await page.waitForSelector('#facing-audit-ready');
const pages = await page.evaluate(() => window.__facing.pages);
for (let i = 0; i < pages; i += 1) {
  if (i > 0) {
    await page.evaluate((index) => window.__facing.show(index), i);
    await page.waitForFunction((index) => document.getElementById('facing-audit-ready')?.textContent === `ready ${index}`, i);
  }
  const labels = await page.evaluate(() => [...document.querySelectorAll('#facing-audit > div:nth-child(2) > div')].map((node) => node.innerText.split('\n')[0]));
  console.log(i, labels.join(' || '));
  await page.locator('#facing-audit').screenshot({ path: path.join(out, `${String(i).padStart(2, '0')}.png`) });
}
await browser.close();
