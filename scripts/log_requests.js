let playwright;
try {
  playwright = require('playwright');
} catch {
  try {
    playwright = require('../node_modules/playwright');
  } catch {
    playwright = require('./platform-web/node_modules/playwright');
  }
}
const { chromium } = playwright;
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  const requests = [];

  page.on('request', req => {
    requests.push({ url: req.url(), method: req.method() });
  });

  try {
    await page.goto('https://www.meshy.ai/vi/posts/019e0f0e-6c6f-7127-be27-9aa0431f8b5b', {
      waitUntil: 'domcontentloaded',
      timeout: 20000
    });
  } catch (e) {}

  await page.waitForTimeout(5000);

  fs.writeFileSync('all_requests.json', JSON.stringify(requests, null, 2));
  console.log('Saved', requests.length, 'requests.');

  await browser.close();
})();
