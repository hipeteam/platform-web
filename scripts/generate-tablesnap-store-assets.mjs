import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '../public/assets/tablesnap-store');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// TableSnap SVG Icon Source
function getIconSvg(size) {
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${size}" height="${size}" fill="none">
  <defs>
    <linearGradient id="tsBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#042f2e" />
      <stop offset="50%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#022c22" />
    </linearGradient>
    <linearGradient id="tsBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2dd4bf" />
      <stop offset="50%" stop-color="#0d9488" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>
    <linearGradient id="gridGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#14b8a6" />
      <stop offset="100%" stop-color="#0f766e" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#2dd4bf" />
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.6" />
    </filter>
  </defs>

  <!-- Container -->
  <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#tsBg)" stroke="url(#tsBorder)" stroke-width="2.5" />

  <!-- Grid Table Structure -->
  <g filter="url(#shadow)">
    <!-- Table Header Row -->
    <rect x="24" y="26" width="80" height="20" rx="5" fill="url(#gridGrad)" />
    <circle cx="34" cy="36" r="3.5" fill="#ccfbf1" />
    <rect x="44" y="33" width="22" height="6" rx="3" fill="#ccfbf1" opacity="0.9" />
    <rect x="74" y="33" width="22" height="6" rx="3" fill="#ccfbf1" opacity="0.9" />

    <!-- Row 1 -->
    <rect x="24" y="52" width="80" height="18" rx="4" fill="#0f172a" stroke="#1e293b" stroke-width="1.2" />
    <rect x="30" y="58" width="14" height="6" rx="2" fill="#5eead4" />
    <rect x="50" y="58" width="28" height="6" rx="2" fill="#94a3b8" opacity="0.8" />
    <rect x="84" y="58" width="14" height="6" rx="2" fill="#38bdf8" />

    <!-- Row 2 -->
    <rect x="24" y="74" width="80" height="18" rx="4" fill="#0f172a" stroke="#1e293b" stroke-width="1.2" />
    <rect x="30" y="80" width="14" height="6" rx="2" fill="#5eead4" />
    <rect x="50" y="80" width="22" height="6" rx="2" fill="#94a3b8" opacity="0.8" />
    <rect x="78" y="80" width="20" height="6" rx="2" fill="#10b981" />

    <!-- Snap Target Frame Overlay -->
    <path d="M 18 36 L 18 20 L 34 20" stroke="url(#accentGrad)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 110 36 L 110 20 L 94 20" stroke="url(#accentGrad)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 18 92 L 18 108 L 34 108" stroke="url(#accentGrad)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 110 92 L 110 108 L 94 108" stroke="url(#accentGrad)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Fast Lightning / Camera Flash badge -->
    <circle cx="94" cy="94" r="15" fill="#0f766e" stroke="#2dd4bf" stroke-width="2" />
    <path d="M 95 86 L 88 95 L 94 95 L 93 102 L 100 93 L 94 93 Z" fill="#ffffff" />
  </g>
</svg>
`;
}

// Generate HTML wrapper
function createHtml(bodyContent, width, height, bg = '#0B1120') {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: ${bg};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  </style>
</head>
<body>
  ${bodyContent}
</body>
</html>`;
}

async function renderImage(browser, html, outputPath, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.screenshot({ path: outputPath, type: 'png' });
  await page.close();
  console.log(`Generated: ${path.basename(outputPath)} (${width}x${height})`);
}

async function main() {
  const browser = await chromium.launch();

  try {
    // 1. Icons (16, 32, 48, 128)
    for (const size of [16, 32, 48, 128]) {
      const html = createHtml(getIconSvg(size), size, size, 'transparent');
      await renderImage(browser, html, path.join(outDir, `icon${size}.png`), size, size);
    }

    // 2. Small Promo Tile (440 x 280)
    const smallPromoHtml = createHtml(`
      <div style="width: 440px; height: 280px; position: relative; background: radial-gradient(circle at 70% 30%, #0d9488 0%, #042f2e 50%, #030712 100%); display: flex; flex-direction: column; justify-content: space-between; padding: 28px; border: 1px solid rgba(45, 212, 191, 0.3);">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 12px;">
            ${getIconSvg(44)}
            <div>
              <div style="font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">TableSnap</div>
              <div style="font-size: 11px; font-weight: 600; color: #2dd4bf; text-transform: uppercase; letter-spacing: 1px;">Chrome Extension</div>
            </div>
          </div>
          <span style="background: rgba(45, 212, 191, 0.15); border: 1px solid #2dd4bf; color: #5eead4; font-size: 11px; font-weight: 700; padding: 4px 10px; borderRadius: 12px;">Local-First</span>
        </div>

        <div style="background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(45, 212, 191, 0.2); border-radius: 12px; padding: 14px 18px; backdrop-filter: blur(8px);">
          <div style="font-size: 15px; font-weight: 700; color: #f8fafc; margin-bottom: 4px;">Web Table to Clean CSV</div>
          <div style="font-size: 12px; color: #94a3b8; line-height: 1.4;">Pick any table • Validate schema • Export instant reports without data leaks.</div>
        </div>

        <div style="display: flex; gap: 8px;">
          <span style="background: rgba(255, 255, 255, 0.08); color: #e2e8f0; font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px;">✓ Zero Cloud Upload</span>
          <span style="background: rgba(255, 255, 255, 0.08); color: #e2e8f0; font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px;">✓ HTML & ARIA Tables</span>
          <span style="background: rgba(255, 255, 255, 0.08); color: #e2e8f0; font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px;">✓ Formula Safe</span>
        </div>
      </div>
    `, 440, 280);
    await renderImage(browser, smallPromoHtml, path.join(outDir, 'promo-small-440x280.png'), 440, 280);

    // 3. Marquee Promo Tile (1400 x 560)
    const marqueePromoHtml = createHtml(`
      <div style="width: 1400px; height: 560px; position: relative; background: radial-gradient(circle at 80% 30%, #0f766e 0%, #042f2e 40%, #030712 100%); display: flex; align-items: center; justify-content: space-between; padding: 0 90px; border: 1px solid rgba(45, 212, 191, 0.3);">
        <div style="max-width: 650px;">
          <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(45, 212, 191, 0.15); border: 1px solid #2dd4bf; color: #5eead4; font-size: 13px; font-weight: 700; padding: 6px 14px; border-radius: 20px; margin-bottom: 24px;">
            <span>★ OFFICIAL CHROME EXTENSION</span>
            <span style="opacity: 0.5;">|</span>
            <span>100% PRIVATE & LOCAL</span>
          </div>
          <h1 style="font-size: 54px; font-weight: 900; color: #ffffff; line-height: 1.1; margin-bottom: 18px; letter-spacing: -1.5px;">
            Turn any web table into <span style="background: linear-gradient(135deg, #2dd4bf 0%, #38bdf8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">reliable CSV reports</span>.
          </h1>
          <p style="font-size: 20px; color: #cbd5e1; line-height: 1.6; margin-bottom: 32px;">
            Inspect rendered HTML or ARIA tables, enforce schema types, detect column drift, and export clean data in one click.
          </p>
          <div style="display: flex; gap: 16px;">
            <div style="background: #0d9488; color: #ffffff; font-size: 16px; font-weight: 700; padding: 12px 28px; border-radius: 12px; display: inline-flex; align-items: center; gap: 10px;">
              <span>Add to Chrome • Free</span>
            </div>
            <div style="border: 1px solid rgba(255, 255, 255, 0.2); color: #e2e8f0; font-size: 16px; font-weight: 600; padding: 12px 24px; border-radius: 12px;">
              No Account Required
            </div>
          </div>
        </div>

        <div style="position: relative; width: 480px; height: 380px; background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(45, 212, 191, 0.3); border-radius: 24px; padding: 28px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8); backdrop-filter: blur(12px);">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding-bottom: 16px; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; gap: 12px;">
              ${getIconSvg(36)}
              <span style="color: #ffffff; font-weight: 800; font-size: 18px;">TableSnap Studio</span>
            </div>
            <span style="background: #10b981; color: #ffffff; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 8px;">Table Locked (34 rows)</span>
          </div>

          <div style="background: rgba(30, 41, 59, 0.6); border-radius: 12px; padding: 14px; margin-bottom: 14px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; font-weight: 700; color: #94a3b8;">
              <span>Column</span>
              <span>Type</span>
              <span>Status</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #f1f5f9; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.06);">
              <span style="font-weight: 600;">SKU_CODE</span>
              <span style="color: #38bdf8;">String (preserve 0)</span>
              <span style="color: #10b981;">✓ Valid</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #f1f5f9; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.06);">
              <span style="font-weight: 600;">UNIT_PRICE</span>
              <span style="color: #38bdf8;">Number (Float)</span>
              <span style="color: #10b981;">✓ Valid</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; color: #f1f5f9; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.06);">
              <span style="font-weight: 600;">QUANTITY</span>
              <span style="color: #38bdf8;">Integer</span>
              <span style="color: #10b981;">✓ Valid</span>
            </div>
          </div>

          <div style="display: flex; gap: 12px; margin-top: 20px;">
            <div style="flex: 1; background: #0d9488; color: #ffffff; text-align: center; font-size: 13px; font-weight: 700; padding: 10px; border-radius: 8px;">Export Safe CSV</div>
            <div style="flex: 1; background: rgba(255, 255, 255, 0.08); color: #cbd5e1; text-align: center; font-size: 13px; font-weight: 600; padding: 10px; border-radius: 8px;">Save Schema</div>
          </div>
        </div>
      </div>
    `, 1400, 560);
    await renderImage(browser, marqueePromoHtml, path.join(outDir, 'promo-marquee-1400x560.png'), 1400, 560);

    // 4. Screenshots (1280 x 800) - 4 key slides
    // Slide 1: Select Table
    const screen1Html = createHtml(`
      <div style="width: 1280px; height: 800px; background: #090e17; padding: 40px; display: flex; flex-direction: column; justify-content: space-between;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e293b; padding-bottom: 20px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            ${getIconSvg(42)}
            <div>
              <div style="font-size: 22px; font-weight: 800; color: #ffffff;">TableSnap • 1. Pick & Inspect Table</div>
              <div style="font-size: 13px; color: #2dd4bf;">Hover over any rendered HTML or ARIA table and snap it with 1 click</div>
            </div>
          </div>
          <div style="background: rgba(13, 148, 136, 0.2); border: 1px solid #0d9488; color: #5eead4; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700;">Active Tab Inspection</div>
        </div>

        <div style="flex: 1; margin: 30px 0; background: #0f172a; border: 2px dashed #0d9488; border-radius: 16px; padding: 30px; position: relative;">
          <div style="position: absolute; top: -14px; left: 30px; background: #0d9488; color: #ffffff; padding: 3px 12px; border-radius: 6px; font-size: 12px; font-weight: 800;">DETECTED TABLE: 5 COLUMNS • 120 ROWS</div>
          
          <table style="width: 100%; border-collapse: collapse; color: #cbd5e1; font-size: 14px;">
            <thead>
              <tr style="background: #1e293b; color: #ffffff; text-align: left;">
                <th style="padding: 14px; border-radius: 8px 0 0 0;">SKU</th>
                <th style="padding: 14px;">Product Name</th>
                <th style="padding: 14px;">Category</th>
                <th style="padding: 14px;">Stock</th>
                <th style="padding: 14px; border-radius: 0 8px 0 0;">Unit Price</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid #1e293b; background: rgba(13, 148, 136, 0.08);">
                <td style="padding: 14px; font-family: monospace; color: #2dd4bf; font-weight: 700;">000184</td>
                <td style="padding: 14px; font-weight: 600;">Desk Lamp Pro LED</td>
                <td style="padding: 14px;">Lighting</td>
                <td style="padding: 14px;">24</td>
                <td style="padding: 14px;">$49.99</td>
              </tr>
              <tr style="border-bottom: 1px solid #1e293b;">
                <td style="padding: 14px; font-family: monospace; color: #2dd4bf; font-weight: 700;">000219</td>
                <td style="padding: 14px; font-weight: 600;">Hardcover Grid Notebook</td>
                <td style="padding: 14px;">Stationery</td>
                <td style="padding: 14px;">86</td>
                <td style="padding: 14px;">$12.50</td>
              </tr>
              <tr style="border-bottom: 1px solid #1e293b;">
                <td style="padding: 14px; font-family: monospace; color: #2dd4bf; font-weight: 700;">000307</td>
                <td style="padding: 14px; font-weight: 600;">Ergonomic Gel Pen 10-Pack</td>
                <td style="padding: 14px;">Stationery</td>
                <td style="padding: 14px;">12</td>
                <td style="padding: 14px;">$18.00</td>
              </tr>
              <tr>
                <td style="padding: 14px; font-family: monospace; color: #2dd4bf; font-weight: 700;">000412</td>
                <td style="padding: 14px; font-weight: 600;">Adjustable Monitor Arm</td>
                <td style="padding: 14px;">Hardware</td>
                <td style="padding: 14px;">7</td>
                <td style="padding: 14px;">$119.00</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="display: flex; gap: 20px;">
          <div style="flex: 1; background: #131d2e; border: 1px solid #1e293b; border-radius: 12px; padding: 16px;">
            <div style="font-weight: 700; color: #2dd4bf; margin-bottom: 4px;">Smart Header Detection</div>
            <div style="font-size: 13px; color: #94a3b8;">Handles nested rowspan & colspan without duplicate labels.</div>
          </div>
          <div style="flex: 1; background: #131d2e; border: 1px solid #1e293b; border-radius: 12px; padding: 16px;">
            <div style="font-weight: 700; color: #2dd4bf; margin-bottom: 4px;">Preserve Leading Zeros</div>
            <div style="font-size: 13px; color: #94a3b8;">SKU numbers like 000184 stay text, never truncated into 184.</div>
          </div>
          <div style="flex: 1; background: #131d2e; border: 1px solid #1e293b; border-radius: 12px; padding: 16px;">
            <div style="font-weight: 700; color: #2dd4bf; margin-bottom: 4px;">ARIA Grid Compliant</div>
            <div style="font-size: 13px; color: #94a3b8;">Works seamlessly on dynamic SPAs, React data grids & dashboards.</div>
          </div>
        </div>
      </div>
    `, 1280, 800);
    await renderImage(browser, screen1Html, path.join(outDir, 'screenshot-1-select-table.png'), 1280, 800);

    // Slide 2: Schema Validation
    const screen2Html = createHtml(`
      <div style="width: 1280px; height: 800px; background: #090e17; padding: 40px; display: flex; flex-direction: column; justify-content: space-between;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e293b; padding-bottom: 20px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            ${getIconSvg(42)}
            <div>
              <div style="font-size: 22px; font-weight: 800; color: #ffffff;">TableSnap • 2. Validate Against Schema</div>
              <div style="font-size: 13px; color: #2dd4bf;">Detect missing columns, unexpected renames, and enforce data types</div>
            </div>
          </div>
          <div style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700;">Schema Verified (100% Match)</div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 30px 0;">
          <div style="background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 24px;">
            <div style="font-size: 16px; font-weight: 800; color: #ffffff; margin-bottom: 16px;">Expected Schema Rules</div>
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <div style="background: #1e293b; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between;">
                <span style="color: #f1f5f9; font-weight: 600;">SKU</span>
                <span style="color: #38bdf8; font-family: monospace;">Text (Required)</span>
              </div>
              <div style="background: #1e293b; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between;">
                <span style="color: #f1f5f9; font-weight: 600;">Product Name</span>
                <span style="color: #38bdf8; font-family: monospace;">String</span>
              </div>
              <div style="background: #1e293b; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between;">
                <span style="color: #f1f5f9; font-weight: 600;">Stock</span>
                <span style="color: #38bdf8; font-family: monospace;">Integer >= 0</span>
              </div>
              <div style="background: #1e293b; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between;">
                <span style="color: #f1f5f9; font-weight: 600;">Unit Price</span>
                <span style="color: #38bdf8; font-family: monospace;">Currency / Float</span>
              </div>
            </div>
          </div>

          <div style="background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 24px;">
            <div style="font-size: 16px; font-weight: 800; color: #ffffff; margin-bottom: 16px;">Live Quality Check</div>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); padding: 14px; border-radius: 8px;">
                <div style="color: #10b981; font-weight: 700; font-size: 14px;">✓ Column Mapping: 4/4 Matched</div>
                <div style="color: #94a3b8; font-size: 12px; margin-top: 2px;">No missing or dropped columns in current source.</div>
              </div>
              <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); padding: 14px; border-radius: 8px;">
                <div style="color: #10b981; font-weight: 700; font-size: 14px;">✓ Type Coercion: 120/120 Clean Rows</div>
                <div style="color: #94a3b8; font-size: 12px; margin-top: 2px;">All rows validated against data constraints.</div>
              </div>
              <div style="background: rgba(14, 165, 233, 0.1); border: 1px solid rgba(14, 165, 233, 0.3); padding: 14px; border-radius: 8px;">
                <div style="color: #38bdf8; font-weight: 700; font-size: 14px;">ℹ Safe Formula Sanitization Active</div>
                <div style="color: #94a3b8; font-size: 12px; margin-top: 2px;">Cells starting with =, +, -, @ safely prefixed with single quotes.</div>
              </div>
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 16px;">
          <div style="background: rgba(255, 255, 255, 0.08); color: #cbd5e1; padding: 12px 24px; border-radius: 8px; font-weight: 600;">Edit Rules</div>
          <div style="background: #0d9488; color: #ffffff; padding: 12px 28px; border-radius: 8px; font-weight: 700;">Proceed to CSV Export →</div>
        </div>
      </div>
    `, 1280, 800);
    await renderImage(browser, screen2Html, path.join(outDir, 'screenshot-2-validate-schema.png'), 1280, 800);

    // Slide 3: Clean CSV Export
    const screen3Html = createHtml(`
      <div style="width: 1280px; height: 800px; background: #090e17; padding: 40px; display: flex; flex-direction: column; justify-content: space-between;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e293b; padding-bottom: 20px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            ${getIconSvg(42)}
            <div>
              <div style="font-size: 22px; font-weight: 800; color: #ffffff;">TableSnap • 3. Clean CSV Export</div>
              <div style="font-size: 13px; color: #2dd4bf;">One-click download with sanitized headers, UTF-8 encoding, and formula safety</div>
            </div>
          </div>
          <div style="background: #0d9488; color: #ffffff; padding: 8px 18px; border-radius: 8px; font-size: 14px; font-weight: 700;">Export CSV Ready</div>
        </div>

        <div style="flex: 1; margin: 30px 0; background: #030712; border: 1px solid #1e293b; border-radius: 16px; padding: 24px; font-family: 'Consolas', 'Courier New', monospace; font-size: 14px; color: #a5f3fc; line-height: 1.8; overflow: hidden;">
          <div style="color: #64748b; margin-bottom: 8px;"># table_export_20261031_clean.csv (UTF-8, RFC 4180 Compliant)</div>
          <div style="color: #38bdf8; font-weight: 700;">"SKU","Product Name","Category","Stock","Unit Price"</div>
          <div>"000184","Desk Lamp Pro LED","Lighting",24,49.99</div>
          <div>"000219","Hardcover Grid Notebook","Stationery",86,12.50</div>
          <div>"000307","Ergonomic Gel Pen 10-Pack","Stationery",12,18.00</div>
          <div>"000412","Adjustable Monitor Arm","Hardware",7,119.00</div>
          <div>"000551","USB-C Multiport Hub 7-in-1","Electronics",43,35.50</div>
          <div style="color: #94a3b8;">... 115 more rows formatted and ready for Excel, Google Sheets, or Pandas ...</div>
        </div>

        <div style="display: flex; gap: 20px;">
          <div style="flex: 1; background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 18px;">
            <div style="color: #2dd4bf; font-weight: 700; margin-bottom: 4px;">CSV Injection Guard</div>
            <div style="font-size: 13px; color: #94a3b8;">Prevents malicious Excel macro triggers (=CMD|...) from executing.</div>
          </div>
          <div style="flex: 1; background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 18px;">
            <div style="color: #2dd4bf; font-weight: 700; margin-bottom: 4px;">Universal Compatibility</div>
            <div style="font-size: 13px; color: #94a3b8;">Opens cleanly without encoding artifacts in Microsoft Excel and Numbers.</div>
          </div>
          <div style="flex: 1; background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 18px;">
            <div style="color: #2dd4bf; font-weight: 700; margin-bottom: 4px;">Instant Download API</div>
            <div style="font-size: 13px; color: #94a3b8;">Direct file delivery to browser downloads directory without cloud roundtrip.</div>
          </div>
        </div>
      </div>
    `, 1280, 800);
    await renderImage(browser, screen3Html, path.join(outDir, 'screenshot-3-clean-csv-export.png'), 1280, 800);

    // Slide 4: 100% Local Privacy
    const screen4Html = createHtml(`
      <div style="width: 1280px; height: 800px; background: #090e17; padding: 40px; display: flex; flex-direction: column; justify-content: space-between;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e293b; padding-bottom: 20px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            ${getIconSvg(42)}
            <div>
              <div style="font-size: 22px; font-weight: 800; color: #ffffff;">TableSnap • 4. 100% Local-First Privacy</div>
              <div style="font-size: 13px; color: #2dd4bf;">Zero network uploads, zero telemetry, full enterprise compliance</div>
            </div>
          </div>
          <div style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700;">No External Connections</div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin: 40px 0;">
          <div style="background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 28px; text-align: center;">
            <div style="font-size: 42px; margin-bottom: 12px;">🔒</div>
            <div style="font-size: 18px; font-weight: 800; color: #ffffff; margin-bottom: 8px;">Zero Cloud Uploads</div>
            <div style="font-size: 14px; color: #94a3b8; line-height: 1.6;">Table content is processed entirely inside browser memory and saved directly to your local disk.</div>
          </div>

          <div style="background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 28px; text-align: center;">
            <div style="font-size: 42px; margin-bottom: 12px;">🛡️</div>
            <div style="font-size: 18px; font-weight: 800; color: #ffffff; margin-bottom: 8px;">No Cookies or Headers</div>
            <div style="font-size: 14px; color: #94a3b8; line-height: 1.6;">Extension never reads authentication tokens, session cookies, or authorization headers.</div>
          </div>

          <div style="background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 28px; text-align: center;">
            <div style="font-size: 42px; margin-bottom: 12px;">⚡</div>
            <div style="font-size: 18px; font-weight: 800; color: #ffffff; margin-bottom: 8px;">ActiveTab On-Demand</div>
            <div style="font-size: 14px; color: #94a3b8; line-height: 1.6;">Permissions only trigger when you click the extension. No background scraping or tracking.</div>
          </div>
        </div>

        <div style="background: rgba(13, 148, 136, 0.15); border: 1px solid #0d9488; border-radius: 16px; padding: 24px; display: flex; align-items: center; justify-content: space-between;">
          <div>
            <div style="color: #ffffff; font-weight: 800; font-size: 18px;">Ready for Internal Financial & Patient Data</div>
            <div style="color: #94a3b8; font-size: 13px; margin-top: 4px;">Compliant with SOC2, GDPR, and internal enterprise data sovereignty rules.</div>
          </div>
          <div style="background: #0d9488; color: #ffffff; font-weight: 700; padding: 10px 22px; border-radius: 8px; font-size: 14px;">Verified Clean</div>
        </div>
      </div>
    `, 1280, 800);
    await renderImage(browser, screen4Html, path.join(outDir, 'screenshot-4-local-first-privacy.png'), 1280, 800);

    console.log('All Chrome Web Store assets generated successfully in:', outDir);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
