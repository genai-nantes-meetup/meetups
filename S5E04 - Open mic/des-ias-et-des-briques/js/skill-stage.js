// Each DOM slot supplies a viewport for the deck's WebGL canvas. All views use
// the same packed LDraw library.
import * as THREE from 'three';
import { loadModel } from './world.js';

const models = {
  seau:       { angle: [1, .8, 1.45], lift: [0, 20, 0] },
  buggy:      { angle: [-.85, .65, -1.3] },
  lampadaire: { angle: [1, .72, 1.65], lift: [0, 42, 0] },
  bureau:     { angle: [.65, .62, 1.5], lift: [-35, 12, 4] },
  cone:       { angle: [1, .72, 1.65] },
  tracteur:   { angle: [1.4, .7, 1], lift: [0, 62, 0] },
  fleur:      { angle: [.9, .9, 1.6], lift: [0, 22, 0] },
  parasol:    { angle: [1, 1.05, 1.5], lift: [0, 32, 0] },
};

const views = {
  'seau-eclate': ['seau', 'separate'], seau: ['seau', 'join'],
  buggy: ['buggy'], roue: ['buggy', 'isolate'],
  socle: ['lampadaire', 'base'], colonne: ['lampadaire', 'join'],
  'bureau-incomplet': ['bureau', 'base'], bureau: ['bureau', 'join'],
  cone: ['cone'], 'cone-brun': ['cone', 'recolor'],
  'tracteur-base': ['tracteur', 'base'], tracteur: ['tracteur', 'join'],
  'vue-fleur': ['fleur'], 'fleur-eclatee': ['fleur', 'separate'], fleur: ['fleur', 'join'],
  'vue-parasol': ['parasol', 'base'], parasol: ['parasol', 'join'],
};

const up = new THREE.Vector3(0, 1, 0);
const wheelAngle = new THREE.Vector3(.5, .4, -1.5).normalize();
const brown = new THREE.Color('#5f3109'); // LDraw 70, Reddish Brown
const smooth = THREE.MathUtils.smoothstep;

function ownMaterials(group) {
  const copies = new Map();
  const copy = material => {
    if (!copies.has(material)) copies.set(material, material.clone());
    return copies.get(material);
  };
  group.traverse(mesh => {
    if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
  });
  return copies;
}

function makeView(library, name) {
  const [model, motion] = views[name];
  const source = library.getObjectByName('skill-' + model + '.ldr');
  const root = new THREE.Group();
  function layer(key) {
    const group = source.getObjectByName('skill-' + model + '-' + key + '.ldr')?.clone() || new THREE.Group();
    group.rotation.x = Math.PI; // LDraw Y points down.
    group.traverse(object => {
      if (object.isLineSegments) object.visible = false;
      object.castShadow = object.receiveShadow = false;
    });
    root.add(group);
    return group;
  }
  const base = layer('base'), actor = layer('actor');
  const baseBox = new THREE.Box3().setFromObject(base, true);
  const actorBox = new THREE.Box3().setFromObject(actor, true);
  const box = baseBox.clone().union(actorBox);
  const lift = new THREE.Vector3(...(models[model].lift || [0, 0, 0]));
  let materials;
  if (motion === 'base') { actor.visible = false; box.copy(baseBox); }
  if (motion === 'join' || motion === 'separate') box.union(actorBox.clone().translate(lift));
  if (motion === 'recolor') materials = ownMaterials(actor);
  if (motion === 'isolate') materials = ownMaterials(base);
  return { root, base, actor, box, actorBox, lift, motion, angle: new THREE.Vector3(...models[model].angle).normalize(), materials };
}

const bounds = new THREE.Box3(), look = new THREE.Vector3(), target = new THREE.Vector3();
const size = new THREE.Vector3(), right = new THREE.Vector3(), vertical = new THREE.Vector3();

function pose(view, t, still) {
  const { actor, base, box, angle, motion, lift, materials } = view;
  // Hold both ends of the demonstration so the presenter can point to the change.
  const phase = (t % 7) / 7;
  const progress = still ? 1 : smooth(phase, .07, .40) * (1 - smooth(phase, .74, .97));
  bounds.copy(box);
  look.copy(angle);
  if (motion === 'join' || motion === 'separate') {
    actor.position.copy(lift).multiplyScalar(motion === 'join' ? 1 - progress : .78 + .22 * progress);
  } else if (motion === 'isolate') {
    actor.position.z = -36 * progress;
    const opacity = 1 - smooth(progress, .12, .66);
    base.visible = opacity > .002;
    for (const [original, material] of materials) {
      material.opacity = original.opacity * opacity;
      material.transparent = original.transparent || opacity < 1;
    }
    bounds.min.lerp(target.copy(view.actorBox.min).add(actor.position), progress);
    bounds.max.lerp(target.copy(view.actorBox.max).add(actor.position), progress);
    look.lerp(wheelAngle, progress).normalize();
  } else if (motion === 'recolor') {
    for (const [original, material] of materials) material.color.copy(original.color).lerp(brown, progress);
  }
  if (!still) look.applyAxisAngle(up, .24 * Math.sin(t * .82));
}

// Project the box onto this camera's axes to fit both narrow phone views and wide slides.
function frameCamera(camera, direction, aspect, margin) {
  bounds.getCenter(target);
  bounds.getSize(size);
  right.crossVectors(up, direction).normalize();
  vertical.crossVectors(direction, right);
  const extent = axis => Math.abs(axis.x)*size.x + Math.abs(axis.y)*size.y + Math.abs(axis.z)*size.z;
  const half = margin * Math.max(extent(vertical), extent(right) / aspect);
  camera.left = -half * aspect; camera.right = -camera.left;
  camera.bottom = -half; camera.top = half;
  camera.position.copy(target).addScaledVector(direction, 1200);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
}

export function createSkillStage(browser, renderer, environment) {
  const stage = new THREE.Scene();
  stage.environment = environment;
  stage.environmentIntensity = .5;
  stage.add(new THREE.HemisphereLight('#fff9ee', '#aaa99f', 1.12));
  const light = new THREE.DirectionalLight('#fff5e6', 1.75);
  light.position.set(-3, 6, 5); stage.add(light);
  const rim = new THREE.DirectionalLight('#e7efff', 1);
  rim.position.set(4, 2, -4); stage.add(rim);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 3000);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menuSlots = [...browser.querySelectorAll('.skill-art [data-model-view]')];
  const built = new Map();
  let library, loading, currentBeat, started, detail, details = [];

  function prepare() {
    if (!loading) loading = loadModel('skill-models').then(holder => { library = holder.userData.ldraw; });
    return loading;
  }

  function viewport(x, y, w, h, clip, direction, margin = .55) {
    const left = Math.max(x, 0, clip.left), top = Math.max(y, 0, clip.top);
    const right = Math.min(x + w, innerWidth, clip.right), bottom = Math.min(y + h, innerHeight, clip.bottom);
    if (right <= left || bottom <= top) return;
    renderer.setViewport(x, innerHeight - y - h, w, h);
    renderer.setScissor(left, innerHeight - bottom, right - left, bottom - top);
    renderer.clearDepth();
    frameCamera(camera, direction, w / h, margin);
    renderer.render(stage, camera);
  }

  function draw(slot, t, still, clip) {
    const name = slot.dataset.modelView;
    if (!built.has(name)) built.set(name, makeView(library, name));
    const view = built.get(name);
    const rect = slot.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    stage.add(view.root);
    pose(view, t, still);
    viewport(rect.x, rect.y, rect.width, rect.height, clip || rect, look);
    stage.remove(view.root);
  }

  return {
    prepare,
    leave() { currentBeat = undefined; },
    render(beat, now) {
      renderer.clear();
      if (!library) return;
      if (currentBeat !== beat) {
        currentBeat = beat; started = now;
        detail = browser.querySelector('.skill-page.on');
        details = detail ? [...detail.querySelectorAll('[data-model-view]')] : [];
      }
      const t = (now - started) / 1000;
      const resetStats = renderer.info.autoReset;
      renderer.info.reset();
      renderer.info.autoReset = false;
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      try {
        menuSlots.forEach((slot, index) => {
          const inactive = detail && !slot.closest('[aria-current="step"]');
          draw(slot, Math.max(0, t - index * .08), reduced.matches || inactive);
        });
        const clip = detail?.getBoundingClientRect();
        details.forEach(slot => draw(slot, t, reduced.matches, clip));
      } finally {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, innerWidth, innerHeight);
        renderer.autoClear = true;
        renderer.info.autoReset = resetStats;
      }
    }
  };
}
