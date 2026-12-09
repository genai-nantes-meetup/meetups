// thug2-acte · complément de thug-v3.js pour l'acte THUG2 (v2, 03.12)
// - compteurs à volets .t2-flip : chaque chiffre est une bande 0-9 (×3) qui roule par crans
//   du chiffre de départ (data-from) au chiffre d'arrivée (data-to), un tour complet en plus ;
//   le roulement lui-même est en CSS (thug2-acte.css), déclenché par la slide active ou par .is-in
// - rature au feutre .t2-strike : un trait légèrement ondulé, tracé en CSS (pathLength = 1)
// - grille .t2-grid[data-n] : une case par fonction manquante, remplie l'une après l'autre
// - [data-t2-seq] : numéro d'ordre --k pour les coches, les lettres et les cases
function buildFlip(el) {
  if (el._built) return; el._built = true;
  const to = el.dataset.to || '0';
  const from = (el.dataset.from || '').padStart(to.length, '0');
  let k = 0;
  const tail = el.querySelector(':scope > em'); // étiquette (FPS) gardée au bout de la caisse
  el.textContent = '';
  el.setAttribute('role', 'img');
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', to);
  [...to].forEach((ch, i) => {
    const cell = document.createElement('i');
    if (!/\d/.test(ch)) { cell.className = 'sep'; cell.textContent = ch; el.appendChild(cell); return; }
    const d = +ch; const f = /\d/.test(from[i]) ? +from[i] : 0;
    const target = 20 + d;
    const strip = document.createElement('b');
    for (const [n, v] of [['--from', f], ['--to', target], ['--n', Math.max(1, target - f)], ['--k', k]]) strip.style.setProperty(n, String(v));
    k++;
    cell.appendChild(strip);
    el.appendChild(cell);
  });
  if (tail) el.appendChild(tail);
}

const SVGNS = 'http://www.w3.org/2000/svg';
function buildStrike(el) {
  if (el.querySelector(':scope > svg')) return;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', 'M8 58 C 140 44, 260 66, 400 52 S 640 40, 780 54 S 930 50, 992 46');
  p.setAttribute('pathLength', '1');
  svg.appendChild(p);
  el.appendChild(svg);
}

function buildGrid(el) {
  if (el.children.length) return;
  const n = +(el.dataset.n || 405);
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'f';
    // remplissage en rafale, dans le désordre (graine fixe : le même désordre à chaque passage)
    const r = ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1;
    c.style.setProperty('--r', r.toFixed(3));
    c.style.setProperty('--k', String(i)); // grille v2 (t2o-) : remplissage dans l'ordre
    frag.appendChild(c);
  }
  el.appendChild(frag);
}

// ── vidéo jouée une fois à l'arrivée (.t2-once) : l'animation de boot du moteur, en plein cadre ──
// thug-v3.js force loop sur toutes les vidéos et relance celles en pause : ici, une seule lecture,
// puis on reste sur la dernière image et la slide passe en .t2-done (le logo recule, les trois jeux entrent).
// Hors de la slide, retour au début. En rendu automatique : l'état final directement.
function setupOnce(root) {
  const still = navigator.webdriver;
  root.querySelectorAll('video.t2-once').forEach((v) => {
    const slide = v.closest('deck-feature');
    const toEnd = () => { if (v.duration) v.currentTime = Math.max(0, v.duration - 0.04); };
    const done = () => { v._done = true; if (slide) slide.classList.add('t2-done'); };
    setTimeout(() => { v.loop = false; }, 0);
    if (still) {
      // rendu automatique : l'affiche (la dernière image de l'animation) tient lieu de vidéo
      const fig = v.parentElement;
      fig.style.background = `url("${v.getAttribute('poster')}") center / 100% 100% no-repeat`;
      fig.style.mixBlendMode = 'multiply';
      v.style.visibility = 'hidden';
      if (slide) slide.classList.add('t2-done');
      return;
    }
    v.removeAttribute('poster');
    v.addEventListener('ended', done);
    v.addEventListener('play', () => { if (v._done) { v.pause(); toEnd(); } });
    if (slide) new MutationObserver(() => {
      clearTimeout(v._t);
      if (!slide.hasAttribute('active')) { v._done = false; slide.classList.remove('t2-done'); v.pause(); v.currentTime = 0; }
      // filet : si la vidéo ne joue pas (lecture refusée), l'état final arrive quand même
      else v._t = setTimeout(() => { if (!v._done) { done(); toEnd(); } }, ((v.duration || 4.4) + 2.5) * 1000);
    }).observe(slide, { attributes: true, attributeFilter: ['active'] });
  });
}

function boot() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  root.querySelectorAll('.t2-flip, .t2o-flip').forEach(buildFlip);
  setupOnce(root);
  root.querySelectorAll('.t2-strike, .t2o-strike').forEach(buildStrike);
  root.querySelectorAll('.t2-grid[data-n], .t2o-grid[data-n]').forEach(buildGrid);
  root.querySelectorAll('[data-t2-seq]').forEach((box) => {
    [...box.querySelectorAll(box.dataset.t2Seq)].forEach((el, i) => el.style.setProperty('--k', String(i)));
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
