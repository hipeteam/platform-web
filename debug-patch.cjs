const fs = require('fs');
let code = fs.readFileSync('tests/playwright/table-schema.spec.ts', 'utf8');
code = code.replace("await page.goto('/');", "await page.goto('/hub');");
code = code.replace(
  "const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));",
  `const dimensions = await page.evaluate(() => {
    const overflowing = [];
    const all = document.querySelectorAll('*');
    for (const el of all) {
      const rect = el.getBoundingClientRect();
      if (rect.right > document.documentElement.clientWidth + 1 || el.scrollWidth > document.documentElement.clientWidth + 1) {
        overflowing.push({
          tag: el.tagName,
          id: el.id,
          cls: el.className ? String(el.className).slice(0, 50) : '',
          rectRight: Math.round(rect.right),
          scrollWidth: el.scrollWidth,
          text: el.textContent ? el.textContent.trim().slice(0, 40) : ''
        });
      }
    }
    return { width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, overflowing };
  });
  console.log('OVERFLOW:', JSON.stringify(dimensions.overflowing, null, 2));`
);
fs.writeFileSync('tests/playwright/table-schema.spec.ts', code, 'utf8');
