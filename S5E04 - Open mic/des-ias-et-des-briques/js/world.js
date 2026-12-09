import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { LDrawLoader } from '../vendor/LDrawLoader.js';
import { LDrawConditionalLineMaterial } from '../vendor/LDrawConditionalLineMaterial.js';
import { clock, tw, run, rand, seeded, isFast } from './core.js';
import { url } from './assets.js';

// Make it brick palette (DESIGN.md) plus the two character plastics.
export const C = {
  brick: '#b73520', paper: '#faf8f2', ground: '#eeeae2', ink: '#273b33', muted: '#58635b',
  line: '#d4d6ca', selected: '#e9ece1', space: '#090f1b',
  yellow: '#f2b233', yellowDeep: '#d9961c', plate: '#e6e1d5', plateDark: '#1a2433', sage: '#c9d1bf',
};

export const U = 0.025;          // world units per LDraw unit
export const STUD = 20 * U;      // 0.5
export const BRICK_H = 24 * U;   // 0.6
export const PLATE_H = 8 * U;    // 0.2

export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.localClippingEnabled = true;
renderer.setClearColor(0x000000, 0);

export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(C.ground, 70, 150);
export const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 400);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

export const hemi = new THREE.HemisphereLight('#fff8ec', '#d9d2c2', 1.25);
scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff4e2', 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
sun.shadow.radius = 4;
scene.add(sun, sun.target);
export function aimSun(target) {
  sun.target.position.copy(target);
  sun.position.copy(target).add(new THREE.Vector3(-14, 26, 16));
  markShadow();
}

// Shadow map is refreshed only when something that casts moves.
let shadowFrames = 2;
export const markShadow = (n = 2) => { shadowFrames = Math.max(shadowFrames, n); };
export function shadowTick() { if (shadowFrames > 0) { renderer.shadowMap.needsUpdate = true; shadowFrames--; } }

// Invisible floor that only receives shadows: the page background stays the exact DA colour.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.ShadowMaterial({ color: '#3a3020', opacity: 0.16 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.001; floor.receiveShadow = true;
scene.add(floor);
export const setFloorShadow = (o) => { floor.material.opacity = o; };

// ---------- materials ----------
const matCache = new Map();
export function plastic(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!extra.unique && matCache.has(key)) return matCache.get(key);
  const { unique, ...props } = extra;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.28, ...props });
  if (!extra.unique) matCache.set(key, m);
  return m;
}
export const inkMat = new THREE.MeshStandardMaterial({ color: '#1f2a25', roughness: 0.35 });
export const whiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

// ---------- geometry helpers ----------
const studGeo = new THREE.CylinderGeometry(6 * U, 6 * U, 4 * U, 24);
studGeo.translate(0, 2 * U, 0);
export const geo = { stud: studGeo };
const boxCache = new Map();
export function rbox(w, h, d, r = 0.035) {
  const k = [w, h, d, r].map((v) => v.toFixed(3)).join();
  if (!boxCache.has(k)) boxCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)));
  return boxCache.get(k);
}

// A brick with studs: size in studs (sx, sz) and height in plates.
export function makeBrick({ sx = 2, sz = 4, plates = 3, color = C.brick, studs = true, mat } = {}) {
  const g = new THREE.Group();
  const w = sx * STUD - 0.01, h = plates * PLATE_H - 0.005, d = sz * STUD - 0.01;
  const m = mat || plastic(color);
  const body = new THREE.Mesh(rbox(w, h, d, 0.03), m);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  if (studs) {
    const inst = new THREE.InstancedMesh(studGeo, m, sx * sz);
    const o = new THREE.Object3D(); let i = 0;
    for (let x = 0; x < sx; x++) for (let z = 0; z < sz; z++) {
      o.position.set((x - (sx - 1) / 2) * STUD, h, (z - (sz - 1) / 2) * STUD); o.updateMatrix(); inst.setMatrixAt(i++, o.matrix);
    }
    inst.castShadow = true; inst.receiveShadow = true;
    g.add(inst);
  }
  g.userData = { w, h, d, body };
  return g;
}

// Baseplate island under each scene (instanced studs, two draw calls).
export function makeBaseplate(nx = 44, nz = 30, color = C.plate) {
  const g = new THREE.Group();
  const w = nx * STUD, d = nz * STUD, h = 0.12;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62 });
  const slab = new THREE.Mesh(rbox(w, h, d, 0.05), m);
  slab.position.y = h / 2 - 0.0; slab.receiveShadow = true;
  g.add(slab);
  const inst = new THREE.InstancedMesh(studGeo, m, nx * nz);
  const o = new THREE.Object3D(); let i = 0;
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {
    o.position.set((x - (nx - 1) / 2) * STUD, h, (z - (nz - 1) / 2) * STUD); o.updateMatrix(); inst.setMatrixAt(i++, o.matrix);
  }
  inst.receiveShadow = true;
  g.add(inst);
  g.userData.top = h;
  g.userData.mat = m;
  return g;
}
export const PLATE_TOP = 0.12;

// ---------- canvas text textures ----------
export function textTexture(lines, { w = 1024, h = 512, bg = null, color = C.paper, size = 120, weight = 700, align = 'center', lh = 1.08 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); }
  c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = align;
  c.font = `${weight} ${size}px Manrope, sans-serif`;
  const arr = Array.isArray(lines) ? lines : [lines];
  const total = arr.length * size * lh;
  arr.forEach((l, i) => {
    const y = h / 2 - total / 2 + size * lh * (i + 0.5);
    c.fillText(l, align === 'center' ? w / 2 : 40, y);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Brick with a printed label on its front face (like a printed LEGO tile).
export function labelBrick({ text, sx = 6, sz = 2, plates = 3, color = C.ink, ink = C.paper, size = 120 }) {
  const b = makeBrick({ sx, sz, plates, color });
  const { w, h, d } = b.userData;
  const tex = textTexture(text, { w: 1024, h: Math.round(1024 * (h / w)), color: ink, size });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.86), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  label.position.set(0, h / 2, d / 2 + 0.002);
  b.add(label);
  b.userData.label = label;
  return b;
}

// ---------- screen panels (screenshots and videos standing on the plates) ----------
const texLoader = new THREE.TextureLoader();
export function makePanel({ src, video = false, width = 8, aspect = 1.5, frame = C.paper, tilt = -0.1, feet = true, studs = true, poster }) {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  const h = width / aspect, bw = width + 0.36, bh = h + 0.36;
  const board = new THREE.Mesh(rbox(bw, bh, 0.22, 0.09), plastic(frame));
  board.castShadow = true; board.receiveShadow = true;
  board.position.y = bh / 2 + 0.25;
  inner.add(board);
  const screenMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, h), screenMat);
  screen.position.set(0, bh / 2 + 0.25, 0.112);
  inner.add(screen);
  if (studs) {
    const n = Math.max(2, Math.floor(bw / STUD) - 1);
    const inst = new THREE.InstancedMesh(studGeo, plastic(frame), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { o.position.set((i - (n - 1) / 2) * STUD, bh + 0.25, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
    inst.castShadow = true; inner.add(inst);
  }
  if (feet) {
    for (const s of [-1, 1]) {
      const f = makeBrick({ sx: 2, sz: 2, plates: 3, color: C.ink });
      f.position.set(s * (bw / 2 - 0.9), 0, 0.15);
      g.add(f);
    }
  }
  inner.rotation.x = tilt;
  g.userData = { screen, screenMat, src, video, loaded: false, width, height: h, inner, board };
  g.userData.ensure = () => {
    if (g.userData.loaded) return;
    g.userData.loaded = true;
    if (video) {
      const v = document.createElement('video');
      v.src = url(src); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace;
      screenMat.map = t; screenMat.needsUpdate = true;
      g.userData.videoEl = v;
    } else {
      texLoader.load(url(src), (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
        screenMat.map = t; screenMat.needsUpdate = true;
      });
    }
  };
  g.userData.play = () => { g.userData.ensure(); g.userData.videoEl?.play().catch(() => {}); };
  g.userData.pause = () => g.userData.videoEl?.pause();
  return g;
}

// ---------- soft blob shadow for characters ----------
let blobTex;
export function blobShadow(r = 0.7) {
  if (!blobTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(40,32,20,0.42)'); gr.addColorStop(0.55, 'rgba(40,32,20,0.16)'); gr.addColorStop(1, 'rgba(40,32,20,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

// ---------- confetti of 1x1 plates ----------
const confettiColors = [C.yellow, C.brick, C.ink, C.paper, '#5f8f6a', '#2f6db0'];
const confetti = [];
const confGeo = new THREE.BoxGeometry(STUD * 0.9, PLATE_H, STUD * 0.9);
export function burst(origin, n = 60, { spread = 6, up = 9, seed = 7, parent = scene } = {}) {
  if (isFast()) return;
  const r = seeded(seed + Math.floor(clock.t * 10));
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(confGeo, plastic(confettiColors[i % confettiColors.length]));
    m.position.copy(origin);
    m.castShadow = false;
    const v = new THREE.Vector3((r() - 0.5) * spread, up * (0.6 + r() * 0.6), (r() - 0.5) * spread);
    const w = new THREE.Vector3(r() * 8, r() * 8, r() * 8);
    parent.add(m);
    confetti.push({ m, v, w, life: 3.2 + r() * 1.2 });
  }
}
export function confettiTick(dt) {
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.life -= dt;
    c.v.y -= 22 * dt;
    c.m.position.addScaledVector(c.v, dt);
    if (c.m.position.y < PLATE_TOP + 0.1) { c.m.position.y = PLATE_TOP + 0.1; c.v.y *= -0.35; c.v.x *= 0.6; c.v.z *= 0.6; c.w.multiplyScalar(0.5); }
    c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
    if (c.life < 0.6) c.m.scale.setScalar(Math.max(0.001, c.life / 0.6));
    if (c.life <= 0) { c.m.removeFromParent(); confetti.splice(i, 1); }
  }
}

// ---------- LDraw models ----------
const loader = new LDrawLoader();
loader.setConditionalLineMaterial(LDrawConditionalLineMaterial);
const ready = loader.preloadMaterials(url('assets/models/LDConfig.ldr'));
const modelCache = new Map();

// Returns a holder Group in world units, centred on X/Z with its base at y=0.
// holder.userData.pieces: part groups with their home transform, for build animations.
export function loadModel(name, { smooth = true, edges = 0.28 } = {}) {
  if (modelCache.has(name)) return modelCache.get(name);
  const p = (async () => {
    await ready;
    const text = await (await fetch(url(`assets/models/${name}.mpd`))).text();
    loader.smoothNormals = smooth;
    const group = await new Promise((res, rej) => loader.parse(text, res, rej));
    group.rotation.x = Math.PI;
    group.scale.setScalar(U);
    const holder = new THREE.Group();
    const mid = new THREE.Group(); mid.add(group); holder.add(mid);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    const c = box.getCenter(new THREE.Vector3());
    mid.position.set(-c.x, -box.min.y, -c.z);
    const size = box.getSize(new THREE.Vector3());
    // Material polish and edge lines.
    const seen = new Set();
    group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) if (m && !seen.has(m)) {
          seen.add(m);
          if (m.isMeshStandardMaterial) { m.roughness = Math.min(m.roughness, 0.38); m.envMapIntensity = 0.9; }
        }
      } else if (o.isLineSegments) {
        if (o.isConditionalLine) { o.visible = false; return; }
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) if (m && !seen.has(m)) { seen.add(m); m.transparent = true; m.opacity = edges; m.depthWrite = false; }
        o.visible = edges > 0;
      }
    });
    // Collect pieces: the topmost groups named like a part file.
    const pieces = [];
    const isPart = (o) => /\.dat$/i.test(o.name || '');
    group.traverse((o) => {
      if (!o.isGroup || !isPart(o)) return;
      let p = o.parent; while (p) { if (isPart(p)) return; p = p.parent; }
      pieces.push(o);
    });
    for (const pc of pieces) {
      pc.userData.home = { p: pc.position.clone(), q: pc.quaternion.clone(), s: pc.scale.clone() };
      // world-ish height for ordering (LDraw Y is down)
      const wp = new THREE.Vector3(); pc.getWorldPosition(wp);
      pc.userData.wy = wp.y; pc.userData.wx = wp.x; pc.userData.wz = wp.z;
    }
    holder.userData = { pieces, size, ldraw: group, name };
    return holder;
  })();
  modelCache.set(name, p);
  return p;
}

export function resetPieces(holder) {
  for (const pc of holder.userData.pieces) {
    const h = pc.userData.home;
    pc.position.copy(h.p); pc.quaternion.copy(h.q); pc.scale.copy(h.s); pc.visible = true;
  }
  markShadow();
}

export function hidePieces(holder) { for (const pc of holder.userData.pieces) pc.visible = false; }

// Pieces rain down layer by layer. LDraw local Y is inverted (negative = up).
export async function buildIn(holder, { dur = 3.2, drop = 260, order = 'height', each = 0.55, seed = 3 } = {}) {
  const pcs = [...holder.userData.pieces];
  const r = seeded(seed);
  if (order === 'height') pcs.sort((a, b) => (a.userData.wy - b.userData.wy) || (a.userData.wx - b.userData.wx));
  else pcs.sort(() => r() - 0.5);
  const n = pcs.length;
  const stagger = Math.max(0.001, (dur - each) / n);
  for (const pc of pcs) pc.visible = false;
  const all = pcs.map((pc, i) => {
    const h = pc.userData.home;
    const st = { k: 0 };
    return tw(st, { k: 1 }, {
      dur: each, delay: i * stagger, ease: 'linear',
      onUpdate: () => {
        const k = st.k;
        pc.visible = k > 0;
        const fall = 1 - Math.min(1, k / 0.75);
        const settle = k > 0.75 ? Math.sin(((k - 0.75) / 0.25) * Math.PI) * 0.08 : 0;
        pc.position.set(h.p.x, h.p.y - drop * fall * fall, h.p.z);
        const s = 1 - settle * 0.6;
        pc.scale.set(h.s.x * (1 + settle * 0.4), h.s.y * s, h.s.z * (1 + settle * 0.4));
        markShadow();
      },
    });
  });
  await Promise.all(all);
  resetPieces(holder);
}

// Clipping-plane reveal for very large models (one draw call per material, no per-piece tweens).
export async function revealUp(holder, dur = 3) {
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const mats = new Set();
  holder.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m)); });
  for (const m of mats) { m.clippingPlanes = [plane]; m.needsUpdate = true; }
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const st = { y: box.min.y - 0.05 };
  plane.constant = st.y;
  await tw(st, { y: box.max.y + 0.2 }, { dur, ease: 'inOut2', onUpdate: () => { plane.constant = st.y; markShadow(); } });
  for (const m of mats) { m.clippingPlanes = null; m.needsUpdate = true; }
}
