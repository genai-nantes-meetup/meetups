// parts-03 · acte 3 « L'IA arrive, avec ses déchets »
// - ruee-532 : le terminal se tape tout seul (commande lettre à lettre, résultat d'un coup), en boucle ;
//   à la dernière ligne (« ça tourne »), l'écran de la Vita s'allume ; il se rééteint à chaque tour
// - organises : la capture découpée en lots s'allume (travail en cours, voile blanc), chaque nuit tout s'assemble (image nette)
// En rendu automatique (navigator.webdriver) ou mouvement réduit : état final, sans animation.
const STILL = navigator.webdriver || matchMedia('(prefers-reduced-motion: reduce)').matches;

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ── terminal ──────────────────────────────────────────────────────
function makeTerm(term) {
  const vita = term.closest('deck-feature')?.querySelector('.p03-tvita');
  const lit = (on) => { if (vita) vita.classList.toggle('lit', on); };
  const lines = [...term.querySelectorAll('.p03-ln')];
  const full = lines.map((l) => l.innerHTML);
  const text = lines.map((l) => l.textContent);
  let timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const showAll = () => { lines.forEach((l, i) => { l.innerHTML = full[i]; l.classList.remove('hide'); }); lit(true); };
  const cursor = '<span class="cur"></span>';
  const run = () => {
    clear();
    if (STILL) { showAll(); return; }
    lines.forEach((l) => { l.classList.add('hide'); l.innerHTML = ''; });
    lit(false);
    let t = 400;
    lines.forEach((l, i) => {
      const isCmd = l.classList.contains('cmd');
      if (isCmd) {
        const body = text[i].replace(/^›\s*/, '');
        timers.push(setTimeout(() => { l.classList.remove('hide'); l.innerHTML = '<b>›</b>' + cursor; }, t));
        for (let k = 1; k <= body.length; k++) {
          t += 24;
          timers.push(setTimeout(() => { l.innerHTML = '<b>›</b>' + body.slice(0, k) + cursor; }, t));
        }
        t += 200;
        timers.push(setTimeout(() => { l.innerHTML = full[i]; }, t));
      } else {
        t += 420;
        const last = i === lines.length - 1;
        timers.push(setTimeout(() => { l.classList.remove('hide'); l.innerHTML = full[i]; if (last) lit(true); }, t));
        t += 220;
      }
    });
    t += 4200;
    timers.push(setTimeout(run, t));
  };
  return { run, stop: () => { clear(); showAll(); } };
}

// ── grilles de lots ───────────────────────────────────────────────
function fillGrid(el, n) { el.innerHTML = ''; for (let i = 0; i < n; i++) el.appendChild(document.createElement('i')); return [...el.children]; }

function makeTeam(slide) {
  const team = slide.querySelector('.p03-team');
  const g = slide.querySelector('[data-p03-grid="team"]');
  if (!team || !g) return null;
  const cells = fillGrid(g, 16 * 9);
  const order = cells.map((_, i) => i);
  let timer = null;
  const finalState = () => { cells.forEach((c) => { c.className = 'o'; }); team.classList.add('night'); };
  const run = () => {
    clearInterval(timer);
    if (STILL) { finalState(); return; }
    const r = rnd(7);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    cells.forEach((c) => { c.className = ''; }); team.classList.remove('night');
    let k = 0, tick = 0, night = 0;
    timer = setInterval(() => {
      tick++;
      if (night > 0) {
        night--;
        if (night === 0) team.classList.remove('night');
        return;
      }
      // jour : cinq agents allument chacun une case
      for (let a = 0; a < 5 && k < order.length; a++, k++) cells[order[k]].className = 'w';
      // nuit toutes les 8 ticks : intégration, tout ce qui est blanc passe en ocre
      if (tick % 8 === 0 || k >= order.length) {
        team.classList.add('night');
        cells.forEach((c) => { if (c.className === 'w') c.className = 'o'; });
        night = 6;
        if (k >= order.length) { clearInterval(timer); timer = setTimeout(run, 2600); }
      }
    }, 110);
  };
  return { run, stop: () => { clearInterval(timer); clearTimeout(timer); finalState(); } };
}

function setupSolo(slide) {
  const big = slide.querySelector('[data-p03-grid="solo-big"]');
  const small = slide.querySelector('[data-p03-grid="solo-small"]');
  if (big) { const c = fillGrid(big, 16 * 9); [0, 1, 16, 17, 32, 2].forEach((i) => { c[i].className = 'o'; }); }
  if (small) { fillGrid(small, 12).forEach((c) => { c.className = 'o'; }); }
}

function boot() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  const ctl = [];
  root.querySelectorAll('[data-p03-type]').forEach((t) => ctl.push([t.closest('deck-feature'), makeTerm(t)]));
  const org = root.querySelector('#organises');
  if (org) { setupSolo(org); const t = makeTeam(org); if (t) ctl.push([org, t]); }
  const slides = [...new Set(ctl.map(([s]) => s))];
  slides.forEach((s) => {
    const mine = ctl.filter(([x]) => x === s).map(([, c]) => c);
    let on = false;
    const sync = () => {
      const now = s.hasAttribute('active');
      if (now && !on) mine.forEach((c) => c.run());
      if (!now && on) mine.forEach((c) => c.stop());
      on = now;
    };
    new MutationObserver(sync).observe(s, { attributes: true, attributeFilter: ['active'] });
    sync();
    if (!on) mine.forEach((c) => c.stop());
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
