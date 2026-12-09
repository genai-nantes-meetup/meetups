import * as THREE from 'three';
import { camera, markShadow } from './world.js';
import { run, tw, wait } from './core.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Pico carries the prop to the glass. The interactive pane takes over at contact.
export function curatorGlass(panel, pane) {
  const { screen, inner, board, width, height } = panel.userData;
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: '#121418' }));
  backing.position.copy(screen.position);
  backing.position.z -= .001;
  inner.add(backing);

  const play = new THREE.Group();
  play.position.copy(screen.position).add(V(-.25 * width, -.25 * height, .04));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.27, 48), new THREE.MeshBasicMaterial({ color: '#ce3929' }));
  const triangle = new THREE.Shape();
  triangle.moveTo(-.07, -.115); triangle.lineTo(.13, 0); triangle.lineTo(-.07, .115); triangle.closePath();
  const icon = new THREE.Mesh(new THREE.ShapeGeometry(triangle), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  icon.position.z = .001;
  play.add(disc, icon);
  inner.add(play);

  const depth = 13.5;
  const initial = new THREE.Object3D();
  const center = V(), shift = V(), targetScale = V();
  let docked = false;
  function align(k = 1) {
    const h = 2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2));
    const w = h * camera.aspect / 2;
    targetScale.set(w / width, h / height, 1);
    center.set(w / 2, 0, -depth).applyMatrix4(camera.matrixWorld);
    shift.copy(screen.position).multiply(targetScale).applyQuaternion(camera.quaternion);
    center.sub(shift);
    panel.parent.worldToLocal(center);
    panel.position.lerpVectors(initial.position, center, k);
    panel.quaternion.slerpQuaternions(initial.quaternion, camera.quaternion, k);
    panel.scale.lerpVectors(initial.scale, targetScale, k);
    play.scale.x = panel.scale.y / panel.scale.x;
    const ratio = width * panel.scale.x / (height * panel.scale.y);
    const posterAspect = 1.5;
    screen.scale.set(Math.min(1, posterAspect / ratio), Math.min(1, ratio / posterAspect), 1);
  }
  function surface(u, v, z) {
    return inner.localToWorld(V(screen.position.x + (u - .5) * width,
      screen.position.y + (.5 - v) * height, screen.position.z + z));
  }
  async function carry(pico) {
    const from = pico.pos.clone();
    initial.position.copy(panel.position); initial.quaternion.copy(panel.quaternion); initial.scale.copy(panel.scale);
    pico.walking = 1;
    await run(1.65, k => {
      align(k);
      pico.pos.lerpVectors(from, surface(-.055, .88, -.55), k);
    }, { ease: 'inOut3' });
    pico.walking = 0;
    docked = true;
    board.visible = false;
    pico.lookAt(camera.position);
    await wait(.55);
  }
  async function passAndPress(pico) {
    // Come around the left edge so the crossing and the hand are in front of the panel.
    const from = pico.pos.clone();
    const edge = surface(-.12, .91, .2);
    const button = play.getWorldPosition(V());
    const landing = button.clone().add(V(-1.08, -1.0, .33).applyQuaternion(camera.quaternion));
    const path = new THREE.QuadraticBezierCurve3(from, surface(-.19, .88, -.4), edge);
    pico.walking = 1;
    await run(.45, k => path.getPoint(k, pico.pos));
    await pico.face(Math.atan2(camera.position.x - pico.pos.x, camera.position.z - pico.pos.z) + .12, .2);
    await run(.65, k => pico.pos.lerpVectors(edge, landing, k), { ease: 'out3' });
    pico.walking = 0;
    await pico.point(button);
    const hand = pico.arms[1].userData.hand.getWorldPosition(V());
    const contact = pico.pos.clone().add(button.clone().sub(hand));
    await tw(pico.pos, { x: contact.x, y: contact.y, z: contact.z }, { dur: .2 });
    await tw(disc.scale, { x: .84, y: .84 }, { dur: .1 });
    play.visible = false;
    docked = false;
    panel.visible = false;
    pane.open();
    await pico.unpoint();
  }
  const watchers = [];
  const right = V(), projected = V();
  function watch(marks) {
    for (const [toy, lane] of marks) watchers.push({ toy, lane, mark: toy.pos.clone(), offset: 0 });
  }
  function update(dt) {
    if (docked) align();
    if (!pane.active) return;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    for (const watcher of watchers) {
      const { toy, mark } = watcher;
      const depth = -projected.copy(mark).applyMatrix4(camera.matrixWorldInverse).z;
      const half = depth * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)) * camera.aspect;
      // Keep each spectator at its own relative mark within the remaining stage.
      const x = projected.copy(mark).project(camera).x;
      const target = (2 * pane.edge * watcher.lane - 1 - x) * half;
      watcher.offset = THREE.MathUtils.damp(watcher.offset, target, 10, dt);
      toy.walking = Math.abs(target - watcher.offset) > .035 ? 1 : 0;
      toy.pos.copy(mark).addScaledVector(right, watcher.offset);
      if (toy.walking) markShadow(1);
    }
  }
  function close() {
    docked = false;
    for (const { toy } of watchers) toy.walking = 0;
    watchers.length = 0;
    pane.close();
    panel.visible = false;
  }
  return { carry, passAndPress, watch, close, update };
}
