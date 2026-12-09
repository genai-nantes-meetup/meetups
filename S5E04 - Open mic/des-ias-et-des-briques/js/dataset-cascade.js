import * as THREE from 'three';
import { run, tw, wait } from './core.js';
import { camera, loadModel, makeBaseplate, PLATE_TOP } from './world.js';

const sets = [
  { name: 'house', size: 4.45, x: -3, z: -2.25, yaw: -.26, delay: .12 },
  { name: 'parasol', size: 2.7, x: .35, z: -2.6, yaw: .4, delay: .32 },
  { name: 'meuble-agent', size: 2.75, x: 3.65, z: -2.1, yaw: -.4, delay: .56 },
  { name: 'lampadaire', size: 3.15, x: 6.15, z: -2.45, yaw: .35, delay: .78 },
  { name: 'fleur', size: 1.6, x: -5.25, z: -.55, yaw: -.2, delay: .95 },
  { name: 'seau', size: 1.65, x: -3.25, z: .35, yaw: -.28, delay: 1.22 },
  { name: 'bureau', size: 2.05, x: 1.8, z: -.1, yaw: -.35, delay: 1.63 },
  { name: 'cone', size: 1.55, x: 5.25, z: -.25, yaw: .1, delay: 4.25 },
];

const buggy = { name: 'buggy', size: 2.55, x: 1.2, z: 1.55, yaw: .12, catchX: 5.45, parkX: 4.15, delay: 0 };
const tractor = { name: 'tracteur', size: 3.05, x: 1.55, z: 3.1, yaw: 1.36, catchX: -2.1, parkX: -.6, delay: .46 };
const lerp = THREE.MathUtils.lerp;

function makeSet(source, size) {
  const visual = source.clone();
  visual.rotation.set(Math.PI, 0, 0);
  visual.scale.setScalar(1);

  const bounds = new THREE.Box3().setFromObject(visual);
  const dimensions = bounds.getSize(new THREE.Vector3());
  const scale = size / Math.max(dimensions.x, dimensions.y, dimensions.z);
  visual.position.sub(bounds.getCenter(new THREE.Vector3()));

  const model = new THREE.Group();
  model.add(visual);
  model.scale.setScalar(scale);
  model.visible = false;
  return { model, restY: PLATE_TOP + dimensions.y * scale / 2 };
}

async function fall({ model, restY, x, z, yaw }, drift) {
  model.visible = true;
  await run(.86, k => {
    model.position.set(x + drift * (1 - k), restY + 7.7 * (1 - k * k), z - .65 * (1 - k));
    model.rotation.set(.52 * (1 - k), yaw - drift * (1 - k), .44 * drift * (1 - k));
  });
  await run(.28, k => {
    const bounce = Math.sin(k * Math.PI) * (1 - k);
    model.position.y = restY + .64 * bounce;
    model.rotation.z = drift * .5 * bounce;
  });
}

export function createDatasetCascade(S, { pico, tenon, shot, toyPlace, toyTo }) {
  const group = new THREE.Group();
  group.visible = false;
  S.root.add(group);
  const platform = makeBaseplate(34, 16);
  group.add(platform);

  const props = new Map();
  let prepared = null;
  const isPart = o => /\.dat$/i.test(o.name || '');
  const prepareSets = () => prepared ??= (async () => {
    const [library, house, speaker] = await Promise.all([
      loadModel('skill-models'), loadModel('house'), loadModel('meuble-agent'),
    ]);
    const sources = { house: house.userData.ldraw, 'meuble-agent': speaker.userData.ldraw };
    for (const spec of [...sets, buggy, tractor]) {
      const source = sources[spec.name] ?? library.userData.ldraw.getObjectByName(`skill-${spec.name}.ldr`);
      const entry = { ...spec, ...makeSet(source, spec.size) };
      entry.model.name = spec.name;
      group.add(entry.model);
      props.set(spec.name, entry);
    }
  })();

  function frame() {
    const distance = Math.max(22.6, 35 / camera.aspect);
    const elevation = distance * (camera.aspect < 1 ? .025 : .125);
    return [[.95, 5.75 + elevation, distance], [0, .45 + elevation, 0]];
  }

  // Shows the finished cascade when the next scene is opened directly.
  async function ensure() {
    if (group.visible) return;
    await prepareSets();
    shot(S.si, ...frame(), 0);
    S.plate.visible = false;
    group.visible = true;
    for (const entry of props.values()) {
      entry.model.visible = true;
      entry.model.position.set(entry.parkX ?? entry.x, entry.restY, entry.z);
      entry.model.rotation.set(0, entry.yaw, 0);
    }
  }

  // Detaches every LDraw part of the standing sets and hands them over, world pose kept.
  function takePieces(into) {
    S.root.updateMatrixWorld(true);
    const parts = [];
    for (const entry of props.values()) {
      if (!entry.model.visible) continue;
      entry.model.traverse(o => {
        if (!o.isGroup || !isPart(o)) return;
        for (let p = o.parent; p && p !== entry.model; p = p.parent) if (isPart(p)) return;
        o.userData.set = entry.name;
        parts.push(o);
      });
    }
    for (const part of parts) into.attach(part);
    return parts;
  }

  async function containVehicle(entry, approach) {
    const { model, z, catchX, parkX, size, x, delay } = entry;
    const side = Math.sign(catchX - x);
    const gap = side * (size / 2 + .65);
    const blockX = catchX + gap;
    const face = -side * Math.PI / 2;
    await Promise.all([
      (async () => {
        await wait(delay);
        await fall(entry, -side * 1.1);
        await tw(model.position, { x: catchX }, { dur: .63, ease: 'out2' });
      })(),
      (async () => {
        await approach();
        await toyTo(tenon, S.si, blockX, z, { speed: 6.8, run: true, face });
        await tenon.push(true);
      })(),
    ]);
    await Promise.all([
      tenon.brows(.85, .2),
      tw(tenon.pose, { leanX: -.09 }, { dur: .13, ease: 'out2' }),
    ]);
    await tw(tenon.pose, { leanX: .33 }, { dur: .2, ease: 'inOut2' });
    await toyTo(tenon, S.si, parkX + gap, z, {
      speed: 2.1, face: 'none',
      onUpdate: k => { model.position.x = lerp(catchX, parkX, k); },
    });
    await tenon.push(false);
  }

  async function play() {
    shot(S.si, ...frame(), 0);
    S.plate.visible = false;
    group.visible = true;
    toyPlace(pico, S.si, -5.75, 2.05, .28);
    toyPlace(tenon, S.si, .6, 2.8, -.18);
    await prepareSets();

    const rain = sets.map(async (spec, i) => {
      await wait(spec.delay);
      await fall(props.get(spec.name), i % 2 ? 1.25 : -1.05);
    });

    await Promise.all([
      ...rain,
      (async () => {
        await wait(.45);
        await pico.cheer(2);
        await wait(.40);
        await pico.cheer(2);
      })(),
      (async () => {
        await wait(.83);
        await containVehicle(props.get('buggy'), () => wait(.10));
        await containVehicle(props.get('tracteur'), () => toyTo(tenon, S.si, 6.25, tractor.z, { speed: 5.8, face: 'none' }));
        await tenon.faceCamera(.26);
        await Promise.all([tenon.sit(true), tenon.sad(true)]);
      })(),
    ]);
    pico.say('Encore !');
    await pico.cheer(1);
  }

  return { group, play, ensure, takePieces, dispose: () => platform.userData.mat.dispose() };
}
