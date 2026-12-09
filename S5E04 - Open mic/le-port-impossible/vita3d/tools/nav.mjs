// Banc de navigation : avant → Vita (entrée + 5 clics) → après → retour arrière.
// Vérifie que le rendu s'arrête hors de la slide et que l'étape suit la navigation.
// node vita3d/tools/nav.mjs <url de tools/test-nav.html> <dossier>
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/Users/louis/Documents/Clever claude/rikiki/package.json');
const { chromium } = require('playwright');
const [url, out = 'nav'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(url);
await page.waitForTimeout(1500);
const state = (label) => page.evaluate((label) => {
  const v = document.querySelector('vita-3d'); const d = document.querySelector('deck-root');
  return `${label.padEnd(22)} slide=${d.current} step=${d.step} vstage=${v.stage} active=${v._active} raf=${!!v._raf} fps=${v._fps} live=${v.hasAttribute('data-live')} video=${v.$video.paused ? 'pause' : 'lecture'}`;
}, label);
const press = async (k, wait, label, shot) => { await page.keyboard.press(k); await page.waitForTimeout(wait); console.log(await state(label)); if (shot) await page.screenshot({ path: `${out}/${shot}.jpg`, type: 'jpeg', quality: 70 }); };
console.log(await state('avant'));
await press('ArrowRight', 400, 'entrée (0,4 s)', 'a-entree');
await page.waitForTimeout(2600); console.log(await state('entrée finie'));
for (let i = 1; i <= 5; i++) await press('ArrowRight', 2600, `clic ${i}`);
await press('ArrowRight', 1200, 'slide après', 'b-apres');
await page.waitForTimeout(1200); console.log(await state('après (2,4 s)'));
await press('ArrowLeft', 600, 'retour sur la Vita', 'c-retour');
await press('ArrowLeft', 1800, 'retour clic 4', 'd-retour4');
await press('ArrowLeft', 1800, 'retour clic 3');
await browser.close();
