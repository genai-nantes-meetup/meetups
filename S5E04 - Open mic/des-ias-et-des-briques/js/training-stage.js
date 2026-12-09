import * as THREE from 'three';
import { C, PLATE_TOP as PT, makeBaseplate, makeBrick, markShadow, plastic, rbox } from './world.js';
import { clamp, lerp } from './core.js';

const flatFan = new THREE.CylinderGeometry(.48, .48, .11, 32);
const fanHub = new THREE.CylinderGeometry(.135, .135, .14, 20);
const PICO_START = -2.92;
const BABY_X = -.28;
const TOY_DEPTH = .88;
export const finaleTiming = {
  pickupStart: 2.15,
  carryStart: 4.10,
  placeStart: 5.54,
  learnStart: 6.90,
  rebootStart: 8.95,
  buildStart: 10.35,
  end: 16.5,
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = progress => {
  const t = clamp(progress, 0, 1);
  return t * t * (3 - 2 * t);
};

function put(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function block(parent, color, [w, h, d], [x, y, z], bevel = .05) {
  const mesh = new THREE.Mesh(rbox(w, h, d, bevel), plastic(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return put(parent, mesh, x, y, z);
}

export function makeTrainingCap() {
  const cap = new THREE.Group();
  cap.position.y = .72;
  block(cap, '#233a32', [1.12, .11, 1.31], [0, .025, .12], .055);
  block(cap, '#dda63b', [1, .10, 1.02], [0, .12, -.025], .04);
  block(cap, '#31584a', [1, .27, 1.01], [0, .27, -.045], .13);
  return cap;
}

function brick(parent, color, [sx, sz, plates], [x, y, z]) {
  return put(parent, makeBrick({ sx, sz, plates, color }), x, y, z);
}

function makeGPU(parent) {
  const gpu = put(parent, new THREE.Group(), -7.43, PT + .36, -.47);
  gpu.rotation.y = .08;
  block(gpu, '#768177', [3.32, .41, 1.03], [0, -.205, 0], .08);
  const shroud = block(gpu, '#363c40', [3.16, 1.5, .78], [0, .89, 0], .12);
  block(gpu, '#222a26', [3.2, .19, .82], [0, .24, 0]);
  block(gpu, '#adb0a6', [.16, 1.64, .83], [-1.62, .87, 0]);
  block(gpu, '#bd914b', [1.14, .14, .13], [.64, .07, .2]);
  for (let i = 0; i < 11; i++) {
    block(gpu, '#bfc2b9', [.07, .043, .53], [-1.25 + i * .25, 1.66, 0], .01);
  }
  const leds = Array.from({ length: 7 }, (_, i) =>
    block(gpu, '#b0e598', [.26, .048, .045], [-1.13 + i * .37, 1.49, .412], .012));
  const boostTrim = block(gpu, '#ffc565', [3.13, .09, .83], [0, .33, 0]);
  boostTrim.visible = false;
  const rotors = [-.86, .86, 0].map(x => {
    const socket = put(gpu, new THREE.Group(), x, .91, .42);
    const disk = new THREE.Mesh(flatFan, plastic('#1f2627'));
    disk.rotation.x = Math.PI / 2;
    socket.add(disk);
    const rotor = put(socket, new THREE.Group(), 0, 0, .08);
    for (let angle = 0; angle < 7; angle++) {
      const blade = put(rotor, new THREE.Group(), 0, 0, 0);
      blade.rotation.z = angle * Math.PI * 2 / 7;
      block(blade, '#707b7a', [.14, .26, .039], [.052, .25, 0], .025).rotation.z = .38;
    }
    const hub = new THREE.Mesh(fanHub, plastic('#abb5a8'));
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    return { socket, rotor };
  });
  rotors[2].socket.visible = false;
  let boosted = false;
  return {
    inlet: gpu.localToWorld(V(.8, 1.49, .44)),
    boost() {
      boosted = true;
      shroud.material = plastic('#2c4840');
      boostTrim.visible = true;
      for (const led of leds) led.material = plastic('#fec76d', { emissive: '#ea8314', emissiveIntensity: .6 });
      rotors[0].socket.position.x = -1.04;
      rotors[1].socket.position.x = 1.04;
      rotors[2].socket.visible = true;
    },
    spin(dt, power, elapsed) {
      rotors.forEach(({ rotor }, i) => { rotor.rotation.z += dt * power * (boosted ? 28 : 8) * (i === 1 ? -1 : 1); });
      leds.forEach((led, i) => { led.visible = power > 0 && (boosted || (Math.floor(elapsed * 6) + i) % 7 < 4); });
    },
  };
}

function makeOutputModels(root) {
  const sand = '#e0c18a', blue = '#569bce', green = '#749c65';
  const plans = [
    [[sand, [2, 2, 3], [0, 0, 0]], [C.brick, [3, 3, 1], [0, .6, 0]], [C.brick, [2, 2, 1], [0, .8, 0]], [C.brick, [1, 1, 1], [0, 1, 0]]],
    [[blue, [1, 2, 3], [-.5, 0, 0]], [blue, [1, 2, 3], [.5, 0, 0]], [C.yellow, [4, 2, 1], [0, .6, 0]]],
    [['#976c50', [1, 1, 3], [0, 0, 0]], [green, [3, 3, 2], [0, .6, 0]], [green, [2, 2, 2], [0, 1, 0]], [green, [1, 1, 2], [0, 1.4, 0]]],
    [[blue, [2, 3, 1], [0, 0, 0]], [sand, [2, 2, 3], [0, .2, .25]], [blue, [2, 2, 3], [0, .8, .25]], [C.yellow, [1, 1, 2], [0, 1.4, .25]]],
  ];
  return plans.map((plan, i) => {
    const group = put(root, new THREE.Group(), 1.15 + i * 1.62, PT, .03);
    group.scale.setScalar(.82);
    group.rotation.y = -.14;
    const parts = plan.map(([color, size, position]) => ({ object: brick(group, color, size, position), height: position[1] }));
    group.visible = false;
    return { group, parts };
  });
}

export function makeTrainingStage(element, S, env) {
  const { pico, tenon, baby, toyPlace, shot, W } = env;
  const root = put(S.root, new THREE.Group(), 0, 0, 0);
  const plate = makeBaseplate(38, 7, '#d8d9c9');
  root.add(plate);
  S.plate.visible = false;
  const panels = S.panels.map(panel => ({ panel, visible: panel.visible }));
  panels.forEach(({ panel }) => { panel.visible = false; });
  shot(S.si, [2, 5, 18], [0, 1, 0], 0);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60);
  camera.position.copy(W(S.si, 0, 4.7, 18));
  camera.lookAt(W(S.si, 0, 1.41, 0));
  const verdict = element.querySelector('.training-verdict');
  const scenePosition = V(0, 0, 0);
  const gpu = makeGPU(root);
  const gpuInlet = new THREE.Vector2();
  const controls = put(root, new THREE.Group(), -1.98, PT, .42);
  brick(controls, '#879389', [2, 2, 3], [0, 0, 0]);
  brick(controls, '#415a50', [2, 2, 1], [0, .6, 0]);
  brick(controls, C.yellow, [1, 1, 1], [.23, .8, .23]);

  const test = put(root, new THREE.Group(), -4.83, PT, -.28);
  brick(test, '#658474', [4, 3, 1], [0, 0, 0]);
  brick(test, '#438fc0', [3, 2, 3], [0, .2, 0]);
  const sample = brick(test, '#edb446', [3, 2, 3], [0, .8, 0]);
  const outputs = makeOutputModels(root);

  const cap = makeTrainingCap();
  const capHome = controls.position.clone().add(V(.12, .99, .05));
  const capSeat = cap.position.clone();
  const capParts = cap.children.map(object => ({ object, height: object.position.y }));
  const grip = pico.arms[1].userData.hand;
  const gripPosition = V(0, 0, 0);
  const capTarget = V(0, 0, 0);
  const particles = Array.from({ length: 15 }, (_, i) => {
    const part = brick(root, [C.yellow, '#77aed0', '#fbd886'][i % 3], [1, 1, 1], [0, 0, 0]);
    part.visible = false;
    return part;
  });

  for (const toy of [pico, tenon, baby]) toy.reset();
  toyPlace(pico, S.si, PICO_START, TOY_DEPTH, .34);
  toyPlace(baby, S.si, BABY_X, TOY_DEPTH, -.25);
  toyPlace(tenon, S.si, 7.5, TOY_DEPTH, -.28);
  const workPoint = controls.localToWorld(V(.23, .97, .23));
  const samplePoint = test.localToWorld(V(0, 1.3, 0));
  const chartPoint = W(S.si, 6.86, 3.9, -.6);
  tenon.lookAt(samplePoint);
  baby.lookAt(samplePoint);
  pico.lookAt(workPoint);
  pico.pointAt.copy(workPoint);
  let rectKey, testMode;
  let testTime = 0;

  function fitCamera() {
    const { left, top, width, height } = element.getBoundingClientRect();
    if (!width || !height) return;
    const key = [left, top, width, height, innerWidth, innerHeight].join();
    if (key === rectKey) return;
    rectKey = key;
    const aspect = width / height;
    const w = Math.max(20.15, 3.55 * aspect), h = w / aspect;
    // Keep the platform at the same distance from the bottom edge in tall viewports.
    const floor = -1.775;
    Object.assign(camera, { left: -w / 2, right: w / 2, top: floor + h, bottom: floor });
    camera.setViewOffset(width, height, -left, -top, innerWidth, innerHeight);
    camera.updateMatrixWorld();
    document.body.style.setProperty('--training-window', `inset(${top}px ${innerWidth - left - width}px ${innerHeight - top - height}px ${left}px)`);
    scenePosition.copy(test.localToWorld(V(.15, 2.06, .08))).project(camera);
    verdict.style.left = `${(scenePosition.x + 1) * innerWidth / 2 - left}px`;
    verdict.style.top = `${(1 - scenePosition.y) * innerHeight / 2 - top}px`;
    scenePosition.copy(gpu.inlet).project(camera);
    gpuInlet.set((scenePosition.x + 1) * innerWidth / 2, (1 - scenePosition.y) * innerHeight / 2);
  }

  function placeTest(ready, evaluating, done) {
    test.visible = ready && !done;
    const cycle = Math.floor(testTime / 1.34), tick = testTime / 1.34 - cycle;
    const fail = cycle % 4 === 2;
    const feedback = tick >= .39 && tick <= .91;
    if (!evaluating) {
      const fall = smooth(tick / .39), lift = smooth((tick - .89) / .11);
      sample.position.set(fail ? .39 * fall : 0, .8 + (1 - fall + lift) * 1.18 + (fail ? fall * .32 : 0), 0);
      sample.rotation.z = fail ? -.23 * fall : 0;
    }
    const mode = ready && !done && !evaluating && feedback ? (fail ? 'fail' : 'ok') : '';
    if (mode !== testMode) {
      testMode = mode;
      verdict.hidden = !mode;
      verdict.dataset.result = mode;
      verdict.textContent = fail ? '×' : '✓';
    }
  }

  function finale(age) {
    const { pickupStart, carryStart, placeStart, learnStart, rebootStart, buildStart, end } = finaleTiming;
    tenon.lookAt(chartPoint);
    tenon.pointAt.copy(chartPoint);
    tenon.pose.mag = smooth(age / .65) * (1 - smooth((age - 1) / .55));
    tenon.pose.point = smooth((age - 1.4) / .5) * (1 - smooth((age - buildStart) / 1.15));
    tenon.pose.leanX = .17 * (1 - smooth((age - 1.45) / .52));
    tenon.pose.brow = .6 - smooth((age - 1.3) / .5) * .45;
    tenon.root.rotation.y = lerp(-.28, .21, smooth(age / .68));

    const walkEnd = placeStart + .15;
    const walk = smooth((age - carryStart) / (walkEnd - carryStart));
    pico.root.position.x = W(S.si, lerp(PICO_START, BABY_X - 1.09, walk), 0, 0).x;
    pico.walking = age > carryStart && age < walkEnd ? .8 : 0;
    pico.root.rotation.y = lerp(.34, .94, walk);
    pico.pose.leanX = .16 * Math.sin(walk * Math.PI);
    pico.pose.point = smooth((age - pickupStart) / .5) * (1 - smooth((age - learnStart) / .45));
    if (age < learnStart) {
      if (cap.parent !== root) root.add(cap);
      const lift = smooth((age - pickupStart - .72) / .9);
      const placement = smooth((age - placeStart) / (learnStart - placeStart));
      root.worldToLocal(baby.head.localToWorld(capTarget.copy(capSeat)));
      const reach = capHome.clone().lerp(V(lerp(capHome.x, BABY_X - .54, walk), 1.49, TOY_DEPTH - .12), lift);
      reach.lerp(capTarget, placement);
      reach.y += Math.sin(Math.PI * placement) * .42;
      pico.pointAt.copy(root.localToWorld(reach));
      pico.lookAt(pico.pointAt);

      grip.getWorldPosition(gripPosition);
      root.worldToLocal(gripPosition);
      gripPosition.y += .12;
      cap.position.copy(capHome).lerp(gripPosition, lift).lerp(capTarget, placement);
      cap.position.y += Math.sin(Math.PI * placement) * .25;
      baby.lookAt(root.localToWorld(cap.position.clone()));
      cap.rotation.set(0, .18 * lift * (1 - placement), -.10 * lift * (1 - placement));
      cap.scale.setScalar(lerp(.71, .83, placement));
      capParts.forEach(({ object, height }, index) => {
        const drop = (age - .23 - index * .48) / .78;
        object.visible = drop >= 0;
        object.position.y = height + (1 - smooth(drop)) * 1.15;
      });
    } else if (cap.parent !== baby.head) {
      baby.head.add(cap);
      cap.position.copy(capSeat);
      cap.rotation.set(0, 0, 0);
      cap.scale.setScalar(1);
      for (const { object, height } of capParts) {
        object.visible = true;
        object.position.y = height;
      }
      baby.lookAt(W(S.si, 1.45, 1.2, -.55));
    }

    const learning = smooth((age - learnStart) / .28) * (1 - smooth((age - rebootStart + .31) / .31));
    particles.forEach((particle, i) => {
      const progress = (age - learnStart - i * .104) / .58;
      particle.visible = progress >= 0 && progress < 1;
      if (!particle.visible) return;
      const angle = i * 2.4 + progress * 1.6;
      const orbit = (1 - smooth(progress)) * (.7 + i % 3 * .26);
      particle.position.set(BABY_X + Math.cos(angle) * orbit, lerp(3.18, 1.51, smooth(progress)), TOY_DEPTH + Math.sin(angle) * orbit);
      particle.rotation.set(angle, progress * 8, progress * 4);
      particle.scale.setScalar((.2 + .28 * Math.sin(progress * Math.PI)) * (1 - .65 * progress));
    });
    const reboot = smooth((age - rebootStart) / .25) * (1 - smooth((age - buildStart + .32) / .32));
    const buildAge = Math.max(0, age - buildStart);
    const building = age >= buildStart && age < end;
    baby.pose.armLz = .13 + learning * .86 + (building ? .3 : 0);
    baby.pose.armRz = -.13 - learning * .86 - (building ? .3 : 0);
    baby.pose.armLx = building ? -.66 + .55 * Math.sin(buildAge * 14) : -learning * .7;
    baby.pose.armRx = building ? -.66 - .55 * Math.sin(buildAge * 14) : -learning * .7;
    baby.pose.eye = 1 + learning * .34 - reboot * .95;
    baby.pose.leanX = .17 * reboot - .1 * learning;
    baby.pose.lean = Math.sin(age * 27) * learning * .18;
    baby.hop.position.y = .23 * learning + (building ? .15 * Math.abs(Math.sin(buildAge * 8)) : 0);

    outputs.forEach(({ group, parts }, i) => {
      const time = buildAge - i * 1.57;
      group.visible = age >= buildStart && time >= 0;
      parts.forEach(({ object, height }, j) => {
        const place = (time - j * .24) / .68;
        object.visible = place >= 0;
        object.position.y = height + (1 - smooth(place)) * 1.48;
      });
    });
  }

  return {
    camera,
    gpuInlet,
    boost: gpu.boost,
    update({ dt, elapsed, ready, evaluating, done, endAge, boosted }) {
      fitCamera();
      gpu.spin(dt, !ready || done ? 0 : evaluating ? .4 : 1, elapsed);
      if (ready && !evaluating && !done) testTime += dt * (boosted ? 2.6 : 1);
      placeTest(ready, evaluating, done);
      if (done) finale(endAge);
      else {
        pico.pose.point = ready && !evaluating ? .72 + .24 * Math.sin(elapsed * 7.2) : .2;
        pico.pose.leanX = ready && !evaluating ? .14 : 0;
      }
      markShadow(1);
    },
    stop() {
      cap.removeFromParent();
      root.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      cap.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      plate.userData.mat.dispose();
      root.removeFromParent();
      S.plate.visible = true;
      panels.forEach(({ panel, visible }) => { panel.visible = visible; });
      verdict.hidden = true;
      document.body.style.removeProperty('--training-window');
      for (const toy of [pico, tenon, baby]) { toy.reset(); toy.root.visible = false; }
    },
  };
}
