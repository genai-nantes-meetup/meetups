import * as THREE from 'three';
import { C, plastic, rbox, geo, STUD, PLATE_TOP, blobShadow, camera, scene } from './world.js';
import { clock, tw, wait, rand, pick, clamp, damp, isFast } from './core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tmp = V(), tmp2 = V();
const footBounds = new THREE.Box3();
const DOWN = V(0, -1, 0);
const eyeGeo = new THREE.CapsuleGeometry(0.052, 0.1, 6, 12);
const glintGeo = new THREE.SphereGeometry(0.02, 10, 8);
const eyeMat = new THREE.MeshStandardMaterial({ color: '#17201c', roughness: 0.18 });
const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const strokeGeo = new THREE.CapsuleGeometry(0.03, 0.2, 4, 8);
const strokeMat = new THREE.MeshBasicMaterial({ color: C.ink });

export const toys = [];

function screenPos(v, view) {
  tmp2.copy(v).project(view);
  return { x: (tmp2.x * 0.5 + 0.5) * window.innerWidth, y: (-tmp2.y * 0.5 + 0.5) * window.innerHeight, behind: tmp2.z > 1 };
}

// World point under a DOM element, on the vertical plane that faces the camera through `through`.
export function domPoint(el, through) {
  const r = el.getBoundingClientRect();
  const nx = ((r.left + r.width / 2) / window.innerWidth) * 2 - 1;
  const ny = -(((r.top + r.height / 2) / window.innerHeight) * 2 - 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera({ x: nx, y: ny }, camera);
  const n = camera.getWorldDirection(V()).setY(0).normalize().negate();
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, through);
  const out = V();
  return ray.ray.intersectPlane(plane, out) ? out : through.clone().add(V(0, 2, 0));
}

class Toy {
  constructor({ name, kind, color, baby = false }) {
    this.name = name; this.kind = kind; this.isBaby = baby;
    this.root = new THREE.Group();
    this.groundY = null;
    this.hop = new THREE.Group(); this.root.add(this.hop);
    this.body = new THREE.Group(); this.hop.add(this.body);
    this.phase = rand(0, 6);
    const m = plastic(color);
    const legGeo = rbox(0.36, 0.38, 0.4, 0.05);
    this.legs = [-1, 1].map((s) => {
      const p = new THREE.Group(); p.position.set(s * 0.23, 0.38, 0);
      const leg = new THREE.Mesh(legGeo, m); leg.position.y = -0.19; leg.castShadow = true;
      p.add(leg); this.body.add(p); return p;
    });
    if (kind === 'pico') {
      const torso = new THREE.Mesh(rbox(0.9, 0.5, 0.8, 0.06), m); torso.position.y = 0.63; torso.castShadow = true;
      this.body.add(torso);
      this.head = new THREE.Group(); this.head.position.y = 0.88; this.body.add(this.head);
      const head = new THREE.Mesh(rbox(1.04, 0.62, 1.0, 0.07), m); head.position.y = 0.31; head.castShadow = true;
      this.head.add(head);
      this.addStuds(this.head, m, 0.62, 1.0);
      this.eyes = this.addEyes(this.head, 0.33, 0.5, 0.19);
      this.shoulderY = 0.8; this.shoulderX = 0.47; this.height = 1.6;
    } else {
      this.head = new THREE.Group(); this.head.position.y = 0.38; this.body.add(this.head);
      const blk = new THREE.Mesh(rbox(1.08, 1.18, 0.98, 0.07), m); blk.position.y = 0.59; blk.castShadow = true;
      this.head.add(blk);
      this.addStuds(this.head, m, 1.18, 1.0);
      this.eyes = this.addEyes(this.head, 0.86, 0.49, 0.2);
      this.brow = new THREE.Group(); this.brow.position.set(0, 1.03, 0.5);
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(rbox(0.3, 0.07, 0.08, 0.03), plastic('#8f2817')); b.position.x = s * 0.2; b.userData.s = s;
        this.brow.add(b);
      }
      this.head.add(this.brow);
      this.shoulderY = 0.98; this.shoulderX = 0.56; this.height = 1.7;
    }
    const armGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.42, 18); armGeo.translate(0, -0.2, 0);
    const handGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.12, 18);
    this.arms = [-1, 1].map((s) => {
      const p = new THREE.Group(); p.position.set(s * this.shoulderX, this.shoulderY, 0);
      const a = new THREE.Mesh(armGeo, m); a.castShadow = true; p.add(a);
      const h = new THREE.Mesh(handGeo, m); h.position.y = -0.44; h.castShadow = true; p.add(h);
      const st = new THREE.Mesh(geo.stud, m); st.rotation.z = s * Math.PI / 2; st.position.set(s * 0.12, -0.2, 0); st.scale.setScalar(1.2); p.add(st);
      const hand = new THREE.Group(); hand.position.y = -0.46; p.add(hand);
      p.userData.hand = hand;
      (this.kind === 'pico' ? this.body : this.head).add(p);
      if (this.kind === 'tenon') p.position.y -= 0.38;
      return p;
    });
    if (kind === 'tenon') {
      this.addMagnifier();
      this.addBentArm(m);
    }
    this.blob = blobShadow(0.8); this.blob.position.y = 0.012; this.root.add(this.blob);
    // emote strokes (comic emanata)
    this.strokes = new THREE.Group(); this.strokes.position.y = this.height + 0.35; this.root.add(this.strokes);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(strokeGeo, strokeMat); const a = (i - 1) * 0.55;
      s.position.set(Math.sin(a) * 0.45, Math.cos(a) * 0.32, 0); s.rotation.z = -a; s.scale.setScalar(0.001);
      this.strokes.add(s);
    }
    // Pose: everything beats can tween. Fidgets and walk cycles add on top.
    this.pose = { armLx: 0, armLz: 0.12, armRx: 0, armRz: -0.12, lean: 0, leanX: 0, squash: 1, eye: 1, brow: 0, sit: 0, point: 0, peek: 0, scale: 1, mag: 0, glee: 0, palm: 0 };
    this.look = null; this.pointAt = V(); this.faceYaw = 0; this.walking = 0; this.walkPhase = 0;
    this.fidget = null; this.nextFidget = clock.t + rand(1.5, 3);
    this.blinkAt = clock.t + rand(1, 3);
    this.headYaw = 0; this.headPitch = 0; this.busy = 0;
    if (baby) this.addBabyFace();
    const cssKind = baby ? 'baby' : kind;
    this.bubble = document.createElement('div'); this.bubble.className = `bubble ${cssKind}`;
    document.getElementById('bubbles').appendChild(this.bubble);
    this.tag = document.createElement('div'); this.tag.className = `tag ${cssKind}`;
    document.getElementById('bubbles').appendChild(this.tag);
    this.mark = document.createElement('div'); this.mark.className = `mark ${cssKind}`;
    document.getElementById('bubbles').appendChild(this.mark);
    this.root.scale.setScalar(baby ? .74 : 1.2);
    this.root.visible = false;
    scene.add(this.root);
    toys.push(this);
  }
  addBabyFace() {
    this.head.scale.set(1.2, 1.18, 1.12);
    this.head.position.y = .75;
    for (const eye of this.eyes.children) eye.scale.set(1.65, 1.25, .48);
    this.eyes.position.y = .30;
    const cheek = new THREE.SphereGeometry(.07, 16, 12);
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(cheek, plastic('#e6a5ab'));
      blush.scale.set(1.15, .58, .3);
      blush.position.set(side * .33, .18, .50);
      this.head.add(blush);
    }
    const shield = new THREE.Mesh(rbox(.29, .15, .10, .045), plastic('#e8f3ff'));
    shield.position.set(0, .13, .54);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.073, .024, 12, 24), plastic('#226abd'));
    ring.position.set(0, .072, .61);
    this.head.add(shield, ring);
  }
  addStuds(parent, m, top, size) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const s = new THREE.Mesh(geo.stud, m); s.position.set(x * STUD / 2 * (size / 1), top, z * STUD / 2); s.castShadow = true; parent.add(s);
    }
  }
  addEyes(parent, y, z, gap) {
    const g = new THREE.Group(); g.position.set(0, y, z + 0.005); parent.add(g);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.x = s * gap / 1.1 * 0.95; e.scale.z = 0.35; g.add(e);
      const gl = new THREE.Mesh(glintGeo, glintMat); gl.position.set(-0.018, 0.05, 0.03); e.add(gl);
    }
    return g;
  }
  addBentArm(material) {
    const rig = new THREE.Group();
    rig.position.copy(this.arms[1].position);
    const link = new THREE.CylinderGeometry(.105, .105, 1, 16);
    const upper = new THREE.Mesh(link, material);
    const lower = new THREE.Mesh(link, material);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(.112, 16, 12), material);
    const palm = new THREE.Mesh(rbox(.32, .24, .19, .07), material);
    rig.add(upper, lower, elbow, palm);
    rig.visible = false;
    this.head.add(rig);
    this.bentArm = { rig, upper, lower, elbow, palm };
  }
  updateBentArm(k) {
    const { rig, upper, lower, elbow, palm } = this.bentArm;
    rig.visible = k > .001;
    this.arms[1].visible = !rig.visible && !this.peeking;
    if (!rig.visible) return;
    const arc = Math.sin(k * Math.PI);
    elbow.position.set(.20 * k, -.21 + .27 * k, .61 * k + .16 * arc);
    palm.position.set(-.45 * k, -.44 + .86 * k, .62 * k + .32 * arc);
    palm.rotation.z = .4 * k;
    upper.position.copy(elbow.position).multiplyScalar(.5);
    upper.scale.y = elbow.position.length();
    upper.quaternion.setFromUnitVectors(DOWN, tmp.copy(elbow.position).normalize());
    lower.position.copy(elbow.position).lerp(palm.position, .5);
    tmp.subVectors(palm.position, elbow.position);
    lower.scale.y = tmp.length();
    lower.quaternion.setFromUnitVectors(DOWN, tmp.normalize());
  }
  async facepalm() {
    this.fidget = null;
    await tw(this.pose, { palm: 1, eye: .28, leanX: .15, lean: -.08 }, { dur: .65, ease: 'inOut3' });
  }
  addMagnifier() {
    // The lens sits in front of the left eye (head space); the hand reaches for its handle.
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.042, 12, 36), plastic(C.ink));
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.2, 36), new THREE.MeshPhysicalMaterial({ color: '#dff1f7', transparent: true, opacity: 0.26, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.z = 0.004;
    const handle = new THREE.Mesh(rbox(0.085, 0.4, 0.085, 0.035), plastic(C.ink));
    handle.position.set(0.12, -0.39, 0); handle.rotation.z = 0.32;
    g.add(ring, glass, handle);
    g.position.set(0.175, 0.86, 0.72);
    g.scale.setScalar(0.001);
    this.head.add(g);
    this.magnifier = g;
    this.magGrip = new THREE.Object3D(); this.magGrip.position.set(0.2, -0.56, 0); g.add(this.magGrip);
  }

  // ---------- placement ----------
  get pos() { return this.root.position; }
  place(x, z, yaw = 0) { this.root.visible = true; this.root.position.set(x, PLATE_TOP, z); this.root.rotation.y = yaw; this.faceYaw = yaw; return this; }
  show(v = true) { this.root.visible = v; this.tag.classList.toggle('hide', !v); return this; }
  lookAt(p) { this.look = p ? (p.isVector3 ? p.clone() : p) : null; }
  face(yaw, dur = 0.4) { const o = { y: this.root.rotation.y }; let d = yaw - o.y; d = Math.atan2(Math.sin(d), Math.cos(d)); return tw(this.root.rotation, { y: o.y + d }, { dur, ease: 'out3' }); }
  faceCamera(dur = 0.4) { tmp.copy(camera.position).sub(this.root.position); return this.face(Math.atan2(tmp.x, tmp.z), dur); }
  facePoint(p, dur = 0.4) { tmp.copy(p).sub(this.root.position); return this.face(Math.atan2(tmp.x, tmp.z), dur); }

  // ---------- actions (all awaitable, all fast-forwardable) ----------
  async walkTo(x, z, { speed = 3.2, face = 'camera', run = false, onUpdate } = {}) {
    this.root.visible = true;
    const to = V(x, PLATE_TOP, z);
    const dist = to.distanceTo(this.root.position);
    if (dist < 0.01) return;
    this.busy++;
    await this.facePoint(to, 0.2);
    this.walking = run ? 1.6 : 1;
    await tw(this.root.position, { x, z }, { dur: dist / (speed * (run ? 1.7 : 1)), ease: 'inOut2', onUpdate });
    this.walking = 0;
    this.busy--;
    if (face === 'camera') await this.faceCamera(0.35);
    else if (typeof face === 'number') await this.face(face, 0.35);
  }
  async jump(h = 0.9, dur = 0.55) {
    this.busy++;
    await tw(this.pose, { squash: 0.8 }, { dur: 0.1, ease: 'out2' });
    tw(this.pose, { squash: 1.12 }, { dur: 0.12 });
    await tw(this.hop.position, { y: h }, { dur: dur / 2, ease: 'out2' });
    tw(this.pose, { squash: 1 }, { dur: 0.2 });
    await tw(this.hop.position, { y: 0 }, { dur: dur / 2, ease: 'in2' });
    await tw(this.pose, { squash: 0.86 }, { dur: 0.07 });
    await tw(this.pose, { squash: 1 }, { dur: 0.25, ease: 'outBack' });
    this.busy--;
  }
  async hopTo(x, y, z, dur = 0.7) {
    this.busy++;
    await this.facePoint(V(x, 0, z), 0.15);
    const from = this.root.position.clone(); const st = { k: 0 };
    tw(this.pose, { squash: 0.85 }, { dur: 0.08 });
    await tw(st, { k: 1 }, { dur, ease: 'linear', onUpdate: () => {
      const k = st.k; this.root.position.set(from.x + (x - from.x) * k, from.y + (y - from.y) * k + Math.sin(k * Math.PI) * 1.4, from.z + (z - from.z) * k);
    } });
    await tw(this.pose, { squash: 0.86 }, { dur: 0.07 });
    await tw(this.pose, { squash: 1 }, { dur: 0.25, ease: 'outBack' });
    this.busy--;
  }
  async wave(times = 2) {
    this.busy++;
    await tw(this.pose, { armRz: -2.6, armRx: 0 }, { dur: 0.25, ease: 'out3' });
    for (let i = 0; i < times; i++) { await tw(this.pose, { armRz: -2.2 }, { dur: 0.16 }); await tw(this.pose, { armRz: -2.8 }, { dur: 0.16 }); }
    await tw(this.pose, { armRz: -0.12 }, { dur: 0.35 });
    this.busy--;
  }
  async cheer(jumps = 2) {
    this.busy++;
    tw(this.pose, { armLz: 2.5, armRz: -2.5, glee: 1 }, { dur: 0.2, ease: 'out3' });
    for (let i = 0; i < jumps; i++) await this.jump(0.7, 0.45);
    await tw(this.pose, { armLz: 0.12, armRz: -0.12, glee: 0 }, { dur: 0.4 });
    this.busy--;
  }
  async clap(times = 4) {
    this.busy++;
    const spread = { armLz: .56, armRz: -.56 };
    await tw(this.pose, { ...spread, armLx: -.95, armRx: -.95, glee: .55 }, { dur: .19 });
    for (let i = 0; i < times; i++) {
      await tw(this.pose, { armLz: 1.13, armRz: -1.13 }, { dur: .10, ease: 'in2' });
      await tw(this.pose, spread, { dur: .14, ease: 'out2' });
    }
    await tw(this.pose, { armLx: 0, armRx: 0, armLz: .12, armRz: -.12, glee: 0 }, { dur: .24 });
    this.busy--;
  }
  async shrug() {
    this.busy++;
    await tw(this.pose, { armLz: 0.9, armRz: -0.9, armLx: -0.5, armRx: -0.5, lean: 0.12 }, { dur: 0.25, ease: 'out3' });
    await wait(0.7);
    await tw(this.pose, { armLz: 0.12, armRz: -0.12, armLx: 0, armRx: 0, lean: 0 }, { dur: 0.35 });
    this.busy--;
  }
  async sad(on = true) { await tw(this.pose, on ? { leanX: 0.18, armLz: 0.02, armRz: -0.02, eye: 0.55, squash: 0.94 } : { leanX: 0, armLz: 0.12, armRz: -0.12, eye: 1, squash: 1 }, { dur: 0.5 }); }
  async sit(on = true) { await tw(this.pose, { sit: on ? 1 : 0 }, { dur: 0.5, ease: 'inOut3' }); }
  async push(on = true) { await tw(this.pose, on ? { armLx: -1.45, armRx: -1.45, armLz: 0.05, armRz: -0.05, leanX: 0.22 } : { armLx: 0, armRx: 0, armLz: 0.12, armRz: -0.12, leanX: 0 }, { dur: 0.35 }); }
  async point(target, hold = null) {
    this.pointAt.copy(target.isVector3 ? target : domPoint(target, this.root.position.clone().add(V(0, 1, 0))));
    this.look = this.pointAt.clone();
    await tw(this.pose, { point: 1 }, { dur: 0.35, ease: 'outBack' });
    if (hold) { await wait(hold); await this.unpoint(); }
  }
  async unpoint() { await tw(this.pose, { point: 0 }, { dur: 0.35 }); }
  async magnify(on = true) {
    if (!this.magnifier) return;
    await tw(this.pose, on ? { mag: 1 } : { mag: 0 }, { dur: 0.45, ease: on ? 'outBack' : 'inOut3' });
  }
  async inspect(p, hold = 1.2) {
    this.look = p.clone(); await this.magnify(true); await tw(this.pose, { leanX: 0.2 }, { dur: 0.4 }); await wait(hold);
    await tw(this.pose, { leanX: 0 }, { dur: 0.3 });
  }
  async brows(v, dur = 0.3) { await tw(this.pose, { brow: v }, { dur }); }
  async emote(kind = '!', dur = 1.1) {
    if (isFast()) return;
    if (kind === '!') {
      this.strokes.children.forEach((s, i) => { s.scale.setScalar(0.001); tw(s.scale, { x: 1, y: 1, z: 1 }, { dur: 0.25, delay: i * 0.05, ease: 'outBack' }); });
      await wait(dur);
      this.strokes.children.forEach((s) => tw(s.scale, { x: 0.001, y: 0.001, z: 0.001 }, { dur: 0.2 }));
    } else {
      this.mark.textContent = kind; this.mark.classList.add('on');
      await wait(dur); this.mark.classList.remove('on');
    }
  }
  say(text, hold = 0) {
    this.bubble.innerHTML = text;
    this.bubble.classList.remove('on'); void this.bubble.offsetWidth; this.bubble.classList.add('on');
    clearTimeout(this._sayT);
    if (hold > 0 && !isFast()) this._sayT = setTimeout(() => this.bubble.classList.remove('on'), hold * 1000);
    if (isFast()) this.bubble.classList.add('instant');
    else this.bubble.classList.remove('instant');
  }
  hush() { this.bubble.classList.remove('on'); clearTimeout(this._sayT); }
  setTag(html) { this.tag.innerHTML = html || ''; this.tag.classList.toggle('on', !!html); }
  async grow(s = 1, dur = 0.5) { await tw(this.pose, { scale: s }, { dur, ease: 'outBack' }); }
  headOnly(on) {
    for (const part of [...this.legs, ...this.arms, this.blob]) part.visible = !on;
    this.peeking = on;
  }
  reset() {
    if (this.peeking) this.headOnly(false);
    this.groundY = null;
    Object.assign(this.pose, { armLx: 0, armLz: 0.12, armRx: 0, armRz: -0.12, lean: 0, leanX: 0, squash: 1, eye: 1, brow: 0, sit: 0, point: 0, peek: 0, scale: 1, mag: 0, glee: 0, palm: 0 });
    this.hop.position.y = 0; this.walking = 0; this.look = null; this.hush(); this.setTag(''); this.mark.classList.remove('on');
    this.strokes.children.forEach((s) => s.scale.setScalar(0.001));
  }

  // ---------- per-frame ----------
  update(dt, other, view = camera) {
    const t = clock.t, P = this.pose;
    if (!this.root.visible) { this.bubble.style.opacity = 0; return; }
    // idle fidgets keep the toys alive between scripted actions
    if (!this.fidget && !this.busy && !this.walking && P.point < 0.05 && P.sit < 0.05 && P.palm < .001 && t > this.nextFidget) {
      const opts = ['look', 'look', 'hop', 'sway', 'glance', 'tap', 'peek', this.kind === 'tenon' ? 'brow' : 'wiggle'];
      this.fidget = { kind: pick(opts), t0: t, dur: rand(0.9, 1.6), at: V(rand(-6, 6), rand(0.5, 3), rand(-2, 6)).add(this.root.position) };
      this.nextFidget = t + rand(2.2, 4.8);
    }
    let fx = { armL: 0, armR: 0, lean: 0, hop: 0, yaw: 0, brow: 0, leg: 0, peek: 0 };
    let fLook = null;
    if (this.fidget) {
      const f = this.fidget; const k = (t - f.t0) / f.dur; const s = Math.sin(Math.min(1, k) * Math.PI);
      if (k >= 1 || this.busy || this.walking) this.fidget = null;
      else if (f.kind === 'look') fLook = f.at;
      else if (f.kind === 'glance' && other?.root.visible) fLook = other.root.position.clone().add(V(0, 1.2, 0));
      else if (f.kind === 'hop') fx.hop = Math.max(0, Math.sin(k * Math.PI * 2)) * 0.18;
      else if (f.kind === 'sway') fx.lean = Math.sin(k * Math.PI * 2) * 0.12;
      else if (f.kind === 'tap') fx.leg = Math.max(0, Math.sin(k * Math.PI * 6)) * 0.35;
      else if (f.kind === 'peek') fx.peek = s;
      else if (f.kind === 'brow') fx.brow = s;
      else if (f.kind === 'wiggle') { fx.armL = Math.sin(k * Math.PI * 6) * 0.35 * s; fx.armR = -fx.armL; }
    }
    // walk cycle
    if (this.walking) this.walkPhase += dt * 11 * this.walking; else this.walkPhase = damp(this.walkPhase, Math.round(this.walkPhase / Math.PI) * Math.PI, 8, dt);
    const ws = this.walking ? Math.sin(this.walkPhase) : 0;
    const bob = this.walking ? Math.abs(Math.sin(this.walkPhase)) * 0.09 : Math.sin(t * 2.3 + this.phase) * 0.018;
    this.body.position.y = bob + fx.hop - P.sit * 0.3;
    const breathe = 1 + Math.sin(t * 2.3 + this.phase) * 0.012;
    const sc = P.scale;
    this.body.scale.set(sc * (2 - P.squash) ** 0.5, sc * P.squash * breathe, sc * (2 - P.squash) ** 0.5);
    this.body.rotation.z = P.lean + fx.lean + (this.walking ? Math.sin(this.walkPhase) * 0.05 : 0);
    this.body.rotation.x = P.leanX + fx.peek * 0.18 + (this.walking ? 0.08 : 0);
    // legs
    this.legs[0].rotation.x = ws * 0.7 - P.sit * 1.45;
    this.legs[1].rotation.x = -ws * 0.7 - P.sit * 1.45 - fx.leg;
    if (this.groundY !== null) {
      // Keep the lowest sole on the opening frame edge throughout the stride.
      this.body.updateWorldMatrix(true, true);
      footBounds.makeEmpty();
      for (const leg of this.legs) footBounds.expandByObject(leg, true);
      this.pos.y += this.groundY - footBounds.min.y;
    }
    // look target → head yaw/pitch in local space
    const lookP = this.look || fLook || camera.position;
    tmp.copy(lookP); this.root.worldToLocal(tmp);
    const hy = clamp(Math.atan2(tmp.x, tmp.z), -0.9, 0.9);
    const hp = clamp(-Math.atan2(tmp.y - this.height, Math.hypot(tmp.x, tmp.z)), -0.45, 0.35);
    this.headYaw = damp(this.headYaw, hy, 6, dt); this.headPitch = damp(this.headPitch, hp, 6, dt);
    const headW = this.kind === 'pico' ? 1 : 0.45;
    this.head.rotation.y = this.headYaw * headW;
    this.head.rotation.x = this.headPitch * headW * 0.6;
    this.head.rotation.z = Math.sin(t * 1.3 + this.phase) * 0.03 + (P.glee ? Math.sin(t * 14) * 0.08 * P.glee : 0);
    // eyes: gaze + blink
    if (t > this.blinkAt) { this.blinkT = t; this.blinkAt = t + rand(1.8, 4.5); }
    const bk = this.blinkT && t - this.blinkT < 0.13 ? 0.12 : 1;
    this.eyes.scale.y = damp(this.eyes.scale.y, P.eye * bk * (1 - P.glee * 0.45), 30, dt);
    this.eyes.position.x = damp(this.eyes.position.x, clamp(this.headYaw * 0.06, -0.06, 0.06), 8, dt);
    if (this.brow) {
      const b = P.brow + fx.brow * 0.6;
      this.brow.children.forEach((c) => { c.rotation.z = c.userData.s * (b * 0.35); c.position.y = -b * 0.03 * (c.userData.s > 0 ? 1 : -0.6); });
    }
    // arms: pose euler, then optional pointing blend
    const swing = ws * 0.55;
    if (this.carrying) {
      this.arms[0].rotation.set(-1.48, 0, -.14);
      this.arms[1].rotation.set(-1.48, 0, .14);
    } else {
      this.arms[0].rotation.set(P.armLx + swing, 0, P.armLz + fx.armL);
      this.arms[1].rotation.set(P.armRx - swing, 0, P.armRz + fx.armR);
    }
    if (P.point > 0.001) {
      const arm = this.arms[1];
      arm.parent.updateMatrixWorld(true);
      tmp.copy(this.pointAt); arm.parent.worldToLocal(tmp); tmp.sub(arm.position).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(DOWN, tmp);
      arm.quaternion.slerp(q, P.point);
    }
    this.arms[1].scale.y = 1;
    if (this.magnifier) {
      const m = Math.max(0.001, P.mag);
      this.magnifier.scale.setScalar(m);
      // the eye behind the lens looks bigger
      const eye = this.eyes.children[1]; eye.scale.set(1 + 0.55 * P.mag, 1 + 0.55 * P.mag, 0.35);
      if (P.mag > 0.001) {
        const arm = this.arms[1];
        arm.parent.updateMatrixWorld(true);
        this.magGrip.getWorldPosition(tmp); arm.parent.worldToLocal(tmp); tmp.sub(arm.position);
        const len = tmp.length(); tmp.normalize();
        arm.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(DOWN, tmp), P.mag);
        arm.scale.y = 1 + (Math.max(1, len / 0.48) - 1) * P.mag;
      }
    }
    if (this.bentArm) this.updateBentArm(P.palm);
    // DOM: bubble, tag and mark follow the head
    if (view.isOrthographicCamera || this.isBaby) this.head.localToWorld(tmp.set(0, this.kind === 'pico' ? .76 : 1.32, 0));
    else this.root.localToWorld(tmp.set(0, this.height + .55, 0));
    const s = screenPos(tmp, view);
    const bw = this.bubble.offsetWidth || 200, bh = this.bubble.offsetHeight || 60;
    const bx = clamp(s.x, bw / 2 + 24, window.innerWidth - bw / 2 - 24), by = clamp(s.y - bh - (view.isOrthographicCamera ? innerHeight * .018 : 18), 16, window.innerHeight - bh - 16);
    this.bubble.style.translate = `${bx - bw / 2}px ${by}px`;
    this.bubble.style.setProperty('--tail', `${clamp(s.x - bx + bw / 2, 24, bw - 24)}px`);
    this.bubble.style.opacity = '';
    this.mark.style.transform = `translate(${s.x - 20}px, ${s.y - 90}px)`;
    tmp.set(0, -0.1, 0.4); this.root.localToWorld(tmp);
    const f = screenPos(tmp, view);
    this.tag.style.transform = `translate(${f.x}px, ${f.y + 14}px) translateX(-50%)`;
  }
}

export function makeToys() {
  const pico = new Toy({ name: 'Pico', kind: 'pico', color: C.yellow });
  const tenon = new Toy({ name: 'Tenon', kind: 'tenon', color: C.brick });
  const baby = new Toy({ name: 'Petit Pico', kind: 'pico', color: '#4099ed', baby: true });
  return { pico, tenon, baby };
}
