import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { url } from './assets.js';
import { clock, run, wait } from './core.js';

const wideHeight = 10.4;
let artwork;

export function openingArtwork() {
  artwork ??= new GLTFLoader().loadAsync(url('assets/models/des-ias-et-des-briques.glb')).then(({ scene }) => stageLogo(scene));
  return artwork;
}

// Land on a stud cap, above the darker molded joints across the letters.
function findCover(logo) {
  const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  const normal = a.clone(), edge = a.clone();
  const target = new THREE.Vector2();
  let radius = 0;
  logo.updateWorldMatrix(true, true);
  logo.traverse(mesh => {
    if (mesh.material?.name !== 'Des IAs' || !mesh.name.endsWith('tenons')) return;
    const { index, attributes: { position } } = mesh.geometry;
    const read = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      read(a, i); read(b, i + 1); read(c, i + 2);
      const area2 = (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x);
      normal.subVectors(b, a).cross(edge.subVectors(c, a)).normalize();
      if (normal.z < .95) continue;
      const wa = Math.hypot(b.x-c.x, b.y-c.y), wb = Math.hypot(c.x-a.x, c.y-a.y), wc = Math.hypot(a.x-b.x, a.y-b.y);
      const perimeter = wa + wb + wc;
      const candidateRadius = area2 / perimeter;
      const x = (wa*a.x + wb*b.x + wc*c.x)/perimeter;
      // Equivalent caps occur along the whole line. Favor the middle of the title.
      if (candidateRadius < radius * .99 || (candidateRadius <= radius * 1.01 && Math.abs(x) >= Math.abs(target.x))) continue;
      radius = candidateRadius;
      target.set(x, (wa*a.y + wb*b.y + wc*c.y)/perimeter);
    }
  });
  if (!radius) throw new Error('No solid red face in the opening logo');
  return { target, radius };
}

function stageLogo(group) {
  const view = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
  const bounds = new THREE.Box3().setFromObject(group);
  const worldBounds = new THREE.Box3();
  const positions = new Map();
  let pullback = 0, push = 0, cover = null, billing;
  function update() {
    const aspect = innerWidth / innerHeight;
    if (!cover) {
      group.position.set(0, 6.55 + .3 * pullback + .045 * Math.sin(clock.t * .86), -.9);
      group.rotation.set(-.11, -.16 + .045*Math.sin(clock.t*.53), .035 + .01*Math.sin(clock.t*.86));
    }
    const height = THREE.MathUtils.lerp(7.8, wideHeight, pullback);
    const y = THREE.MathUtils.lerp(5.62, 5.08, pullback);
    const end = cover ? cover.radius / Math.hypot(aspect, 1) : height;
    const size = height * (end / height) ** push;
    const blend = cover ? (height-size)/(height-end) : 0;
    view.position.set((cover?.target.x ?? 0)*blend, THREE.MathUtils.lerp(y, cover?.target.y ?? y, blend), 20);
    view.top = size/2; view.bottom = -view.top;
    view.right = view.top*aspect; view.left = -view.right;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    if (!cover) {
      for (const [toy, x] of positions) {
        toy.pos.x = x * view.right;
        toy.groundY = view.position.y + view.bottom;
      }
      group.updateWorldMatrix(true, false);
      worldBounds.copy(bounds).applyMatrix4(group.matrixWorld);
      billing.style.top = `${(0.5 + (y - worldBounds.min.y)/height)*100 + 1.3}%`;
    }
  }
  async function reveal(billingNode) {
    billing = billingNode;
    positions.clear();
    cover = null; pullback = 0; push = 0;
    group.visible = true;
    update();
    await run(4.8, k => { pullback = k; }, { ease: 'inOut3' });
  }
  async function walkIn(toy, destination, duration, delay, yaw) {
    await wait(delay);
    const start = 1 + 2 / view.right;
    positions.set(toy, start);
    toy.place(start * view.right, 2, -1.27);
    toy.walking = 1;
    await run(duration, k => { positions.set(toy, THREE.MathUtils.lerp(start, destination, k)); });
    toy.walking = 0;
    toy.pos.x = destination * view.right;
    await toy.face(yaw, .35);
  }
  async function zoomThrough(wash) {
    cover = findCover(group);
    await run(1.7, k => {
      push = k;
      wash.style.opacity = THREE.MathUtils.smoothstep(k, .92, 1);
    }, { ease: 'inOut3' });
    group.visible = false;
  }
  return { group, view, update, reveal, walkIn, zoomThrough };
}
