import * as THREE from 'three';
import { camera, makeBrick, markShadow, PLATE_H } from './world.js';

// The miniatures are built bottom-up in plates, with a broad base for both hands.
function stack(name, layers) {
  const model = new THREE.Group();
  model.name = name;
  let height = 0;
  for (const [sx, sz, plates, color] of layers) {
    const part = makeBrick({ sx, sz, plates, color });
    part.position.y = height;
    height += plates * PLATE_H;
    model.add(part);
  }
  model.scale.setScalar(.48);
  model.visible = false;
  return model;
}

export function curatorDeliveries(tenon, pane) {
  const cargo = new THREE.Group();
  cargo.position.set(0, .61, .84);
  cargo.rotation.y = -.36;
  const house = stack('Maison', [[5, 3, 1, '#6f9254'], [4, 2, 1, '#ffdb8b'], [4, 2, 2, '#90c9db'], [4, 2, 1, '#ffdb8b'], [5, 3, 1, '#ac352b'], [3, 3, 1, '#c74734'], [1, 3, 1, '#c74734']]);
  cargo.add(
    house,
    stack('Sapin', [[4, 3, 1, '#dce9ee'], [2, 2, 2, '#845635'], [5, 3, 2, '#206647'], [3, 3, 2, '#378457'], [1, 1, 3, '#58a064']]),
    stack('Phare', [[4, 3, 1, '#397d9e'], [2, 2, 3, '#f9f1da'], [2, 2, 2, '#bd4036'], [2, 2, 3, '#f9f1da'], [3, 3, 1, '#243d53'], [2, 2, 2, '#ffc14c'], [3, 3, 1, '#243d53']]),
  );

  const start = new THREE.Vector3(), right = new THREE.Vector3(), projected = new THREE.Vector3();
  let startYaw = 0, time = 0;
  function update(dt) {
    if (!pane.active) return;
    if (!cargo.parent) {
      start.copy(tenon.pos);
      startYaw = tenon.root.rotation.y;
      tenon.head.add(cargo);
    }
    time += dt;
    const depth = -projected.copy(start).applyMatrix4(camera.matrixWorldInverse).z;
    const halfWidth = depth * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)) * camera.aspect;
    const startX = projected.copy(start).project(camera).x * halfWidth;
    const outside = -halfWidth - 2.2, behind = (pane.edge * 2 - 1) * halfWidth + 2.2;
    const departure = 1.6;
    const fetchingFirstLoad = time < departure;
    const elapsed = Math.max(0, time - departure);
    const trip = 7;
    const index = Math.floor(elapsed / trip) % cargo.children.length;
    const phase = (elapsed % trip) / trip;
    const loaded = !fetchingFirstLoad && phase < .51;
    let x;
    if (fetchingFirstLoad) x = THREE.MathUtils.lerp(startX, outside, time / departure);
    else if (loaded) x = THREE.MathUtils.lerp(outside, behind, Math.min(phase / .48, 1));
    else x = THREE.MathUtils.lerp(behind, outside, (phase - .51) / .49);

    // Move parallel to the glass at the actor's original floor depth. The pane
    // occludes the actor before the load changes or he turns around.
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    tenon.pos.copy(start).addScaledVector(right, x - startX);
    const yaw = Math.atan2(right.x, right.z) + (loaded ? -.45 : -Math.PI + .18);
    tenon.root.rotation.y = fetchingFirstLoad ? THREE.MathUtils.lerp(startYaw, yaw, Math.min(time / .25, 1)) : yaw;
    tenon.walking = loaded ? 1 : 1.25;
    tenon.carrying = loaded;
    cargo.children.forEach((model, i) => { model.visible = loaded && i === index; });
    if (tenon.walking) markShadow(1);
  }
  function stop() {
    if (!cargo.parent) return;
    cargo.removeFromParent();
    tenon.walking = 0;
    tenon.carrying = false;
  }
  return { update, stop };
}
