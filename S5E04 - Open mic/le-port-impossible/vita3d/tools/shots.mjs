// Captures de chaque étape de vita3d/demo.html + mesure des i/s, dans le Chrome installé (H.264).
// Usage (depuis n'importe où) : node vita3d/tools/shots.mjs <url> <dossier> [--headed] [--mid] [--fallback]
// --fallback : photographie le composant seul (titres, vignette, grain et crédit masqués) pour les images de repli
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/Users/louis/Documents/Clever claude/rikiki/package.json');
const { chromium } = require('playwright');
const [url, out = 'shots'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const headed = process.argv.includes('--headed');
const mid = process.argv.includes('--mid');
const fallback = process.argv.includes('--fallback');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: !headed });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', (m) => console.log('[page]', m.type(), m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(url);
await page.waitForFunction(() => {
  const v = document.querySelector('vita-3d');
  return v && (v.hasAttribute('data-live') || v.hasAttribute('data-fallback'));
}, null, { timeout: 20000 });
const info = await page.evaluate(() => {
  const v = document.querySelector('vita-3d'); const gl = v.renderer?.getContext();
  const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
  return { live: v.hasAttribute('data-live'), fallback: v.hasAttribute('data-fallback'),
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null, video: v.$video.readyState, webdriver: navigator.webdriver };
});
console.log(JSON.stringify(info));
const fpsOf = (ms) => page.evaluate((ms) => new Promise((res) => {
  const v = document.querySelector('vita-3d'); const s = []; const t0 = performance.now();
  const it = setInterval(() => { s.push(v._fps); if (performance.now() - t0 > ms) { clearInterval(it);
    res({ min: Math.min(...s), avg: Math.round(s.reduce((a, b) => a + b, 0) / s.length) }); } }, 250);
}), ms);
for (let st = 0; st <= 5; st++) {
  if (st > 0) await page.keyboard.press('ArrowRight');
  if (mid) { await page.waitForTimeout(700); await page.screenshot({ path: `${out}/stage-${st}-mid.png` }); }
  await page.waitForTimeout(st === 0 ? 3000 : 2800);
  const f = await fpsOf(1500);
  if (fallback) {
    await page.addStyleTag({ content: '#vita3d > :not(vita-3d):not(.v3d-halo):not(.ug-dots) { visibility: hidden !important; }' });
    await page.evaluate(() => document.querySelector('vita-3d').setAttribute('no-credit', ''));
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: `${out}/stage-${st}.png` });
  if (fallback) await page.evaluate(() => { document.querySelector('vita-3d').removeAttribute('no-credit'); document.querySelectorAll('style').forEach((s) => { if (s.textContent.includes('visibility: hidden !important')) s.remove(); }); });
  console.log('stage', st, 'fps', JSON.stringify(f));
}
await browser.close();
