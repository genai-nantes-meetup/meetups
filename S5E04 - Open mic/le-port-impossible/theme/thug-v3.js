// thug-v3 · complément de thug-kit.js et thug-v2.js pour le deck test v3
// - vidéos : ne jouent que sur la slide active, et seulement si leur élément est révélé ; au plus 2 à la fois
// - terminal : les lignes du vrai journal tombent au rythme de leurs horodatages
// - compteurs qui défilent (data-count)
// - écran de la Vita (rendu PNG) : la vidéo est posée sur la vitre par homographie (matrix3d)
// En rendu automatique (navigator.webdriver), tout se pose dans son état final : rikiki render voit l'état réel du clic.
const STILL = navigator.webdriver || matchMedia('(prefers-reduced-motion: reduce)').matches;
if (navigator.webdriver) document.documentElement.classList.add('v3-still');

// ── homographie : rectangle w×h → quadrilatère (TL, TR, BR, BL) ──
function adj(m) { return [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]]; }
function mmm(a, b) { const c = Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) c[3*i+j] += a[3*i+k]*b[3*k+j]; return c; }
function mmv(m, v) { return [m[0]*v[0]+m[1]*v[1]+m[2]*v[2], m[3]*v[0]+m[4]*v[1]+m[5]*v[2], m[6]*v[0]+m[7]*v[1]+m[8]*v[2]]; }
function basis(p) { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1]; const v = mmv(adj(m), [p[6], p[7], 1]); return mmm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); }
function homography(w, h, q) {
  const s = basis([0, 0, w, 0, w, h, 0, h]); const d = basis(q); const t = mmm(d, adj(s));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}
function setupScreens(root) {
  root.querySelectorAll('.vita-png[data-quad]').forEach((fig) => {
    const img = fig.querySelector('img'); const scr = fig.querySelector('.vscreen'); if (!img || !scr) return;
    const q = fig.dataset.quad.trim().split(/[\s,]+/).map(Number);
    const tf = homography(960, 544, q);
    scr.querySelectorAll(':scope > *').forEach((el) => { el.style.transform = tf; });
    const fit = () => { const nw = img.naturalWidth || +fig.dataset.w; if (!nw) return; scr.style.scale = String(img.clientWidth / nw); };
    if (img.complete) fit(); else img.addEventListener('load', fit);
    new ResizeObserver(fit).observe(img);
  });
}

// ── visibilité d'un élément dans sa slide (révélé par click-stages ou pas soumis aux clics) ──
function revealed(el, slide) {
  for (let n = el; n && n !== slide; n = n.parentElement) {
    if (n.matches('[data-click], [data-click-children] > *, [data-click-auto]') && !n.classList.contains('is-in')) return false;
    if (n.matches('[data-click-hide]') && n.style.opacity === '0') return false;
  }
  return true;
}

function fmt(v, dec, sep) {
  const s = v.toFixed(dec); const [i, f] = s.split('.');
  const ii = sep ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : i;
  return f ? ii + ',' + f : ii;
}
function runCount(el) {
  if (el._ran) return; el._ran = true;
  const from = +(el.dataset.from || 0), to = +el.dataset.count, dec = +(el.dataset.dec || 0), dur = +(el.dataset.dur || 900);
  const sep = el.dataset.sep !== 'no', suf = el.dataset.suffix || '';
  if (STILL) { el.textContent = fmt(to, dec, sep) + suf; return; }
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    // pas de lissage élastique : progression par crans, comme un compteur mécanique
    const v = from + (to - from) * (Math.floor(k * 24) / 24);
    el.textContent = fmt(k >= 1 ? to : v, dec, sep) + suf;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function runTerm(term) {
  const lines = [...term.querySelectorAll('.ln')];
  clearTimeout(term._t); (term._timers || []).forEach(clearTimeout); term._timers = [];
  term.classList.remove('done');
  if (STILL) { lines.forEach((l) => l.classList.add('on')); term.classList.add('done'); return; }
  lines.forEach((l) => l.classList.remove('on'));
  const speed = +(term.dataset.speed || 1), lead = +(term.dataset.lead || 600);
  lines.forEach((l, i) => {
    const at = lead + (+l.dataset.t || i * 0.3) * 1000 * speed;
    term._timers.push(setTimeout(() => { l.classList.add('on'); if (i === lines.length - 1) term.classList.add('done'); }, at));
  });
}
function stopTerm(term) { (term._timers || []).forEach(clearTimeout); term._timers = []; }

function boot() {
  const root = [...document.querySelectorAll('deck-root')].pop();
  if (!root) return;
  const slides = [...root.children].filter((s) => s.tagName !== 'DECK-NOTES');
  setupScreens(root);
  root.querySelectorAll('video').forEach((v) => { v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('preload', 'auto'); });

  const update = () => {
    const active = slides.find((s) => s.hasAttribute('active'));
    let playing = 0;
    root.querySelectorAll('video').forEach((v) => {
      const s = slides.find((x) => x.contains(v));
      const want = s === active && revealed(v, s) && playing < 2;
      if (want) { playing++; if (v.paused) v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    });
    if (!active) return;
    active.querySelectorAll('[data-count]').forEach((el) => { if (revealed(el, active)) runCount(el); });
  };

  slides.forEach((s) => {
    new MutationObserver(() => {
      const on = s.hasAttribute('active');
      if (on && !s._on) {
        s.querySelectorAll('[data-count]').forEach((el) => { el._ran = false; if (el.dataset.count) el.textContent = fmt(+(el.dataset.from || 0), +(el.dataset.dec || 0), el.dataset.sep !== 'no') + (el.dataset.suffix || ''); });
        s.querySelectorAll('.term[data-type]').forEach(runTerm);
      }
      if (!on && s._on) s.querySelectorAll('.term[data-type]').forEach(stopTerm);
      s._on = on;
      update();
    }).observe(s, { attributes: true, attributeFilter: ['active'] });
  });
  // thug-v2.js pose .is-in sur [data-click] ; on fait pareil pour les révélations automatiques
  const autoSync = (el) => el.classList.toggle('is-in', el.style.opacity === '1');
  const moAuto = new MutationObserver((recs) => recs.forEach((r) => autoSync(r.target)));
  root.querySelectorAll('[data-click-auto]').forEach((el) => { moAuto.observe(el, { attributes: true, attributeFilter: ['style'] }); });
  // les révélations au clic posent .is-in : on réévalue vidéos et compteurs
  const mo = new MutationObserver(() => update());
  root.querySelectorAll('[data-click], [data-click-children] > *, [data-click-auto], [data-click-hide]').forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] }));
  const first = slides.find((s) => s.hasAttribute('active'));
  if (first) { first._on = true; first.querySelectorAll('.term[data-type]').forEach(runTerm); }
  update();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
