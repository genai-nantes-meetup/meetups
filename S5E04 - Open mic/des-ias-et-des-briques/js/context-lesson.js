import * as THREE from 'three';
import { url } from './assets.js';
import { isFast, run, seeded, tw, wait } from './core.js';
import { C, camera, makeBaseplate, makeBrick, plastic, PLATE_TOP, rbox, textTexture } from './world.js';

const examples = [
  ['Seau', '2', 'skill-seau.webp'],
  ['Buggy', '21', 'skill-buggy.webp'],
  ['Tracteur', '31', 'skill-tracteur.webp'],
  ['Maquette de maison', '6 481', 'maquette-maison.webp'],
];

const hypotheses = [
  'Se concentrer sur des skills',
  'Optimiser sémantiquement les tokens',
  'Travailler sur l’orchestration',
];

export function contextPage(beat) {
  return `<article class="context-lesson" data-b="${beat}" data-u="${beat + 1}">
    <h2>Petit modèle, petit contexte</h2>
    <p>En juillet, la consigne et la maquette à générer se partagent <strong>6 144 tokens</strong>.</p>
    <div class="context-examples">${examples.map(([name, count, file], index) => `<figure${index === examples.length - 1 ? ' class="over-context"' : ''}>
      <img src="${url('assets/img/' + file)}" alt="">
      <figcaption><strong>${count} pièces</strong><span>${name}</span>${index === examples.length - 1 ? '<em>Dépasse la fenêtre en LDraw</em>' : ''}</figcaption>
    </figure>`).join('')}</div>
    <aside hidden>Nombre de pièces du seau, du buggy et du tracteur dans tools/skill-models.ldr. Pour la maison, quantité déclarée par Studio. Configuration de l’essai de juillet, finetune/remote/train.py au commit e70fe3d5b.</aside>
  </article>`;
}

export function hypothesesPage(beat) {
  return `<article class="classroom-synopsis" data-b="${beat}" data-u="${beat + 1}">
    <h2>Trois hypothèses</h2><ol>${hypotheses.map(line => `<li>${line}</li>`).join('')}</ol>
  </article>`;
}

const boardZ = -2.1;
const writingZ = boardZ + .16;
const teacherZ = -1.05;
const left = -4.94;
const rowWidth = 9.88;
const yRows = [3.57, 2.68, 1.79];
const textWidth = 1536;

function makeBoard() {
  const group = new THREE.Group();
  const wood = plastic('#916745', { roughness: .7 });
  const green = plastic('#253e34', { roughness: .94, envMapIntensity: .18 });
  const chalk = plastic(C.paper, { roughness: .85 });
  const textSurfaces = [];
  const metrics = document.createElement('canvas').getContext('2d');

  function box(w, h, d, material, x, y, z) {
    const mesh = new THREE.Mesh(rbox(w, h, d, .06), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  }

  function lettering(text, y, color, size) {
    metrics.font = `700 ${size}px Manrope, sans-serif`;
    const fittedSize = Math.min(size, Math.floor(size * (textWidth - 115) / metrics.measureText(text).width));
    const texture = textTexture(text, { w: textWidth, h: 128, size: fittedSize, color, align: 'left' });
    const context = texture.image.getContext('2d');
    const fraction = (40 + context.measureText(text).width + 5) / textWidth;
    const geometry = new THREE.PlaneGeometry(1, .85).translate(.5, 0, 0);
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(left, y, writingZ);
    group.add(mesh);
    textSurfaces.push(mesh);
    const reveal = progress => {
      mesh.visible = progress > 0;
      mesh.scale.x = rowWidth * fraction * progress;
      texture.repeat.x = fraction * progress;
    };
    return { y, width: rowWidth * fraction, reveal };
  }

  box(10.5, 4.43, .24, wood, 0, 3.08, boardZ);
  box(10.18, 4.13, .04, green, 0, 3.08, boardZ + .13);
  box(10.46, .16, .43, wood, 0, .95, boardZ + .15);
  for (const side of [-1, 1]) {
    box(.3, 1.02, .3, wood, side * 4.55, .62, boardZ);
    box(.7, .16, 1.1, wood, side * 4.55, .2, boardZ + .12);
  }
  lettering('Trois hypothèses', 4.56, '#ffdb99', 104).reveal(1);
  const rows = hypotheses.map((line, i) => lettering(`${i + 1}.  ${line}`, yRows[i], '#faf6ea', 74));
  const chalkTip = box(.12, .082, .11, chalk, left, 0, writingZ + .04);
  chalkTip.rotation.z = -.28;
  chalkTip.visible = false;
  const holderGeometry = new THREE.CylinderGeometry(.031, .031, 1, 12);
  const chalkHolder = new THREE.Mesh(holderGeometry, plastic('#d4a773'));
  chalkHolder.visible = false;
  group.add(chalkHolder);
  return {
    group, rows, chalkTip, chalkHolder,
    dispose() {
      holderGeometry.dispose();
      for (const { geometry, material } of textSurfaces) {
        geometry.dispose();
        material.map.dispose();
        material.dispose();
      }
    },
  };
}

// Suction: the sets of « Un plus gros dataset » fall apart and every part is pulled,
// faster and faster, towards Petit Pico. He swallows the first ones, then saturates
// and the rest piles up on him until he disappears.
const SINK = { x: -.9, z: .85 };
const SWAP = 2.2;          // the page changes while the parts are still flying
const LAUNCH = [.3, 4.6];  // first launch, span of the launches
const FLIGHT = [2.0, .45]; // flight time of the first and of the last parts
const PILE = { r: 1.38, h: 1.95, max: 260 };
const TENON_IN = 4.4;

const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

function fadeOut(node) {
  if (!node || isFast()) return;
  node.classList.add('fading');
  setTimeout(() => node.classList.remove('fading'), 650);
}

export function createContextLesson(S, { pico, tenon, baby, shot, toyPlace, toyTo }) {
  const group = new THREE.Group();
  group.visible = false;
  S.root.add(group);
  const platform = makeBaseplate(29, 14);
  group.add(platform);
  const board = makeBoard();
  group.add(board.group);
  const footboard = makeBrick({ sx: 21, sz: 2, plates: 3, color: '#bda789' });
  footboard.position.set(-.35, PLATE_TOP, teacherZ);
  board.group.add(footboard);
  const debris = new THREE.Group();
  debris.visible = false;
  S.root.add(debris);

  const at = (x, y, z) => S.root.localToWorld(new THREE.Vector3(x, y, z));
  const hand = new THREE.Vector3();
  const chalkAxis = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const pages = () => document.getElementById('s-finetune');
  let flying = [];
  let handoff = false;

  function lessonShot(dur) {
    const distance = Math.max(23.2, 30 / camera.aspect);
    const targetY = distance * (camera.aspect < 1 ? .164 : .163);
    return shot(S.si, [.62, targetY + 5.2, distance], [0, targetY, 0], dur);
  }

  function classroomShot(dur) {
    const distance = Math.max(19.6, 27.6 / camera.aspect);
    const targetY = camera.aspect < 1 ? distance * .054 : 2.65;
    return shot(S.si, [.65, targetY + 4.2, distance], [0, targetY, -.22], dur);
  }

  // Trajectories are pure functions of time, so a click jumps straight to the final pile.
  function plan(parts) {
    const r = seeded(11);
    const sink = new THREE.Vector3(SINK.x, PLATE_TOP + .62, SINK.z + .28);
    const box = new THREE.Box3();
    const size = new THREE.Vector3();
    // Every set comes apart from the top, all at the same time, with a little disorder.
    const byHeight = parts.map(obj => ({ obj, set: obj.userData.set, y: obj.getWorldPosition(new THREE.Vector3()).y, key: r() }));
    byHeight.sort((a, b) => b.y - a.y);
    const sets = new Map();
    for (const item of byHeight) sets.set(item.set, [...(sets.get(item.set) ?? []), item]);
    for (const list of sets.values()) list.forEach((item, i) => { item.key = i / list.length * .75 + item.key * .25; });
    byHeight.sort((a, b) => a.key - b.key);

    const n = byHeight.length;
    const stuck = Math.min(PILE.max, Math.floor(n * .55));
    const pieces = byHeight.map(({ obj }, i) => {
      const progress = i / Math.max(1, n - 1);
      const launch = LAUNCH[0] + LAUNCH[1] * progress;
      const dur = THREE.MathUtils.lerp(FLIGHT[0], FLIGHT[1], progress);
      box.setFromObject(obj).getSize(size);
      const extent = Math.max(.05, size.x, size.y, size.z);
      const axis = new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize();
      return {
        obj, launch, dur, extent, axis,
        p0: obj.position.clone(), q0: obj.quaternion.clone(), s0: obj.scale.clone(),
        spin: (2 + r() * 5) * (r() < .5 ? -1 : 1),
        swirl: (1.7 + r() * 1.2) * (r() < .5 ? -1 : 1),
        lift: .5 + r() * 1.5,
        phase: r() * 6,
        target: sink, stuck: false,
      };
    });
    // The latest arrivals no longer fit: they build a mound from the feet up.
    for (let j = 0; j < stuck; j++) {
      const piece = pieces[n - stuck + j];
      const u = (j + .5) / stuck;
      const y = PILE.h * (1 - Math.sqrt(1 - u));
      const radius = PILE.r * Math.pow(1 - y / PILE.h, .6) * (.88 + r() * .2);
      const angle = j * 2.39996 + r() * .3;
      piece.stuck = true;
      piece.target = new THREE.Vector3(SINK.x + Math.sin(angle) * radius, PLATE_TOP + .06 + y, SINK.z + Math.cos(angle) * radius);
      piece.qEnd = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3));
      piece.grow = THREE.MathUtils.clamp(.46 / piece.extent, .3, 2.4);
    }
    for (const piece of pieces) {
      piece.arrive = piece.launch + piece.dur;
      piece.r0 = piece.p0.clone().sub(piece.target);
    }
    const swallowed = pieces.filter(p => !p.stuck).map(p => p.arrive);
    const saturation = pieces.find(p => p.stuck)?.arrive ?? Infinity;
    const end = Math.max(...pieces.map(p => p.arrive), SWAP + .1);
    return { pieces, swallowed, saturation, end };
  }

  const q = new THREE.Quaternion();
  const rel = new THREE.Vector3();
  function fly(piece, t) {
    const { obj, p0, q0, s0 } = piece;
    const s = (t - piece.launch) / piece.dur;
    if (s <= 0) {
      // A short rattle before the part lets go.
      const pre = smooth((t - piece.launch + .45) / .45);
      obj.position.copy(p0);
      obj.position.y += Math.abs(Math.sin(t * 38 + piece.phase)) * .045 * pre;
      obj.quaternion.copy(q0);
      obj.visible = true;
      return;
    }
    const k = Math.min(1, s);
    const e = k * k;
    rel.copy(piece.r0).multiplyScalar(1 - e).applyAxisAngle(up, piece.swirl * e);
    obj.position.copy(piece.target).add(rel);
    obj.position.y += piece.lift * Math.sin(Math.PI * k) * (1 - k * .4);
    obj.quaternion.copy(q0).multiply(q.setFromAxisAngle(piece.axis, piece.spin * e));
    if (piece.stuck) {
      obj.quaternion.slerp(piece.qEnd, smooth((k - .55) / .45));
      obj.scale.copy(s0).multiplyScalar(THREE.MathUtils.lerp(1, piece.grow, smooth(k)));
      obj.visible = true;
    } else {
      obj.scale.copy(s0).multiplyScalar(Math.max(.001, 1 - smooth((k - .62) / .38)));
      obj.visible = k < 1;
    }
  }

  function placeBaby() {
    baby.reset();
    toyPlace(baby, S.si, SINK.x, SINK.z, .05);
    baby.lookAt(null);
  }

  // Petit Pico inhales, swells with every gulp, then strains when it no longer fits.
  function breathe(plan, t) {
    let eaten = 0, last = -Infinity;
    for (const a of plan.swallowed) { if (a > t) break; eaten++; last = a; }
    const full = plan.swallowed.length ? eaten / plan.swallowed.length : 1;
    const gulp = Math.exp(-(t - last) * 13);
    const strain = smooth((t - plan.saturation + .5) / .6);
    const P = baby.pose;
    P.scale = 1 + .24 * full;
    P.squash = 1 - .08 * gulp + .05 * strain;
    P.leanX = -.12 * (1 - strain) + .05 * strain;
    P.lean = Math.sin(t * 41) * .06 * strain;
    P.armLx = P.armRx = -1.25 * (1 - strain) - .4 * strain;
    P.armLz = .12 + 1.05 * strain;
    P.armRz = -.12 - 1.05 * strain;
    P.eye = 1.2 - .5 * strain;
    P.glee = .35 * gulp * (1 - strain);
  }

  async function start() {
    const section = pages();
    const callout = section.querySelector('.dataset-callout');
    const page = section.querySelector('.context-lesson');
    // The cascade stays on screen while it comes apart.
    if (!isFast()) {
      callout.classList.add('on');
      page.classList.remove('on');
    }
    board.group.visible = false;
    baby.root.visible = false;
    await S.dataset.ensure();
    debris.visible = true;
    const parts = S.dataset.takePieces(debris);
    const suction = plan(parts);
    flying = suction.pieces;
    const sink = at(SINK.x, 1, SINK.z);

    for (const toy of [pico, tenon]) {
      if (!toy.root.visible) continue;
      toy.hush();
      toy.lookAt(sink);
      tw(toy.pose, { sit: 0, eye: 1.3, leanX: -.08, armLz: .5, armRz: -.5, brow: .7 }, { dur: .35, ease: 'outBack' });
    }

    let swapped = false;
    const swap = () => {
      if (swapped) return;
      swapped = true;
      fadeOut(callout);
      callout.classList.remove('on');
      page.classList.add('on');
      for (const toy of [pico, tenon]) { toy.reset(); toy.root.visible = false; }
      S.dataset.group.visible = false;
      S.plate.visible = false;
      group.visible = true;
      placeBaby();
      baby.busy++;
      lessonShot(1.35);
    };

    await Promise.all([
      run(suction.end, k => {
        const t = k * suction.end;
        if (t >= SWAP) swap();
        for (const piece of suction.pieces) fly(piece, t);
        if (swapped) breathe(suction, t);
      }),
      (async () => { await wait(SWAP); swap(); })(),
      (async () => {
        await wait(TENON_IN);
        tenon.reset();
        toyPlace(tenon, S.si, 13, 3.1, -Math.PI / 2);
        tenon.lookAt(at(SINK.x, 1.6, SINK.z));
        await toyTo(tenon, S.si, 2.5, 3.1, { speed: 4.4, face: 'none' });
        await Promise.all([
          tenon.face(-.95, .35),
          tw(tenon.pose, { palm: .57, brow: .36, leanX: .09 }, { dur: .55 }),
        ]);
        await wait(.3);
        tenon.say('Hmmm, ça rentre pas…');
      })(),
    ]);
    swap();
    baby.busy = Math.max(0, baby.busy - 1);
  }

  // The click: Rémi has his idea, the mound bursts, the board drops in and the class sits down.
  async function idea() {
    fadeOut(pages().querySelector('.context-lesson'));
    baby.hush();
    tenon.hush();
    const mound = flying.filter(p => p.stuck);
    const r = seeded(5);
    for (const piece of mound) {
      const out = piece.obj.position.clone().sub(new THREE.Vector3(SINK.x, 0, SINK.z)).setY(0);
      if (out.lengthSq() < 1e-4) out.set(r() - .5, 0, r() - .5);
      out.normalize().multiplyScalar(2.5 + r() * 4.5);
      piece.v = out.setY(3.5 + r() * 5);
      piece.from = piece.obj.position.clone();
      piece.size = piece.obj.scale.clone();
    }

    const burst = (async () => {
      await wait(.5);
      const P = baby.pose;
      Object.assign(P, { lean: 0, leanX: 0, armLx: 0, armRx: 0, glee: 0, eye: 1 });
      tw(P, { scale: 1, squash: 1, armLz: 2.4, armRz: -2.4 }, { dur: .3, ease: 'outBack' });
      const pop = run(1.05, k => {
        const t = k * 1.05;
        for (const piece of mound) {
          piece.obj.position.copy(piece.from).addScaledVector(piece.v, t);
          piece.obj.position.y -= 9.8 * t * t;
          piece.obj.rotateOnAxis(piece.axis, .2);
          piece.obj.scale.copy(piece.size).multiplyScalar(Math.max(.001, 1 - smooth((k - .45) / .55)));
          piece.obj.visible = k < 1;
        }
      });
      await baby.jump(.85, .5);
      await tw(P, { armLz: .12, armRz: -.12 }, { dur: .3 });
      await pop;
      debris.visible = false;
    })();

    const click = (async () => {
      tenon.lookAt(null);
      await Promise.all([
        tenon.faceCamera(.24),
        tw(tenon.pose, { palm: 0, brow: -.5, leanX: -.06 }, { dur: .22 }),
      ]);
      await Promise.all([tenon.jump(.33, .40), tenon.emote('!', .82)]);
    })();

    const room = (async () => {
      await wait(.75);
      for (const row of board.rows) row.reveal(0);
      board.group.visible = true;
      board.group.position.y = 9;
      classroomShot(1.8);
      await wait(.35);
      await tw(board.group.position, { y: 0 }, { dur: .85, ease: 'outBounce' });
    })();

    const teacher = (async () => {
      await Promise.all([click, room]);
      await toyTo(tenon, S.si, left - .44, teacherZ + 1.35, { speed: 6.5, run: true, face: 'none' });
      const step = at(left - .44, PLATE_TOP + .6, teacherZ);
      await tenon.hopTo(step.x, step.y, step.z, .55);
      await Promise.all([tenon.face(2.3, .3), tenon.grow(1.24, .35)]);
    })();

    const pupils = (async () => {
      await burst;
      baby.lookAt(at(0, 3.28, boardZ));
      await toyTo(baby, S.si, .65, 2.65, { speed: 3.6, face: -2.94 });
      await baby.sit(true);
    })();

    const latecomer = (async () => {
      await wait(1.1);
      pico.reset();
      toyPlace(pico, S.si, -14, 2.27, Math.PI / 2);
      pico.lookAt(at(0, 3.28, boardZ));
      await toyTo(pico, S.si, -2.1, 2.27, { speed: 6.2, run: true, face: 2.91 });
      await pico.sit(true);
    })();

    await Promise.all([burst, click, room, teacher, pupils, latecomer]);
    handoff = true;
  }

  async function write({ y, width, reveal }, index) {
    const target = at(left, y, writingZ);
    await toyTo(tenon, S.si, left - .44, teacherZ, { speed: 10, face: 2.3 });
    await tenon.point(target);
    await toyTo(tenon, S.si, left + width - .44, teacherZ, {
      speed: 6.35,
      face: 'none',
      onUpdate: progress => {
        const x = left + width * progress;
        const chalkY = y + .05 * Math.sin(progress * 31 * Math.PI);
        board.chalkTip.position.set(x, chalkY, writingZ + .04);
        target.copy(at(x, chalkY, writingZ));
        tenon.root.rotation.y = 2.3;
        tenon.pointAt.copy(target);
        tenon.look.copy(target);
        const grip = tenon.arms[1].userData.hand;
        board.group.worldToLocal(grip.getWorldPosition(hand));
        chalkAxis.subVectors(board.chalkTip.position, hand);
        board.chalkHolder.position.copy(hand).lerp(board.chalkTip.position, .5);
        board.chalkHolder.scale.y = chalkAxis.length();
        board.chalkHolder.quaternion.setFromUnitVectors(up, chalkAxis.normalize());
        board.chalkTip.visible = board.chalkHolder.visible = true;
        reveal(progress);
      },
    });
    board.chalkTip.visible = board.chalkHolder.visible = false;
    await tenon.unpoint();
    if (index < board.rows.length - 1) await wait(.12);
  }

  function arrangeClassroom() {
    for (const toy of [pico, tenon, baby]) toy.reset();
    classroomShot(0);
    S.plate.visible = false;
    S.dataset.group.visible = false;
    debris.visible = false;
    group.visible = true;
    board.group.visible = true;
    board.group.position.y = 0;
    for (const row of board.rows) row.reveal(0);
    toyPlace(tenon, S.si, left - .44, teacherZ, 2.3);
    tenon.root.position.y += .6;
    toyPlace(pico, S.si, -2.1, 2.27, 2.91);
    toyPlace(baby, S.si, .65, 2.65, -2.94);
    pico.lookAt(at(0, 3.28, boardZ));
    baby.lookAt(at(0, 3.28, boardZ));
  }

  async function teach() {
    // After the transition everyone is already in place.
    if (handoff) handoff = false;
    else {
      arrangeClassroom();
      await Promise.all([pico.sit(true), baby.sit(true), tenon.grow(1.24, .35)]);
    }
    for (const [index, row] of board.rows.entries()) await write(row, index);

    const landing = at(5.89, PLATE_TOP, .02);
    await tenon.hopTo(landing.x, landing.y, landing.z, .57);
    await Promise.all([tenon.faceCamera(.26), pico.face(1.30, .26), baby.face(1.14, .26)]);
    tenon.lookAt(null);
    pico.lookAt(at(5.89, 1.48, .02));
    baby.lookAt(at(5.89, 1.48, .02));
    await Promise.all([
      pico.clap(), baby.clap(),
      (async () => {
        await tw(tenon.pose, { leanX: .28, brow: -.32 }, { dur: .29 });
        await tw(tenon.pose, { leanX: -.12, armLz: -.29, armRz: .29, glee: .5 }, { dur: .48, ease: 'outBack' });
      })(),
    ]);
  }

  function hide() {
    debris.visible = false;
    handoff = false;
  }

  return { group, start, idea, teach, hide, dispose() { platform.userData.mat.dispose(); board.dispose(); } };
}
