// <vita-3d> · une PS Vita en 3D pour le deck « Le port impossible » (rikiki 0.7.x)
//
// Modèle : « PS Vita Slim Model PCH-2000 » par MadeByYeshe (Sketchfab), CC BY 4.0,
// modifié (logos et écran retirés). Le crédit est affiché par le composant lui-même.
// three.js r180 copié en local (vendor/three-vita.min.js) : aucun accès réseau.
//
// Étapes (pilotées par rikiki : deck-root appelle applyStep(step) sur chaque élément de la slide active)
//   0  entrée : la Vita arrive de profil, pivote de face, l'écran s'allume sur le gameplay
//   1  étiquettes de face : CPU, GPU, mémoire, écran, sticks
//   2  la Vita se retourne : pavé tactile arrière
//   3  rayons X : la coque devient transparente, la puce apparaît, 4 cœurs s'allument un par un
//   4  la chute : un seul cœur reste allumé, en rouge
//   5  sortie : retour de face, plein écran sur le gameplay
//
// Repli : image fixe pré-rendue (fallback/vita-stage-N.webp) si WebGL manque, à l'impression,
// dans les vignettes du mode présentateur, avec l'attribut static ou ?vita3d=static.
import * as THREE from './vendor/three-vita.min.js';
import { GLTFLoader, RoomEnvironment } from './vendor/three-vita.min.js';

const HERE = (p) => new URL(p, import.meta.url).href;
const STAGES = 6;
// navigateur piloté (rikiki render, Playwright) : étapes posées sans animation, balancement figé
const CAPTURE = navigator.webdriver && !/[?&]anim/.test(location.search);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const ramp = (t, a, d) => clamp01((t - a) / d);
// addition de lumière qui ne touche pas à l'alpha du canevas : la lueur s'ajoute au fond HTML
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

// ── Géométrie (mm, repère du composant : x à droite, y en haut, z vers le spectateur) ─────────
// Le .glb est en mètres, face avant vers +X : on le tourne de -90° autour de Y, on le passe en mm
// et on recentre l'épaisseur (corps entre X = -14,8 et -5,8 mm → z = -4,5 … +4,4).
const DEPTH_SHIFT = 10.3;
const GLASS_Z = 4.42;
// zone active de l'écran mesurée sur les UV de la dalle (trailer grunge-02) : 960×544
const SCREEN = { x0: -54.6, x1: 54.6, y0: -29.0, y1: 33.0 };
const SCREEN_W = SCREEN.x1 - SCREEN.x0, SCREEN_H = SCREEN.y1 - SCREEN.y0;
const SCREEN_CY = (SCREEN.y0 + SCREEN.y1) / 2;
const BODY_W = 182.4, BODY_H = 83.5;
const CHIP = { x: 0, y: 5, z: -0.6 };
const CORE_POS = [[-4.6, 4.6], [4.6, 4.6], [-4.6, -4.6], [4.6, -4.6]];
const TOUCH_PTS = [[-22, 8], [26, -10]];

// ── Étiquettes (chiffres : recherche-scene.md ; PCH-2000 = LCD, l'OLED c'était la PCH-1000) ──
const LABELS = [
  // CPU, GPU et mémoire : les traits convergent vers l'emplacement de la puce, derrière l'écran
  { id: 'cpu', stage: 1, side: 'left', at: [0.205, 0.37], anchors: [[CHIP.x - 15, CHIP.y + 10, GLASS_Z + 0.2]],
    k: 'CPU', v: 'ARM Cortex-A9', s: '4 cœurs · jusqu’à 444 MHz' },
  { id: 'gpu', stage: 1, side: 'left', at: [0.205, 0.545], anchors: [[CHIP.x - 15, CHIP.y, GLASS_Z + 0.2]],
    k: 'GPU', v: 'SGX543MP4+', s: 'PowerVR · rendu par tuiles' },
  { id: 'ram', stage: 1, side: 'left', at: [0.205, 0.72], anchors: [[CHIP.x - 15, CHIP.y - 10, GLASS_Z + 0.2]],
    k: 'Mémoire', v: '512 Mo + 128 Mo', s: 'RAM + VRAM' },
  { id: 'screen', stage: 1, side: 'right', at: [0.795, 0.40], anchors: [[SCREEN.x1 - 2, SCREEN.y1 - 6, GLASS_Z + 0.2]],
    k: 'Écran', v: '960 × 544', s: 'LCD 5 pouces' },
  { id: 'sticks', stage: 1, side: 'below', at: [0.5, 0.875], anchors: [[-68.4, -8.7, 8.4], [68.4, -8.7, 8.4]],
    k: 'Contrôles', v: '2 sticks analogiques', s: '' },
  { id: 'touch', stage: 2, side: 'right', at: [0.80, 0.33], anchors: [[TOUCH_PTS[0][0], TOUCH_PTS[0][1], -4.9], [TOUCH_PTS[1][0], TOUCH_PTS[1][1], -4.9]],
    k: 'Au dos', v: 'Pavé tactile', s: 'arrière, multipoint' },
  { id: 'cores', stage: 3, side: 'right', at: [0.775, 0.36], anchors: [[CHIP.x + 10.5, CHIP.y + 10.5, CHIP.z + 1.4]], delay: 0.25,
    k: 'CPU', v: '4 cœurs', s: 'ARM Cortex-A9' },
  { id: 'one', stage: 4, side: 'right', at: [0.70, 0.40], anchors: [[CHIP.x + CORE_POS[1][0], CHIP.y + CORE_POS[1][1], CHIP.z + 1.4]], hot: true,
    k: 'THUG, 2003', v: '1 seul cœur', s: 'le moteur est monothread' },
];

// ── Poses ─────────────────────────────────────────────────────────────────────────────────────
// ry/rx/rz : rotation (rad) · px/py : position (mm) · fill : part de la largeur occupée par la Vita
// cover : 0 → cadrage normal, 1 → l'écran couvre tout · screen : luminosité de l'écran · xray, chip,
// c0..c3 : cœurs allumés, red : cœur rouge, dimc : cœurs éteints · sway : amplitude du balancement
const BASE = { ry: 0.2, rx: -0.09, rz: 0, px: 0, py: -6, fill: 0.58, cover: 0, screen: 1, xray: 0, chip: 0,
  c0: 0, c1: 0, c2: 0, c3: 0, red: 0, dimc: 0, touch: 0, box: 0, sway: 0.07 };
const KEYS = Object.keys(BASE);
function stagePose(stage, ts) {
  const p = { ...BASE };
  if (stage === 1) { p.ry = 0; p.rx = 0; p.screen = 0.42; p.sway = 0.03; p.fill = 0.53; p.box = 1; }
  if (stage === 2) { p.ry = Math.PI; p.rx = 0.06; p.screen = 0; p.touch = ramp(ts, 1.5, 0.4); p.sway = 0.05; }
  if (stage === 3 || stage === 4) {
    p.ry = -0.5; p.rx = -0.62; p.rz = -0.06; p.px = -6; p.py = -4; p.fill = 0.56;
    p.xray = 1; p.chip = 1; p.screen = 0; p.sway = 0.05;
    if (stage === 3) for (let i = 0; i < 4; i++) p['c' + i] = easeOut(ramp(ts, 1.25 + i * 0.42, 0.22));
    else { p.ry = -0.34; p.rx = -0.5; p.rz = -0.04; p.fill = 1.5; p.px = 6; p.py = -2; p.sway = 0.025;
      p.c1 = 1; p.c0 = p.c2 = p.c3 = 0; p.red = 1; p.dimc = 1; }
  }
  if (stage === 5) { p.ry = 0; p.rx = 0; p.cover = 1; p.py = 0; p.sway = 0; }
  return p;
}
// entrée : arrive de profil depuis la droite, puis pivote de face ; l'écran s'allume ensuite
function entryPose(ts) {
  const p = { ...BASE };
  const m = easeOutExpo(ramp(ts, 0, 1.25));
  const r = easeInOut(ramp(ts, 0.55, 1.35));
  p.px = lerp(330, 0, m); p.py = lerp(-6, -6, m);
  p.ry = lerp(-Math.PI / 2 + 0.06, BASE.ry, r);
  p.rx = lerp(0.1, BASE.rx, r);
  p.fill = lerp(0.5, 0.58, r);
  p.screen = 0;
  const on = ramp(ts, 2.05, 0.7);
  p.screen = on;
  p.sway = 0.07 * ramp(ts, 1.9, 1.5);
  return p;
}
const ENTRY_LEN = 2.8;

// ── Matériaux ─────────────────────────────────────────────────────────────────────────────────
function xrayMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0xf4e6c8) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOpacity; uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
      void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); f = pow(f, 2.3);
        gl_FragColor = vec4(uColor * (0.022 + f * 0.95) * uOpacity, 1.0); }`,
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, ...ADD,
  });
}
function glowTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ringTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.strokeStyle = '#fff';
  g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// reflet de studio sur la vitre : bande diagonale douce, découpée à la vitre (coins arrondis)
function glareTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = 46; g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.clip();
  g.translate(W / 2, H / 2); g.rotate(-0.55);
  const gr = g.createLinearGradient(-W, 0, W, 0);
  gr.addColorStop(0.00, 'rgba(255,255,255,0)'); gr.addColorStop(0.40, 'rgba(255,255,255,0)');
  gr.addColorStop(0.46, 'rgba(255,248,236,.55)'); gr.addColorStop(0.50, 'rgba(255,248,236,.16)');
  gr.addColorStop(0.53, 'rgba(255,248,236,.30)'); gr.addColorStop(0.60, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(-W * 1.5, -H * 2, W * 3, H * 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function chipTopTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#16140f'; g.fillRect(0, 0, S, S);
  // pistes fines
  g.strokeStyle = 'rgba(214,150,52,.22)'; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 40 + i * 17; g.beginPath(); g.moveTo(14, y); g.lineTo(60 + (i % 5) * 6, y); g.lineTo(86, y + ((i % 3) - 1) * 10); g.stroke();
    g.beginPath(); g.moveTo(S - 14, y); g.lineTo(S - 60 - (i % 4) * 7, y); g.lineTo(S - 86, y - ((i % 3) - 1) * 10); g.stroke();
  }
  // bord de la puce
  g.strokeStyle = 'rgba(232,170,70,.75)'; g.lineWidth = 4; g.strokeRect(96, 96, S - 192, S - 192);
  g.strokeStyle = 'rgba(232,170,70,.25)'; g.lineWidth = 2; g.strokeRect(118, 118, S - 236, S - 236);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ── Styles du composant ───────────────────────────────────────────────────────────────────────
const CSS = `
:host { display: block; position: relative; contain: layout paint; --ocre: var(--v3d-ocre, #e8a33a); --red: var(--v3d-red, #e0412a);
  --ink: var(--v3d-ink, #f2ece0); --font-d: var(--v3d-font-display, 'Antonio', 'Archivo Narrow', sans-serif);
  --font-t: var(--v3d-font-text, 'Archivo', system-ui, sans-serif); }
.wrap { position: absolute; inset: 0; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; opacity: 0; transition: opacity .5s ease; }
:host([data-live]) canvas { opacity: 1; }
.fb { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; transition: opacity .35s ease; pointer-events: none; }
/* repli : WebGL absent, ou chargement qui traîne (data-wait) */
:host([data-fallback]) .fb, :host([data-wait]) .fb { opacity: 1; }
:host([data-fallback]) canvas, :host([data-fallback]) svg, :host([data-fallback]) .labels { display: none; }
svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
svg path { fill: none; stroke: rgba(242,236,224,.88); stroke-width: 1.6; stroke-dasharray: 1; stroke-dashoffset: 1;
  transition: stroke-dashoffset .55s cubic-bezier(.6,0,.2,1); }
svg g.on path { stroke-dashoffset: 0; }
svg g.hot path { stroke: var(--red); }
svg circle { fill: var(--ink); stroke: rgba(0,0,0,.55); stroke-width: 3; paint-order: stroke; opacity: 0; transition: opacity .2s ease; }
svg g.on circle { opacity: 1; }
svg g.hot circle { fill: var(--red); }
svg circle.halo { fill: none; stroke: var(--ink); stroke-width: 1.2; opacity: 0; }
svg g.on circle.halo { opacity: .55; }
.labels { position: absolute; inset: 0; pointer-events: none; }
.lab { position: absolute; left: 0; top: 0; white-space: nowrap; opacity: 0; visibility: hidden; translate: 0 10px;
  transition: opacity .35s ease, translate .5s cubic-bezier(.2,.8,.2,1), visibility 0s linear .35s; }
.lab.on { opacity: 1; visibility: visible; translate: 0 0; transition: opacity .35s ease, translate .5s cubic-bezier(.2,.8,.2,1), visibility 0s; }
.lab.left { text-align: right; }
.lab.below { text-align: center; }
svg polygon.chipbox { fill: rgba(232,163,58,.10); stroke: var(--ocre); stroke-width: 1.6; stroke-dasharray: 6 5; opacity: 0; transition: opacity .4s ease .1s; }
svg polygon.chipbox.on { opacity: 1; }
.lab .k { display: block; font: 600 22px/1 var(--font-t); letter-spacing: .2em; text-transform: uppercase; color: var(--ocre); margin-bottom: 10px; }
.lab .v { display: block; font: 700 56px/1 var(--font-d); letter-spacing: .005em; text-transform: uppercase; color: var(--ink);
  text-shadow: 0 2px 18px rgba(0,0,0,.65); }
.lab .s { display: block; font: 400 24px/1.25 var(--font-t); color: rgba(242,236,224,.72); margin-top: 10px; }
.lab.hot .v { color: var(--red); }
.lab.hot .k { color: var(--ink); }
video.full { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .6s ease; pointer-events: none; background: #000; }
video.full.on { opacity: 1; }
.credit { position: absolute; right: 22px; bottom: 16px; font: 400 15px/1.3 var(--font-t); color: rgba(242,236,224,.5); letter-spacing: .02em;
  text-align: right; pointer-events: none; transition: opacity .4s ease; }
.credit.off { opacity: 0; }
:host([no-credit]) .credit { display: none; }
:host([data-capture]) .lab, :host([data-capture]) svg * { transition: none !important; }
.fps { position: absolute; left: 10px; bottom: 10px; font: 600 14px/1 ui-monospace, monospace; color: #9f9; background: rgba(0,0,0,.6); padding: 4px 6px; display: none; }
:host([show-fps]) .fps { display: block; }
@media print {
  canvas, svg, .labels, video.full, .fps { display: none !important; }
  .fb { opacity: 1 !important; transition: none !important; }
  .credit { opacity: 1 !important; }
}
`;

function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

class Vita3D extends HTMLElement {
  static get observedAttributes() { return ['stage', 'static']; }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._stage = 0; this._active = false; this._entryPending = true;
    this._pose = { ...BASE }; this._from = { ...BASE }; this._t0 = 0; this._dur = 1.4; this._entry = false;
    this._fps = 0; this._frames = []; this._slow = 0;
  }

  get clicks() { return parseInt(this.getAttribute('clicks') || String(STAGES - 1), 10); }
  get stage() { return this._stage; }
  set stage(v) { this.setStage(+v); }

  connectedCallback() {
    if (this._built) return; this._built = true;
    if (CAPTURE) this.setAttribute('data-capture', '');
    const root = this.shadowRoot;
    root.innerHTML = `<style>${CSS}</style><div class="wrap">
      <img class="fb" alt="Une PS Vita en 3D, le port de Tony Hawk's Underground à l'écran">
      <canvas></canvas>
      <svg></svg><div class="labels"></div>
      <video class="full" muted loop playsinline preload="auto"></video>
      <p class="credit">« PS Vita Slim Model PCH-2000 » · MadeByYeshe (Sketchfab) · CC BY 4.0 · modifié (logos et écran retirés)</p>
      <div class="fps"></div></div>`;
    this.$fb = root.querySelector('.fb'); this.$canvas = root.querySelector('canvas'); this.$svg = root.querySelector('svg');
    this.$labels = root.querySelector('.labels'); this.$video = root.querySelector('video.full'); this.$fps = root.querySelector('.fps');
    this.$credit = root.querySelector('.credit');
    this._buildLabels();
    this._setFallbackImage(0);

    const vsrc = this.getAttribute('video') || HERE('../media/vita-gameplay-nj.mp4');
    this.$video.src = vsrc;
    this.$video.poster = this.getAttribute('poster') || HERE('../media/vita-gameplay-nj.jpg');

    const deck = this.closest('deck-root');
    const forceStatic = this.hasAttribute('static') || /[?&]vita3d=static/.test(location.search) || (deck && deck.hasAttribute('preview'))
      || window.matchMedia('print').matches || !webglAvailable();
    if (forceStatic) this._goFallback();
    else this._init3D().catch((e) => { console.warn('[vita-3d] repli sur image fixe :', e); this._goFallback(); });

    // étapes rikiki : slide active (attribut active) + applyStep(step)
    this._slide = deck ? [...deck.children].find((s) => s.contains(this)) : null;
    if (this._slide) {
      this._mo = new MutationObserver(() => this._syncActive());
      this._mo.observe(this._slide, { attributes: true, attributeFilter: ['active'] });
      this._syncActive();
      registerDeckPlugin(deck);
    } else {
      this._setActive(true);
      if (this.hasAttribute('stage')) this.setStage(+this.getAttribute('stage'), { instant: true });
    }
    addEventListener('beforeprint', this._onBeforePrint = () => this._setFallbackImage(+this.getAttribute('print-stage') || 1));
    addEventListener('afterprint', this._onAfterPrint = () => this._setFallbackImage(this._stage));
    document.addEventListener('visibilitychange', this._onVis = () => this._tick());
  }

  disconnectedCallback() {
    this._mo?.disconnect(); this._ro?.disconnect();
    cancelAnimationFrame(this._raf); this._raf = 0;
    removeEventListener('beforeprint', this._onBeforePrint); removeEventListener('afterprint', this._onAfterPrint);
    document.removeEventListener('visibilitychange', this._onVis);
    this.$video?.pause();
    this._built = false;
    if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss?.(); this.renderer = null; }
  }

  attributeChangedCallback(name, _o, v) {
    if (!this._built) return;
    if (name === 'stage' && !this._slide) this.setStage(+v);
    if (name === 'static' && v !== null) this._goFallback();
  }

  // appelé par deck-root sur chaque élément de la slide active
  applyStep(step) {
    if (this._slide && !this._slide.hasAttribute('active')) return;
    this.setStage(step);
  }

  _syncActive() {
    const on = this._slide.hasAttribute('active');
    if (on === this._active) return;
    this._setActive(on);
  }

  _setActive(on) {
    this._active = on;
    if (on) {
      const deck = this.closest('deck-root');
      const step = deck && deck.slides && this._slide ? (deck.step | 0) : this._stage;
      this._entryPending = step === 0;
      this.setStage(step, { instant: step !== 0, enter: true });
      if (!this._ready && !this.hasAttribute('data-fallback')) {
        clearTimeout(this._waitT);
        this._waitT = setTimeout(() => { if (!this._ready) { this.setAttribute('data-wait', ''); this._entry = false; } }, 900);
      }
      this.$video.play().catch(() => {});
    } else {
      this.$video.pause();
      this._entryPending = true;
      this._entry = false;
    }
    this._tick();
  }

  setStage(s, opts = {}) {
    s = Math.max(0, Math.min(STAGES - 1, s | 0));
    const now = performance.now() / 1000;
    const prev = this._stage;
    if (s === prev && !opts.enter) return;
    this._stage = s;
    this.setAttribute('data-stage', String(s));
    this._setFallbackImage(s);
    if (opts.instant || matchMedia('(prefers-reduced-motion: reduce)').matches || CAPTURE) {
      this._entry = false;
      this._from = stagePose(s, 99); this._t0 = now - 99; this._dur = 0.001;
      if (CAPTURE) this._frozen = true;
    } else if (s === 0 && opts.enter && this._entryPending) {
      this._entry = true; this._t0 = now; this._entryPending = false;
    } else {
      this._entry = false;
      this._from = { ...this._pose }; this._t0 = now;
      this._dur = (prev === 1 && s === 2) || (prev === 2 && s === 1) ? 1.7 : s === 5 ? 1.5 : 1.35;
    }
    this._labelStage = -1; // les étiquettes se recalent au prochain rendu
    this.$credit.classList.toggle('off', s === 5);
    this.$video.classList.toggle('on', s === 5 && this.hasAttribute('data-fallback'));
    this.dispatchEvent(new CustomEvent('vita3d-stage', { detail: { stage: s }, bubbles: true, composed: true }));
    this._tick();
  }

  // ── Repli image fixe ──────────────────────────────────────────────────────────────────────
  _fallbackSrc(n) {
    const pat = this.getAttribute('fallback') || HERE('./fallback/vita-stage-{n}.webp');
    return pat.replace(/\{n\}|%7Bn%7D/gi, String(n));
  }
  _setFallbackImage(n) {
    if (!this.$fb) return;
    const src = this._fallbackSrc(n);
    if (this.$fb.getAttribute('src') !== src) this.$fb.setAttribute('src', src);
  }
  _goFallback() {
    this.setAttribute('data-fallback', '');
    this.removeAttribute('data-live');
    cancelAnimationFrame(this._raf); this._raf = 0;
    this.$video.classList.toggle('on', this._stage === 5);
  }

  // ── Étiquettes HTML + traits SVG ──────────────────────────────────────────────────────────
  _buildLabels() {
    const NS = 'http://www.w3.org/2000/svg';
    this.$box = document.createElementNS(NS, 'polygon'); this.$box.classList.add('chipbox'); this.$svg.appendChild(this.$box);
    this._labels = LABELS.map((L) => {
      const el = document.createElement('div');
      el.className = `lab ${L.side}${L.hot ? ' hot' : ''}`;
      el.innerHTML = `<span class="k">${L.k}</span><span class="v">${L.v}</span><span class="s">${L.s}</span>`;
      this.$labels.appendChild(el);
      const g = document.createElementNS(NS, 'g'); if (L.hot) g.classList.add('hot');
      const paths = L.anchors.map(() => { const p = document.createElementNS(NS, 'path'); p.setAttribute('pathLength', '1'); g.appendChild(p); return p; });
      const dots = L.anchors.map(() => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '5'); g.appendChild(c); return c; });
      const halos = L.anchors.map(() => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '11'); c.classList.add('halo'); g.appendChild(c); return c; });
      this.$svg.appendChild(g);
      if (!L.s) el.querySelector('.s').remove();
      return { L, el, g, paths, dots, halos, anchors: L.anchors.map((a) => new THREE.Vector3(...a)) };
    });
  }

  _layoutLabels(W, H, stageTime) {
    const v = this._tmpV || (this._tmpV = new THREE.Vector3());
    // emplacement de la puce, en pointillés sur l'écran (étape 1)
    const boxOn = this._stage === 1 && !this._entry && stageTime > 0.45;
    this.$box.classList.toggle('on', boxOn);
    if (boxOn || this.$box.classList.contains('on')) {
      const pts = [[-15, 15], [15, 15], [15, -15], [-15, -15]].map(([x, y]) => {
        v.set(CHIP.x + x, CHIP.y + y, GLASS_Z + 0.2).applyMatrix4(this.model.matrixWorld).project(this.camera);
        return `${((v.x * 0.5 + 0.5) * W).toFixed(1)},${((-v.y * 0.5 + 0.5) * H).toFixed(1)}`;
      });
      this.$box.setAttribute('points', pts.join(' '));
    }
    const settle = this._entry ? 99 : stageTime;
    for (const o of this._labels) {
      const L = o.L;
      const want = L.stage === this._stage && !this._entry && settle > (L.stage === 2 ? 1.55 : L.stage === 3 ? 1.1 : L.stage === 4 ? 0.9 : 0.55) + (L.delay || 0);
      const on = want;
      if (on !== o.on) {
        o.on = on;
        const idx = this._labels.filter((x) => x.L.stage === L.stage).indexOf(o);
        const dl = idx * 0.11 + 0.18;
        o.el.style.transitionDelay = on ? `${dl}s, ${dl}s, 0s` : '0s, 0s, .35s';
        o.paths.forEach((p) => { p.style.transitionDelay = on ? `${idx * 0.11}s` : '0s'; });
        o.el.classList.toggle('on', on); o.g.classList.toggle('on', on);
      }
      if (!on && !o.el.classList.contains('on')) continue;
      const lx = L.at[0] * W, ly = L.at[1] * H;
      o.el.style.left = `${lx}px`; o.el.style.top = `${ly}px`;
      const tx = L.side === 'left' ? '-100%' : L.side === 'below' ? '-50%' : '0';
      o.el.style.transform = `translate(${tx}, -30px)`;
      const ex = L.side === 'left' ? lx + 22 : lx - 22, ey = ly - 30 + 11; // à hauteur du sur-titre
      o.anchors.forEach((a, i) => {
        v.copy(a).applyMatrix4(this.model.matrixWorld).project(this.camera);
        const ax = (v.x * 0.5 + 0.5) * W, ay = (-v.y * 0.5 + 0.5) * H;
        let d;
        if (L.side === 'below') { // accolade : descend de chaque stick, puis rejoint le titre
          const yb = ly - 52, kx = lx + (ax < lx ? -150 : 150);
          d = `M${ax.toFixed(1)},${ay.toFixed(1)} L${ax.toFixed(1)},${yb.toFixed(1)} L${kx.toFixed(1)},${yb.toFixed(1)}`;
        } else {
          const kx = L.side === 'left' ? ex + 46 : ex - 46;
          d = `M${ax.toFixed(1)},${ay.toFixed(1)} L${kx.toFixed(1)},${ey.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`;
        }
        o.paths[i].setAttribute('d', d);
        o.dots[i].setAttribute('cx', ax.toFixed(1)); o.dots[i].setAttribute('cy', ay.toFixed(1));
        o.halos[i].setAttribute('cx', ax.toFixed(1)); o.halos[i].setAttribute('cy', ay.toFixed(1));
      });
    }
  }

  // ── Scène three.js ────────────────────────────────────────────────────────────────────────
  async _init3D() {
    const canvas = this.$canvas;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this._goFallback(); });

    const scene = new THREE.Scene(); this.scene = scene;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.035).texture; pm.dispose();
    scene.environment = env; scene.environmentIntensity = 1.15;
    this.camera = new THREE.PerspectiveCamera(22, 16 / 9, 10, 5000);

    // lumière studio : clé chaude en haut à gauche, contre-jour ocre à droite, débouchage froid
    const key = new THREE.DirectionalLight(0xfff2e2, 2.4); key.position.set(-260, 360, 420); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffa640, 3.2); rim.position.set(420, 120, -260); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xffd9a0, 1.4); rim2.position.set(-420, -60, -300); scene.add(rim2);
    const fill = new THREE.DirectionalLight(0xc8d8ff, 0.5); fill.position.set(200, -300, 300); scene.add(fill);
    scene.add(new THREE.AmbientLight(0xffffff, 0.06));

    const model = new THREE.Group(); this.model = model; scene.add(model);
    const src = this.getAttribute('src') || HERE('./models/vita_pch2000.glb');
    const gltf = await new GLTFLoader().loadAsync(src);
    const fix = new THREE.Group(); fix.rotation.y = -Math.PI / 2; fix.scale.setScalar(1000); fix.position.z = DEPTH_SHIFT;
    fix.add(gltf.scene); model.add(fix);

    // matériaux : on garde les textures du modèle et on règle la finition (comme le trailer grunge-03)
    this._realMats = []; this._ghosts = [];
    const xr = xrayMaterial(); this._xrayMat = xr;
    const meshes = []; gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const o of meshes) {
      const m = o.material;
      if (m.transmission !== undefined) m.transmission = 0;
      if (m.name === 'PS-Vita_Body') { m.clearcoat = 0.7; m.clearcoatRoughness = 0.14; m.envMapIntensity = 1.0; }
      if (m.name === 'Screen') { m.color = new THREE.Color(0x020203); m.map = null; m.roughness = 0.05; m.clearcoat = 1; m.clearcoatRoughness = 0.02; m.envMapIntensity = 0.7; }
      if (m.name === 'Bumpers_and_Buttons') { m.clearcoat = 0.4; m.envMapIntensity = 0.95; }
      if (m.name === 'See_Through_Buttons') { m.color = new THREE.Color(0x17171a); m.roughness = 0.22; m.clearcoat = 0.8; m.clearcoatRoughness = 0.08; m.envMapIntensity = 0.85; }
      m.side = THREE.FrontSide;
      m.needsUpdate = true;
      if (!this._realMats.includes(m)) this._realMats.push(m);
      const ghost = new THREE.Mesh(o.geometry, xr); ghost.renderOrder = 5; ghost.visible = false;
      o.add(ghost); this._ghosts.push(ghost);
    }

    // écran : la vidéo du port sur la zone active, sous une couche de reflets additive
    const video = this.$video;
    const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
    const ptex = await new THREE.TextureLoader().loadAsync(this.$video.poster).catch(() => null);
    if (ptex) ptex.colorSpace = THREE.SRGBColorSpace;
    this._vtex = vtex; this._ptex = ptex;
    const scrMat = new THREE.MeshBasicMaterial({ map: ptex || vtex, toneMapped: false, color: 0x000000 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), scrMat);
    scr.position.set(0, SCREEN_CY, GLASS_Z + 0.06); model.add(scr); this._scrMat = scrMat; this._scr = scr;
    const useVideo = () => { if (video.readyState >= 2) { scrMat.map = vtex; scrMat.needsUpdate = true; } };
    video.addEventListener('loadeddata', useVideo); video.addEventListener('playing', useVideo); useVideo();
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03,
        envMapIntensity: 1.4, transparent: true, depthWrite: false, ...ADD }));
    refl.position.set(0, SCREEN_CY, GLASS_Z + 0.12); refl.renderOrder = 2; model.add(refl); this._refl = refl;
    const glare = new THREE.Mesh(new THREE.PlaneGeometry(120.6, 80.0), new THREE.MeshBasicMaterial({ map: glareTexture(), transparent: true, opacity: 0.0,
      depthWrite: false, toneMapped: false, ...ADD }));
    glare.position.set(0, -0.25, GLASS_Z + 0.16); glare.renderOrder = 3; model.add(glare); this._glare = glare;
    glare.material.map.wrapS = THREE.ClampToEdgeWrapping;

    // pavé tactile arrière : deux contacts qui s'allument (anneaux qui s'élargissent)
    const ringT = ringTexture(), dotT = glowTexture('rgba(255,236,200,1)', 'rgba(232,163,58,.55)');
    this._touch = TOUCH_PTS.map(([x, y]) => {
      const g = new THREE.Group(); g.position.set(x, y, -4.75); g.rotation.y = Math.PI; model.add(g);
      const mk = (tex, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, color: 0xe8a33a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, ...ADD })); g.add(m); return m; };
      return { g, dot: mk(dotT, 14), rings: [mk(ringT, 10), mk(ringT, 10)] };
    });

    // la puce stylisée (n'apparaît qu'aux rayons X)
    const chip = new THREE.Group(); chip.position.set(CHIP.x, CHIP.y, CHIP.z); model.add(chip); this._chip = chip;
    const sub = new THREE.Mesh(new THREE.BoxGeometry(30, 30, 0.8), new THREE.MeshStandardMaterial({ color: 0x1a150c, roughness: 0.6, metalness: 0.3, transparent: true }));
    const top = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: chipTopTexture(), transparent: true, toneMapped: false }));
    top.position.z = 0.41;
    const die = new THREE.Mesh(new THREE.BoxGeometry(21, 21, 0.6), new THREE.MeshStandardMaterial({ color: 0x0d0c0a, roughness: 0.25, metalness: 0.6, transparent: true }));
    die.position.z = 0.7;
    chip.add(sub, top, die); this._chipMats = [sub.material, top.material, die.material];
    const coreGlow = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,.35)');
    this._cores = CORE_POS.map(([x, y]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 0.35), new THREE.MeshBasicMaterial({ color: 0x0b0a09, transparent: true, toneMapped: false }));
      m.position.set(x, y, 1.15);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: coreGlow, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, ...ADD }));
      halo.position.set(x, y, 1.5);
      chip.add(m, halo); return { m, halo };
    });
    chip.visible = false;

    // taille
    this._resize = () => {
      if (!this.renderer) return;
      const W = this.clientWidth || 1, H = this.clientHeight || 1;
      const r = this.getBoundingClientRect();
      const scale = r.width / W || 1; // rikiki met le canevas à l'échelle par transform
      let dpr = Math.min(2, window.devicePixelRatio || 1) * scale * (this._dprCut || 1);
      const maxPx = 3840 * 2160;
      if (W * H * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (W * H));
      renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
      this.camera.aspect = W / H; this.camera.updateProjectionMatrix();
      this._W = W; this._H = H;
      this.$svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    };
    this._ro = new ResizeObserver(() => { this._resize(); this._tick(); }); this._ro.observe(this);
    addEventListener('resize', this._resize);
    this._resize();
    renderer.compile(scene, this.camera);
    this._ready = true;
    clearTimeout(this._waitT);
    if (this.hasAttribute('data-wait')) { // l'image fixe était affichée : on pose l'étape sans rejouer l'entrée
      this._entry = false; const st = this._stage; this._stage = -1; this.setStage(st, { instant: true });
      requestAnimationFrame(() => requestAnimationFrame(() => this.removeAttribute('data-wait')));
    } else if (this._entry) this._t0 = performance.now() / 1000; // l'entrée part du premier rendu
    this._tick();
  }

  // ── Boucle ────────────────────────────────────────────────────────────────────────────────
  _tick() {
    if (this._raf || !this._ready || this.hasAttribute('data-fallback')) return;
    if (!this._active || document.hidden) return;
    this._raf = requestAnimationFrame((t) => { this._raf = 0; this._frame(t); this._tick(); });
  }

  _computePose(now) {
    const ts = now - this._t0;
    if (this._entry) {
      const p = entryPose(ts);
      if (ts >= ENTRY_LEN) { this._entry = false; this._from = { ...p }; this._t0 = now - 99; this._dur = 0.001; }
      return { p, ts };
    }
    const target = stagePose(this._stage, ts);
    const k = easeInOut(clamp01(ts / this._dur));
    const p = {}; for (const key of KEYS) p[key] = lerp(this._from[key], target[key], k);
    return { p, ts };
  }

  _frame(tms) {
    const now = tms / 1000;
    // mesure des i/s
    this._frames.push(tms); while (this._frames.length && tms - this._frames[0] > 1000) this._frames.shift();
    this._fps = this._frames.length;
    if (this.hasAttribute('show-fps')) this.$fps.textContent = `${this._fps} i/s`;
    if (this._fps && this._fps < 24 && this._frames.length > 3) {
      if (++this._slow > 180) { this._slow = 0; if (!this._dprCut) { this._dprCut = 0.6; this._resize(); } else { this._goFallback(); return; } }
    } else this._slow = Math.max(0, this._slow - 1);

    const { p, ts } = this._computePose(now);
    this._pose = p;
    const W = this._W, H = this._H;
    if (!W) return;

    // cadrage : la Vita occupe p.fill de la largeur ; cover=1 → l'écran remplit tout le cadre
    const cam = this.camera, tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const aspect = W / H;
    const dFit = Math.max(BODY_W / (p.fill * 2 * tanH * aspect), BODY_H / (0.86 * 2 * tanH));
    const dCover = Math.max(SCREEN_W / (2 * tanH * aspect), SCREEN_H / (2 * tanH)) * 0.985;
    const c = easeInOut(p.cover);
    const dist = Math.exp(lerp(Math.log(dFit), Math.log(dCover), c));
    const swayT = this._frozen ? 0.6 : now;
    const sway = p.sway * (1 - c);
    const m = this.model;
    m.rotation.set(p.rx + Math.sin(swayT * 0.31) * sway * 0.35, p.ry + Math.sin(swayT * 0.42) * sway, p.rz);
    m.position.set(lerp(p.px, 0, c), lerp(p.py, -SCREEN_CY, c), 0);
    cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);

    // écran
    const scrOn = p.screen * (1 - p.xray);
    this._scrMat.color.setScalar(scrOn);
    this._scr.visible = scrOn > 0.002;
    this._refl.material.opacity = 1 - p.xray;
    this._refl.visible = p.xray < 0.98;
    // le reflet glisse sur la vitre quand la console tourne (et s'efface de dos, aux rayons X et en plein cadre)
    const yaw = m.rotation.y;
    this._glare.material.map.offset.x = THREE.MathUtils.clamp(-yaw * 0.9, -0.6, 0.6);
    this._glare.material.opacity = 0.22 * Math.max(0, Math.cos(yaw)) * (1 - p.xray) * (1 - c);
    this._glare.visible = this._glare.material.opacity > 0.003;

    // rayons X
    const x = p.xray;
    this._xrayMat.uniforms.uOpacity.value = x;
    this._ghosts.forEach((g) => { g.visible = x > 0.003; });
    for (const mat of this._realMats) {
      const op = 1 - x; const tr = op < 0.999;
      if (mat.transparent !== tr) { mat.transparent = tr; mat.needsUpdate = true; }
      mat.opacity = op; mat.depthWrite = !tr; mat.visible = op > 0.004;
    }

    // puce et cœurs
    this._chip.visible = p.chip > 0.003;
    this._chipMats.forEach((mm) => { mm.opacity = p.chip; });
    this._chip.scale.setScalar(lerp(0.85, 1, easeOut(p.chip)));
    const ocre = this._ocre || (this._ocre = new THREE.Color(0xf0a030));
    const red = this._red || (this._red = new THREE.Color(0xff2a14));
    this._cores.forEach((o, i) => {
      let lit = p['c' + i]; let col = ocre;
      if (i === 1) { lit = Math.max(lit, p.red); }
      else lit = lit * (1 - p.dimc);
      const mixC = this._mixC || (this._mixC = new THREE.Color());
      mixC.copy(ocre).lerp(red, i === 1 ? p.red : 0); col = mixC;
      const pulse = i === 1 && p.red > 0.5 ? 0.85 + 0.15 * Math.sin(now * 4.2) : 1;
      const off = this._off || (this._off = new THREE.Color(0x14120f));
      o.m.material.color.copy(off).lerp(col, clamp01(lit * pulse));
      o.m.material.opacity = p.chip;
      o.halo.material.color.copy(col);
      o.halo.material.opacity = lit * 0.75 * pulse * p.chip;
    });

    // contacts du pavé arrière
    this._touch.forEach((t, i) => {
      const a = p.touch;
      const ph = ((now * 0.8 + i * 0.37) % 1);
      t.dot.material.opacity = a * 0.95;
      t.rings.forEach((r, j) => {
        const q = (ph + j * 0.5) % 1;
        r.scale.setScalar(1 + q * 2.6); r.material.opacity = a * (1 - q) * 0.9;
      });
    });

    this.renderer.render(this.scene, cam);
    this._layoutLabels(W, H, ts);

    if (!this.hasAttribute('data-live')) this.setAttribute('data-live', '');
    // sortie : la vraie vidéo prend le relais en plein cadre, net
    const full = this._stage === 5 && !this._entry && ts > this._dur + 0.05;
    this.$video.classList.toggle('on', full);
  }
}

// rikiki : le nombre d'étapes de la slide tient compte du composant (combiné en maximum)
const registered = new WeakSet();
function registerDeckPlugin(deck) {
  customElements.whenDefined('deck-root').then(() => {
    if (registered.has(deck) || typeof deck.use !== 'function') return;
    registered.add(deck);
    deck.use({ name: 'vita-3d', steps: (slide) => { const v = slide.querySelector('vita-3d'); return v ? v.clicks : 0; } });
  });
}

if (!customElements.get('vita-3d')) customElements.define('vita-3d', Vita3D);
export { Vita3D };
