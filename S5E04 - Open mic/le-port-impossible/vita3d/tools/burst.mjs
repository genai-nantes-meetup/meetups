// Planche d'images pendant chaque transition (entrée, puis chaque clic), pour juger le mouvement.
// node vita3d/tools/burst.mjs <url> <dossier> [n=10] [pas_ms=200]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/Users/louis/Documents/Clever claude/rikiki/package.json');
const { chromium } = require('playwright');
const [url, out = 'burst', n = '10', step = '200'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(url);
for (let st = 0; st <= 5; st++) {
  if (st > 0) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < +n; i++) {
    await page.screenshot({ path: `${out}/t${st}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70 });
    await page.waitForTimeout(+step);
  }
  await page.waitForTimeout(1500);
}
await browser.close();
