// The audience is lying to the left of the nightstand, looking towards the window.
import * as THREE from 'three';
import { rbox, scene as world } from './world.js';
import { seeded } from './core.js';

function painted(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Warm sky and distant, overlapping rooftops behind a real window frame.
function dawn(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  for (const [stop, color] of [[0, '#647e9f'], [.45, '#edb29a'], [.78, '#ffe1b0'], [1, '#f9bc8e']]) sky.addColorStop(stop, color);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff0c8'; ctx.beginPath(); ctx.arc(.66 * w, .61 * h, .08 * h, 0, 2 * Math.PI); ctx.fill();
  const random = seeded(22);
  for (const [baseline, color] of [[.83, '#b29a9b'], [.93, '#867d88'], [1.03, '#625f6e']]) {
    ctx.fillStyle = color;
    for (let x = -5; x < w;) {
      const width = 25 + random() * 70, y = (baseline - random() * .12) * h;
      ctx.fillRect(x, y, width, h - y); ctx.fillRect(x + width * .68, y - 15, 7, 18);
      ctx.beginPath(); ctx.moveTo(x - 2, y + 1); ctx.lineTo(x + width * .23, y - 14); ctx.lineTo(x + width * .79, y - 14); ctx.lineTo(x + width + 2, y + 1); ctx.fill();
      x += width;
    }
  }
}

function clockFace(ctx, w, h) {
  ctx.fillStyle = '#192725'; ctx.fillRect(0, 0, w, h);
  function segment(x, y, length, vertical, lit) {
    ctx.save(); ctx.translate(x, y); if (vertical) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = lit ? '#ffd58a' : '#283531'; ctx.beginPath();
    for (const [i, [px, py]] of [[0, 0], [9, -8], [length - 9, -8], [length, 0], [length - 9, 8], [9, 8]].entries()) {
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  const digit = (x, eight) => {
    for (const y of [38, 107, 176]) segment(x + 6, y, 74, false, y !== 107 || eight);
    for (const y of [42, 111]) for (const dx of [3, 83]) segment(x + dx, y, 61, true, true);
  };
  digit(46, true); digit(184, false); digit(286, false);
  ctx.fillStyle = '#ffd58a'; for (const y of [82, 129]) ctx.fillRect(153, y, 10, 10);
  ctx.font = '600 13px monospace'; ctx.textAlign = 'center';
  ctx.fillStyle = '#acc0af'; ctx.fillText('22   S E P T E M B R E', w / 2, 215);
}

export function createWakeRoom() {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#435452');
  room.environment = world.environment; room.environmentIntensity = .21;
  const camera = new THREE.PerspectiveCamera(48, 1, .03, 40);
  const materials = new Map();
  function material(color) {
    if (typeof color !== 'string') return color;
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .68 }));
    return materials.get(color);
  }
  function mesh(geometry, surface, x, y, z, parent = room) {
    const obj = new THREE.Mesh(geometry, material(surface));
    obj.position.set(x, y, z); obj.castShadow = obj.receiveShadow = obj.material.isMeshStandardMaterial;
    parent.add(obj); return obj;
  }
  function box(x, y, z, w, h, d, surface, radius = .012, parent = room) {
    return mesh(rbox(w, h, d, radius), surface, x, y, z, parent);
  }
  function print(x, y, z, w, h, map, parent = room) {
    return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }), x, y, z, parent);
  }
  const hemi = new THREE.HemisphereLight('#f9e4cc', '#899ba8', 1.20);
  const sun = new THREE.DirectionalLight('#ffdfa9', 2.15);
  sun.position.set(-3.8, 5, 1.5); sun.target.position.set(0, 1, 0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -4.8, right: 4.8, top: 3.5, bottom: -3.5, near: .1, far: 16 });
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.00035; sun.shadow.normalBias = .012;
  room.add(hemi, sun, sun.target);
  const rim = new THREE.DirectionalLight('#fff0cd', 1.2);
  rim.position.set(3, 3, -3); room.add(rim);

  // Painted plaster, oak window reveal, sill and half-open slatted blind.
  box(0, 2, -2.55, 32, 9, .22, '#687e79');
  box(0, -.08, 0, 32, .15, 22, '#886950');
  box(0, .6, -2.39, 18, 1.2, .14, '#4a6561');
  box(0, 1.21, -2.32, 18, .07, .12, '#89a09a');
  box(-2.72, 2.46, -2.32, 3.75, 2.65, .15, '#33504e');
  print(-2.72, 2.46, -2.225, 3.54, 2.45, painted(780, 540, dawn));
  for (const x of [-4.54, -2.72, -.9]) box(x, 2.46, -2.15, .085, 2.62, .11, '#e7ceab');
  for (const y of [1.17, 2.25, 3.76]) box(-2.72, y, -2.15, 3.72, .08, .11, '#e7ceab');
  box(-2.72, 1.13, -2.08, 3.94, .12, .43, '#ac805c');
  for (let i = 0; i < 5; i++) box(-2.72, 3.71 - i * .12, -2.05, 3.8, .08, .12, '#c9ad89').rotation.x = -.34;
  for (const x of [-4.33, -1.12]) box(x, 3.43, -1.99, .014, .63, .015, '#846754');
  // A framed two-colour landscape print over the nightstand.
  box(.65, 2.9, -2.34, 1.30, 1.55, .12, '#805d45');
  print(.65, 2.9, -2.266, 1.21, 1.46, painted(420, 500, (c, w, h) => {
    c.fillStyle = '#e4d6b8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#bd7253'; c.beginPath(); c.arc(270, 165, 65, 0, 2 * Math.PI); c.fill();
    c.save(); c.beginPath(); c.rect(35, 35, w - 70, h - 70); c.clip();
    for (const [x, y, rx, ry, col] of [[85, 385, 210, 155, '#879988'], [320, 402, 230, 125, '#43665f'], [110, 482, 300, 120, '#283f41']]) {
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, -.15, 0, 2 * Math.PI); c.fill();
    } c.restore();
  }));

  const wood = new THREE.MeshStandardMaterial({
    roughness: .52, map: painted(768, 192, (c, w, h) => {
      c.fillStyle = '#a16e48'; c.fillRect(0, 0, w, h); const random = seeded(214);
      for (let i = 0; i < 390; i++) {
        const y = random() * h; c.strokeStyle = random() > .48 ? '#e0ad7526' : '#51371e33'; c.lineWidth = .35 + random() * 1.4;
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .28, y - 3, w * .7, y + 4, w, y + 1); c.stroke();
      }
    })
  });
  box(.2, .80, .02, 3.52, .15, 2.02, wood, .06);
  box(.2, .51, -.02, 3.29, .46, 1.80, '#765441', .045);
  box(.2, .52, .90, 3.12, .34, .055, wood, .02);
  box(.2, .55, .96, .50, .055, .08, '#bca579');
  for (const x of [-1.26, 1.62]) for (const z of [-.68, .72]) box(x, .19, z, .13, .38, .13, '#73523e');
  // Bed and striped duvet enter the foreground at eye level.
  box(-3.22, .43, 1.95, 3.65, .48, 4.55, '#e6d7bc', .19);
  box(-3.24, .67, 1.78, 3.62, .24, 3.87, '#677f83', .115);
  for (let i = 0; i < 10; i++) box(-4.81 + i * .32, .791, 1.78, .034, .009, 3.62, '#91a5a3', .004);
  box(-3.1, .82, 3.95, 2.15, .34, .83, '#e8d9bc', .165).rotation.y = -.12;

  const lampX = 1.51, lampZ = -.56;
  mesh(new THREE.CylinderGeometry(.34, .39, .10, 36), '#637775', lampX, .93, lampZ);
  mesh(new THREE.CylinderGeometry(.045, .061, .91, 24), '#b48e5c', lampX, 1.42, lampZ);
  const shade = new THREE.MeshStandardMaterial({ color: '#e5b778', emissive: '#e5a460', emissiveIntensity: .26, side: THREE.DoubleSide });
  mesh(new THREE.CylinderGeometry(.29, .54, .55, 48, 1, true), shade, lampX, 2.00, lampZ);
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    const rib = mesh(new THREE.CylinderGeometry(.006, .008, .60, 6), '#c99c65', lampX + .416 * Math.cos(a), 2.0, lampZ + .416 * Math.sin(a));
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-.25 * Math.cos(a), .55, -.25 * Math.sin(a)).normalize());
    rib.castShadow = false;
  }
  for (const y of [1.72, 2.28]) mesh(new THREE.CylinderGeometry(y < 2 ? .55 : .30, y < 2 ? .55 : .30, .025, 48), '#a88561', lampX, y, lampZ);
  const bulb = new THREE.PointLight('#ffce85', 4, 4); bulb.position.set(lampX, 1.68, lampZ); room.add(bulb);
  for (const [i, col] of ['#526a69', '#c3b58e'].entries()) {
    const book = box(-1.12, .922 + i * .081, -.53, .63, .076, .62, col, .02); book.rotation.y = .10 - i * .18;
  }
  // Contact shadows feather onto the table, including underneath the jumping character.
  const shadow = painted(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(25,19,16,.55)'); g.addColorStop(1, 'rgba(25,19,16,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  });
  function contact(x, z, w, d) {
    const o = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }), x, .878, z);
    o.rotation.x = -Math.PI / 2; return o;
  }
  contact(-.48, .25, 1.95, 1.08); contact(lampX, lampZ, .92, .82);
  const feetShadow = contact(.8, .31, .92, .56);
  const alarm = new THREE.Group(); room.add(alarm); alarm.position.set(-.48, .878, .24);
  for (const x of [-.48, .48]) box(x, .052, 0, .15, .10, .32, '#2e3530', .03, alarm);
  box(0, .41, 0, 1.48, .73, .52, '#e5c7a2', .105, alarm);
  box(0, .409, .256, 1.34, .61, .065, '#39443d', .03, alarm);
  print(0, .407, .291, 1.28, .57, painted(420, 232, clockFace), alarm);
  const button = box(0, .803, .005, .86, .080, .38, '#c67754', .03, alarm);

  // Chunky terracotta silhouette, four feet and hinged side paddles from the supplied reference.
  const claude = new THREE.Group(); room.add(claude);
  const coral = '#d97854';
  box(0, .48, 0, .87, .57, .46, coral, .022, claude);
  const feet = [-.38, -.208, .208, .38].map(x => {
    const foot = box(x, .115, 0, .108, .23, .25, coral, .012, claude);
    foot.userData.restX = x;
    return foot;
  });
  const arms = [-1, 1].map(side => {
    const pivot = new THREE.Group(); pivot.position.set(side * .416, .50, 0); claude.add(pivot);
    box(side * .076, -.012, 0, .18, .20, .26, coral, .015, pivot); return pivot;
  });
  for (const x of [-.25, .25]) {
    // Each joyous eye is a tiny pixel arch.
    box(x, .563, .238, .086, .033, .024, '#2b211e', .004, claude);
    for (const side of [-1, 1]) box(x + side * .041, .537, .238, .026, .048, .024, '#2b211e', .004, claude);
  }
  return { room, camera, alarm, button, claude, arms, feet, feetShadow };
}
