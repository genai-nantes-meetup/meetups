// parts-06 · actes 6 et 7
// Compteurs à volets .p06-flip : chaque chiffre est une bande 0-9 (×3) qui roule par crans,
// de data-from (zéros par défaut) à data-to, avec un tour complet de plus, en dépassant d'un cran avant de revenir.
// Le roulement part quand le compteur devient visible : slide active et aucun ancêtre masqué
// par click-stages (style inline opacity: 0). En rendu automatique, il est posé sur sa valeur.
const STILL = navigator.webdriver || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (STILL) document.documentElement.classList.add('p06-still');

function build(el) {
  if (el._built) return; el._built = true;
  const to = el.dataset.to || '0';
  const fromRaw = (el.dataset.from || '').replace(/\D/g, '');
  const digits = [...to].filter((c) => /\d/.test(c)).length;
  const from = fromRaw.padStart(digits, '0');
  el.textContent = '';
  el.setAttribute('role', 'img');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', to);
  let k = 0;
  [...to].forEach((ch) => {
    const cell = document.createElement('i');
    if (!/\d/.test(ch)) { cell.className = 'sep'; cell.textContent = ch === ' ' ? '' : ch; el.appendChild(cell); return; }
    const f = +from[k] || 0, target = 20 + +ch;
    const strip = document.createElement('b');
    strip.style.setProperty('--from', String(f));
    strip.style.setProperty('--to', String(target));
    strip.style.setProperty('--n', String(Math.max(1, target + 1 - f)));
    strip.style.setProperty('--k', String(k));
    k++;
    cell.appendChild(strip);
    el.appendChild(cell);
  });
}

function visible(el, slide) {
  if (!slide.hasAttribute('active')) return false;
  for (let n = el; n && n !== slide; n = n.parentElement) if (n.style && n.style.opacity === '0') return false;
  return true;
}

function boot() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  const flips = [...root.querySelectorAll('.p06-flip')];
  if (!flips.length) return;
  flips.forEach(build);
  const slides = new Set(flips.map((f) => f.closest('deck-root > *')));
  const sync = () => flips.forEach((f) => {
    const on = visible(f, f.closest('deck-root > *'));
    if (on && !f.classList.contains('p06-run')) { void f.offsetWidth; f.classList.add('p06-run'); }
    else if (!on) f.classList.remove('p06-run');
  });
  const mo = new MutationObserver(sync);
  slides.forEach((s) => {
    mo.observe(s, { attributes: true, attributeFilter: ['active'] });
    s.querySelectorAll('[data-click], [data-click-hide]').forEach((n) => mo.observe(n, { attributes: true, attributeFilter: ['style'] }));
  });
  sync();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

// ── fin → demo-finale : un seul plan ──
// Au clic de « fin », la vidéo plein cadre reprend l'instant exact de l'écran de la Vita (le push-in plonge dedans).
// À l'arrivée sur « demo-finale », la même vidéo reprend au même instant, sans boucle ; quand elle finit,
// coupe sèche sur le combo 290k, qui boucle. Retour arrière : tout se réarme.
function bootFin() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  const fin = root.querySelector('#fin'), demo = root.querySelector('#demo-finale');
  if (!fin || !demo) return;
  const scr = fin.querySelector('.p06-scrv'), full = fin.querySelector('.p06-fullv'), go = fin.querySelector('.p06-go');
  const a = demo.querySelector('.p06-demoa'), b = demo.querySelector('.p06-demob');
  if (!scr || !full || !go || !a || !b) return;
  let lastT = null;
  const seek = (v, t) => { try { if (Math.abs(v.currentTime - t) > 0.05) v.currentTime = t; } catch (e) { /* pas encore chargée */ } };
  // l'écran et le plein cadre partent ensemble à l'arrivée sur la slide
  new MutationObserver(() => {
    if (fin.hasAttribute('active')) { if (!go.classList.contains('is-in')) { seek(scr, 0); seek(full, 0); } }
    else lastT = go.classList.contains('is-in') ? full.currentTime : scr.currentTime;
  }).observe(fin, { attributes: true, attributeFilter: ['active'] });
  new MutationObserver(() => { if (go.classList.contains('is-in')) seek(full, scr.currentTime); })
    .observe(go, { attributes: true, attributeFilter: ['class'] });
  // demo-finale : même plan, même instant
  const cut = () => { if (demo.classList.contains('p06-cut')) return; demo.classList.add('p06-cut'); seek(b, 0); b.play().catch(() => {}); };
  a.addEventListener('ended', cut);
  new MutationObserver(() => {
    if (!demo.hasAttribute('active')) return;
    a.loop = false;
    demo.classList.remove('p06-cut');
    seek(a, lastT != null && lastT < a.duration - 0.2 ? lastT : 0);
    seek(b, 0);
  }).observe(demo, { attributes: true, attributeFilter: ['active'] });
  // thug-v3.js pose loop sur toutes les vidéos au démarrage : on le retire après lui
  setTimeout(() => { a.loop = false; }, 0);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootFin); else bootFin();
