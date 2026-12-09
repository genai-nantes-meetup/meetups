import * as THREE from 'three';
import { clock, tick, tw, wait, run, newCtx, staleCtx, ctxNow, isFast, activeCount } from './core.js';
import { renderer, scene, camera, C, aimSun, shadowTick, markShadow, confettiTick, makeBaseplate, hemi, sun, setFloorShadow, PLATE_TOP, loadModel } from './world.js';
import { makeToys, toys } from './characters.js';
import { url } from './assets.js';
import { buildStory } from './story.js';
import { createSkillStage } from './skill-stage.js';

document.getElementById('opening-sky').src = url('assets/img/ouverture-ciel.jpg');
document.getElementById('stage').appendChild(renderer.domElement);
const ui = document.getElementById('ui');
const hud = document.getElementById('hud');

// ---------- world layout: one island per scene along a gentle path ----------
const SPACING = 44;
const origin = (i) => new THREE.Vector3(i * SPACING, 0, Math.sin(i * 1.3) * 7);
const W = (si, x = 0, y = 0, z = 0) => origin(si).add(new THREE.Vector3(x, y, z));

// ---------- camera rig ----------
const rig = { px: 0, py: 6, pz: 18, tx: -4, ty: 1.5, tz: 0, drift: 1 };
const lookV = new THREE.Vector3();
function applyCamera() {
  const t = clock.t;
  const d = rig.drift;
  camera.position.set(rig.px + Math.sin(t * 0.21) * 0.18 * d, rig.py + Math.sin(t * 0.17 + 1) * 0.1 * d, rig.pz + Math.sin(t * 0.13 + 2) * 0.14 * d);
  lookV.set(rig.tx, rig.ty, rig.tz);
  camera.lookAt(lookV);
}
function shot(si, pos, at, dur = 1.6, ease = 'inOut3') {
  const p = W(si, ...pos), a = W(si, ...at);
  aimSun(W(si, 0, 0, 0));
  return tw(rig, { px: p.x, py: p.y, pz: p.z, tx: a.x, ty: a.y, tz: a.z }, { dur, ease });
}
// Flight with an arc, used between scenes.
function fly(si, pos, at, dur = 2.6) {
  const p0 = new THREE.Vector3(rig.px, rig.py, rig.pz), a0 = new THREE.Vector3(rig.tx, rig.ty, rig.tz);
  const p3 = W(si, ...pos), a3 = W(si, ...at);
  const lift = Math.min(14, p0.distanceTo(p3) * 0.22);
  const p1 = p0.clone().lerp(p3, 0.25).add(new THREE.Vector3(0, lift, 4));
  const p2 = p0.clone().lerp(p3, 0.75).add(new THREE.Vector3(0, lift, 4));
  const bez = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
  aimSun(W(si));
  const v = new THREE.Vector3();
  return run(dur, (k) => {
    bez.getPoint(k, v); rig.px = v.x; rig.py = v.y; rig.pz = v.z;
    const ka = k * k * (3 - 2 * k);
    rig.tx = a0.x + (a3.x - a0.x) * ka; rig.ty = a0.y + (a3.y - a0.y) * ka; rig.tz = a0.z + (a3.z - a0.z) * ka;
    if (k > 0.4) aimSun(W(si));
  }, { ease: 'inOut3' });
}

// ---------- themes (paper / night) ----------
const themes = {
  paper: { bg: C.ground, fog: C.ground, hemi: 1.25, sun: 2.3, floor: 0.16 },
  night: { bg: C.space, fog: C.space, hemi: 0.55, sun: 2.6, floor: 0.35 },
};
let themeName = 'paper';
const fogCol = new THREE.Color(C.ground);
function theme(name, dur = 1.4) {
  themeName = name;
  const th = themes[name];
  document.body.dataset.theme = name;
  const to = new THREE.Color(th.fog);
  const from = scene.fog.color.clone();
  run(isFast() ? 0 : dur, (k) => { scene.fog.color.copy(from).lerp(to, k); }, { ease: 'inOut2' });
  tw(hemi, { intensity: th.hemi }, { dur });
  tw(sun, { intensity: th.sun }, { dur });
  setFloorShadow(th.floor);
}

// ---------- DOM helpers ----------
let section = null;
const el = (sel) => section.querySelector(sel);
function bump(node) { if (isFast()) return; node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump'); }
function reveal(beat) {
  for (const n of section.querySelectorAll('[data-b]')) {
    const b = +n.dataset.b, u = n.dataset.u !== undefined ? +n.dataset.u : Infinity;
    n.classList.toggle('on', beat >= b && beat < u);
  }
}

// ---------- interactive hero (drag to turn, wheel to zoom) ----------
let hero = null, heroVel = 0, dragging = false, lastX = 0, zoom = 0;
const hint = document.getElementById('hint');
function setHero(obj) { hero = obj; heroVel = 0; zoom = 0; hint.classList.toggle('on', !!obj); }
renderer.domElement.addEventListener('pointerdown', (e) => { if (!hero) return; dragging = true; lastX = e.clientX; hint.classList.remove('on'); renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', (e) => { if (!dragging || !hero) return; const dx = e.clientX - lastX; lastX = e.clientX; hero.rotation.y += dx * 0.008; heroVel = dx * 0.008 / Math.max(clock.dt, 1 / 120); markShadow(); });
addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('wheel', (e) => { if (!hero) return; zoom = Math.max(-0.35, Math.min(0.45, zoom + e.deltaY * -0.0008)); e.preventDefault(); }, { passive: false });

// ---------- toys ----------
const { pico, tenon, baby } = makeToys();
function toyTo(toy, si, x, z, opts) { const w = W(si, x, 0, z); return toy.walkTo(w.x, w.z, opts); }
function toyPlace(toy, si, x, z, yaw = 0) { const w = W(si, x, 0, z); toy.place(w.x, w.z, yaw); return toy; }
// Toys run off towards the next island instead of vanishing; arrive() waits for them.
let exiting = Promise.resolve();
function exitToys(from, to) {
  const dir = origin(to).sub(origin(from)).setY(0).normalize();
  exiting = Promise.all(toys.map(async (t, k) => {
    if (!t.root.visible) { t.reset(); return; }
    t.hush(); t.setTag(''); t.lookAt(null);
    tw(t.pose, { armLx: 0, armLz: 0.12, armRx: 0, armRz: -0.12, lean: 0, leanX: 0, squash: 1, eye: 1, brow: 0, sit: 0, point: 0, mag: 0, glee: 0, palm: 0, scale: 1 }, { dur: 0.3 });
    tw(t.hop.position, { y: 0 }, { dur: 0.2 });
    await wait(k * 0.18);
    if (t === pico) await t.jump(0.45, 0.38);
    const p = t.root.position;
    await t.walkTo(p.x + dir.x * 7, p.z + dir.z * 7, { run: true, face: 'none' });
    t.reset(); t.root.visible = false;
  }));
}
async function arrive(si, pos, at, marks = {}, dur = 2.6) {
  const flight = fly(si, pos, at, dur);
  const jobs = [flight];
  for (const [name, m] of Object.entries(marks)) {
    const toy = { pico, tenon, baby }[name];
    if (!m) continue;
    const [x, z, style = 'run', delay = 0] = m;
    jobs.push((async () => {
      if (style === 'drop') {
        await Promise.all([wait(dur * 0.7 + delay), exiting]);
        toyPlace(toy, si, x, z); toy.root.visible = true;
        toy.hop.position.y = 9; await tw(toy.hop.position, { y: 0 }, { dur: 0.75, ease: 'outBounce' });
        await toy.faceCamera(0.2);
      } else if (style === 'left') {
        await Promise.all([flight, exiting]);
        await wait(delay);
        applyCamera();
        camera.updateMatrixWorld();
        const target = W(si, x, PLATE_TOP, z);
        const depth = -target.clone().applyMatrix4(camera.matrixWorldInverse).z;
        const halfWidth = depth * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)) * camera.aspect;
        const screenX = target.clone().project(camera).x;
        // Start a whole toy beyond the left edge, at the destination's depth.
        const distance = (1 + screenX) * halfWidth + 1.6;
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        const start = target.clone().addScaledVector(right, -distance);
        toy.place(start.x, start.z, Math.atan2(right.x, right.z));
        await toy.walkTo(target.x, target.z, { speed: distance / 2.8 });
      } else {
        await Promise.all([wait(dur * 0.55 + delay), exiting]);
        toyPlace(toy, si, x - 7, z + 1); toy.root.visible = true;
        await toyTo(toy, si, x, z, { run: true });
      }
    })());
  }
  await Promise.all(jobs);
}

// ---------- story ----------
const env = { next, THREE, pico, tenon, baby, W, origin, shot, fly, arrive, el, bump, theme, setHero, toyTo, toyPlace, wait, tw, run, isFast, markShadow, PLATE_TOP };
const story = buildStory(env);
const appendixScene = story.findIndex((s) => s.id === 'annexe');
const lastMainScene = appendixScene - 1;
for (const s of story) ui.insertAdjacentHTML('beforeend', `<section class="scene" id="s-${s.id}" data-theme="${s.theme || 'paper'}">${s.html}</section>`);

// HUD: one small brick per chapter
const firstDatedScene = story.findIndex((s) => s.date);
const timelineStarts = [0];
for (const scene of story) {
  // Reserve enough space for the date even if a chapter has only one beat.
  const span = scene.date ? Math.max(4, scene.beats.length) : scene.beats.length;
  timelineStarts.push(timelineStarts.at(-1) + span);
}
function timelinePercent(scene, beat = 0) {
  const start = timelineStarts[firstDatedScene];
  const end = timelineStarts[lastMainScene] + story[lastMainScene].beats.length - 1;
  return 100 * THREE.MathUtils.clamp((timelineStarts[scene] + beat - start) / (end - start), 0, 1);
}
const timeline = document.getElementById('timeline');
const milestones = story.flatMap((scene, i) => [
  ...(scene.date ? [{ beat: 0, date: scene.date }] : []), ...(scene.datedBeats || []),
].map(mark => ({ ...mark, scene: i })));
timeline.innerHTML = `<div class="rail"><div class="fill"></div></div>` + milestones.map(({ scene, beat, date }) =>
  `<button class="tick" data-i="${scene}" data-beat="${beat}" style="left:${timelinePercent(scene, beat)}%"><i></i><span>${date}</span></button>`).join('');
hud.innerHTML = `<span id="status" class="ready"><i></i><i></i></span><span class="label"></span>`;
const statusEl = document.getElementById('status');
let playTok = 0;
function setStatus(state) { statusEl.classList.toggle('playing', state === 'playing'); statusEl.classList.toggle('ready', state === 'ready'); document.body.classList.toggle('playing', state === 'playing'); }
function tapStatus() { statusEl.classList.remove('tap'); void statusEl.offsetWidth; statusEl.classList.add('tap'); }

const roots = story.map((s, i) => {
  const g = new THREE.Group(); g.position.copy(origin(i)); scene.add(g);
  const plate = s.plate === false ? null : makeBaseplate(s.plate?.[0] || 46, s.plate?.[1] || 30, s.theme === 'night' ? C.plateDark : C.plate);
  if (plate) g.add(plate);
  return { group: g, plate, content: null, built: false, S: null };
});

async function build(i) {
  const r = roots[i];
  if (r.content) { r.group.remove(r.content); r.S?.dispose?.(); }
  r.content = new THREE.Group(); r.group.add(r.content);
  r.S = { root: r.content, si: i, plate: r.plate };
  r.dirty = false;
  await story[i].build?.(r.S, env);
  r.built = true;
  markShadow();
}

let si = -1, bi = -1, busy = null, navLock = false;

function updateHud() {
  timeline.querySelector('.fill').style.width = `${timelinePercent(si, bi)}%`;
  const current = Math.max(0, milestones.findLastIndex(mark => mark.scene < si || (mark.scene === si && mark.beat <= bi)));
  timeline.querySelectorAll('.tick').forEach((node, index) => {
    node.classList.toggle('seen', index <= current);
    node.classList.toggle('cur', index === current);
  });
  hud.querySelector('.label').textContent = story[si].beatLabels?.[bi] ?? story[si].label;
  document.getElementById('diag-pos').textContent = `${si}.${bi}`;
}

function showSection(i, instant) {
  for (const s of ui.querySelectorAll('section.scene')) {
    const me = s.id === `s-${story[i].id}`;
    if (me) { s.classList.add('active'); s.classList.remove('leaving'); }
    else if (s.classList.contains('active')) {
      s.classList.remove('active');
      if (!instant) { s.classList.add('leaving'); setTimeout(() => s.classList.remove('leaving'), 700); }
    }
  }
  section = ui.querySelector(`#s-${story[i].id}`);
}

function cull() {
  roots.forEach((r, i) => { r.group.visible = Math.abs(i - si) <= 1; });
}

async function enterScene(i, instant, force = true) {
  const prev = si;
  if (prev >= 0 && prev !== i) story[prev].exit?.(roots[prev].S);
  baby.root.visible = false;
  if (!instant && !story[i].cutIn && prev >= 0 && Math.abs(prev - i) === 1) exitToys(prev, i);
  else { exiting = Promise.resolve(); for (const t of toys) { t.reset(); t.root.visible = false; } }
  si = i;
  showSection(i, instant || story[i].cutIn);
  if (section === fineTuningSection) skillStage.prepare().catch(console.error);
  theme(story[i].theme || 'paper', instant ? 0 : 1.6);
  setHero(null);
  if (force || !roots[i].built || roots[i].dirty) await build(i);
  roots[i].dirty = true;
  if (i + 1 < story.length && !roots[i + 1].built) build(i + 1);
  if (i - 1 >= 0 && !roots[i - 1].built) build(i - 1);
  cull();
  // pause videos of other scenes
  roots.forEach((r, k) => { if (k !== i) r.S?.videos?.forEach((v) => v.userData.pause()); });
}

async function runBeat(b, action) {
  const scene = story[si], state = roots[si].S;
  const tok = ++playTok; setStatus('playing');
  bi = b;
  busy = (async () => {
    if (scene.beforeBeat) await scene.beforeBeat(b);
    updateHud();
    for (const t of toys) t.hush();
    void section.offsetWidth;
    reveal(b);
    await (action ?? scene.beats[b])(state, env);
  })();
  await busy;
  if (tok !== playTok) return;
  setStatus('ready');
  if (story[si].advanceAfter === b && !isFast()) await next();
}

async function finishCurrent() {
  const c = ctxNow(); c.finish();
  if (busy) { try { await busy; } catch (e) { console.error(e); } busy = null; }
}

async function next() {
  if (navLock) return; navLock = true;
  try {
    await finishCurrent();
    staleCtx();
    const action = story[si].nextAction?.(roots[si].S, bi);
    if (action) { newCtx(); runBeat(bi, action).catch(console.error); }
    else if (bi + 1 < story[si].beats.length) { newCtx(); runBeat(bi + 1).catch(console.error); }
    else if (si + 1 < story.length) {
      newCtx();
      await story[si].leave?.(roots[si].S);
      await enterScene(si + 1, false, false);
      runBeat(0).catch(console.error);
    }
  } finally { navLock = false; }
}

async function go(s, b, animateLast = false) {
  b = Math.min(b, story[s].beats.length - 1);
  if (navLock) return; navLock = true;
  try {
    await finishCurrent();
    staleCtx();
    // Skill panels share one scene and have no cumulative 3D state to replay.
    if (si === s && section === fineTuningSection && insideSkills(bi) && insideSkills(b)) {
      newCtx();
      await runBeat(b);
      return;
    }
    document.body.classList.add('instant');
    await enterScene(s, true);
    // replay beats instantly so the state is exactly what the story built
    const instantRun = async (k) => { bi = k; reveal(k); await story[s].beats[k](roots[s].S, env); };
    const firstBeat = story[s].independentBeats?.includes(b) ? b : 0;
    for (let k = firstBeat; k < (animateLast ? b : b + 1); k++) await instantRun(k);
    requestAnimationFrame(() => document.body.classList.remove('instant'));
    if (animateLast) { newCtx(); runBeat(b).catch(console.error); }
    else { bi = b; updateHud(); newCtx(); playTok++; setStatus('ready'); }
    markShadow(4);
  } finally { navLock = false; }
}

async function prev() {
  if (bi > 1 && story[si].advanceAfter === bi - 1) return go(si, bi - 2);
  if (bi > 0) return go(si, bi - 1, story[si].replayOnReturn === bi - 1);
  if (si > 0) return go(si - 1, story[si - 1].beats.length - 1);
}

// ---------- input: remote, keyboard ----------
const blank = document.getElementById('blank');
const billingStatement = document.getElementById('billing-statement');
addEventListener('keydown', (e) => {
  const k = e.key;
  if (billingStatement.open || (e.target.closest?.('.billing-open, .training-upgrade') && ['Enter', ' '].includes(k))) return;
  if (e.target.closest?.('.skill-browser button, .product-demo button, .wake-watch :is(button,a)') && [' ', 'Enter'].includes(k)) return;
  if (e.target.closest?.('.dataset-code details') && ['Enter', ' ', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(k)) return;
  if (e.defaultPrevented || (e.target.closest?.('.curator-window, .curator-link, .finding-projects a, .farewell a') && [' ', 'Enter'].includes(k))) return;
  if (!e.repeat) tapStatus();
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0, 0, true);
  else if (k === 'End') go(lastMainScene, 0, true);
  else if (k === 'b' || k === 'B' || k === '.') blank.style.display = blank.style.display === 'block' ? 'none' : 'block';
  else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
  else if (k === 'd' || k === 'D') document.body.classList.toggle('diag');
  else if (k === 'g' || k === 'G') renderer.domElement.style.visibility = renderer.domElement.style.visibility === 'hidden' ? '' : 'hidden';
  else if (/^[0-9]$/.test(k)) { const n = +k; if (n < story.length) go(n, 0, true); }
});
timeline.addEventListener('click', (e) => { const tick = e.target.closest('.tick'); if (tick) go(+tick.dataset.i, +tick.dataset.beat, true); });
document.getElementById('s-question').addEventListener('click', () => { tapStatus(); next(); });
document.getElementById('s-produit').addEventListener('click', (e) => {
  tapStatus();
  const button = e.target.closest('[data-demo]');
  if (button) {
    if (e.detail > 0) button.blur();
    const target = Number(button.dataset.demo);
    if (bi !== target) go(si, target);
  } else next();
});
const fineTuningSection = document.getElementById('s-finetune');
const skillBrowser = fineTuningSection.querySelector('.skill-browser');
const skillStage = createSkillStage(skillBrowser, renderer, scene.environment);
const insideSkills = beat => beat >= Number(skillBrowser.dataset.b) && beat < Number(skillBrowser.dataset.u);
function advanceExperiment(e) {
  const choice = e.target.closest('[data-skill-beat]');
  if (choice) {
    const target = Number(choice.dataset.skillBeat);
    if (e.detail > 0) choice.blur();
    if (target !== bi) {
      tapStatus();
      go(si, target);
    }
    return;
  }
  if (e.target.closest('.billing-open')) { billingStatement.showModal(); return; }
  if (e.target.closest('dialog')) return;
  if (e.target.closest('select, details, a, .training-upgrade, .curator-window, .wake-watch')) return;
  tapStatus();
  if (e.target.closest('button[data-step="-1"]')) prev();
  else next();
}
document.getElementById('s-corpus').addEventListener('click', (e) => {
  if (section.matches(':has(:is(.ft-page, .dataset-page, .training-sim).on)')) advanceExperiment(e);
});
fineTuningSection.addEventListener('click', advanceExperiment);
document.getElementById('s-langages').addEventListener('click', advanceExperiment);
document.getElementById('s-proto').addEventListener('click', advanceExperiment);
document.getElementById('s-merci').addEventListener('click', advanceExperiment);
document.getElementById('s-annexe').addEventListener('click', advanceExperiment);

// ---------- resize & loop ----------
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const fpsEl = document.getElementById('diag-fps');
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  tick(dt);
  if (hero && !dragging) {
    hero.rotation.y += heroVel * dt; heroVel *= Math.pow(0.04, dt);
    if (Math.abs(heroVel) > 0.01) markShadow();
  }
  applyCamera();
  if (zoom) { const dir = new THREE.Vector3().subVectors(camera.position, lookV); camera.position.addScaledVector(dir, -zoom); }
  camera.updateMatrixWorld();
  if (si >= 0) story[si].update?.(roots[si].S, dt, env);
  const view = story[si]?.camera?.(roots[si].S) ?? camera;
  for (const t of toys) t.update(dt, t === pico ? tenon : pico, view);
  confettiTick(dt);
  if (activeCount() > 0) markShadow(1);
  shadowTick();
  if (section === fineTuningSection && insideSkills(bi) && skillBrowser.classList.contains('on')) {
    skillStage.render(bi, now);
  } else {
    skillStage.leave();
    if (!story[si]?.renderPreview?.(renderer, bi)) renderer.render(scene, view);
  }
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fpsEl.textContent = Math.round(fpsN / fpsAcc) + ' fps · ' + renderer.info.render.calls + ' calls'; fpsAcc = 0; fpsN = 0; }
}

window.__deck = { go, next, prev, story, roots, pico, tenon, baby, rig, get pos() { return [si, bi]; } };

(async () => {
  await document.fonts.load('700 40px Manrope');
  await document.fonts.load('400 20px Manrope');
  const r0 = origin(0);
  Object.assign(rig, { px: r0.x, py: 5, pz: r0.z + 16, tx: r0.x - 4, ty: 1.5, tz: r0.z });
  requestAnimationFrame(frame);
  const at = new URLSearchParams(location.search).get('at');
  const start = (at || '0.0').split('.').map(Number);
  document.getElementById('boot').classList.add('gone');
  // Older projection links opened the boat prompt at 0.2.
  if (at === 'skills') await go(story.findIndex(s => s.id === 'finetune'), Number(skillBrowser.dataset.b), true);
  else if (at === 'entrainement') await go(story.findIndex(s => s.id === 'corpus'), Number(document.querySelector('.training-sim').dataset.b), true);
  else if (at === 'reveil') await go(story.findIndex(s => s.id === 'langages'), Number(document.querySelector('.wake-scene').dataset.b), true);
  else if (at === 'brickwright') await go(story.findIndex(s => s.id === 'langages'), Number(document.querySelector('.bw-break').dataset.b), true);
  else if (at === 'proto') await go(story.findIndex(s => s.id === 'proto'), 0, true);
  else if (at === 'merci') await go(lastMainScene, 0, true);
  else if (at === 'annexe') await go(appendixScene, 0, true);
  else if (start[0] === 0 && start[1] === 2) await go(1, 4, true);
  else await go(start[0] || 0, start[1] || 0, true);
  await new Promise((r) => (window.requestIdleCallback || setTimeout)(r, { timeout: 400 }));
  await loadModel('house').catch(console.error);
})();
