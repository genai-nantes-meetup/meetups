import * as THREE from 'three';
import { makeTrainingCap } from './training-stage.js';

export const capGlow = `<div class="cap-reward-glow" aria-hidden="true" hidden>
  <i></i><i></i><i></i><i></i>
</div>`;

export function createSlideFloor(si, { W, PLATE_TOP }) {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 35);
  const viewHeight = 9.6;
  const floorInset = .004;
  camera.position.copy(W(si, 0, PLATE_TOP + viewHeight * (.5 - floorInset), 15));
  camera.top = viewHeight / 2;
  camera.bottom = -camera.top;
  camera.updateMatrixWorld();
  let aspect;
  function fit() {
    const nextAspect = innerWidth / innerHeight;
    if (nextAspect === aspect) return;
    aspect = nextAspect;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  return { camera, fit };
}

export function createCapReveal(page, S, env) {
  const { baby, W, PLATE_TOP, shot, toyPlace, isFast, markShadow, tw, run, wait } = env;
  const glow = page.querySelector('.cap-reward-glow');
  const { camera, fit } = S.floor;
  const cap = makeTrainingCap();
  const seat = cap.position.clone();
  const projected = new THREE.Vector3();
  const landing = new THREE.Vector3();
  const floating = new THREE.Vector3();
  const focus = W(S.si, 0, 1.9, 8);
  let active = false, walkX = 0, gleam = 0;

  function update() {
    fit();
    baby.pos.x = camera.position.x + walkX * (camera.right + 1.1);
    baby.groundY = PLATE_TOP;
    if (!glow.hidden) {
      cap.localToWorld(projected.set(0, .24, 0)).project(camera);
      glow.style.left = `${(projected.x + 1) * 50}vw`;
      glow.style.top = `${(1 - projected.y) * 50}vh`;
      glow.style.opacity = gleam;
    }
  }

  return {
    get active() { return active; }, update,
    async play() {
      if (isFast()) return;
      active = true;
      page.classList.add('cap-reveal-playing');
      S.plate.visible = false;
      shot(S.si, [0, 4, 15], [0, 1, 0], 0);
      toyPlace(baby, S.si, 0, .65, 1.16);
      walkX = -1;
      update();
      baby.busy++;
      baby.walking = 1;
      baby.lookAt(W(S.si, 3, 1.15, 1.8));
      try {
        await run(2.65, k => { walkX = k - 1; }, { ease: 'inOut2' });
        baby.walking = 0;
        baby.lookAt(focus);
        await baby.face(0, .3);

        cap.position.set(0, .82, 1.38);
        cap.scale.setScalar(.72);
        cap.rotation.set(.12, -.3, -.13);
        S.root.add(cap);
        glow.hidden = false;
        await Promise.all([
          tw(baby.pose, { armLz: -2.3, armRz: 2.3, armLx: .26, armRx: .26, eye: 1.2, glee: .45 }, { dur: .72, ease: 'out3' }),
          run(.72, k => {
            cap.position.y = THREE.MathUtils.lerp(.82, 2.32, k);
            cap.scale.setScalar(THREE.MathUtils.lerp(.72, 1.42, k));
            cap.rotation.y = -.3 + k * .6;
            gleam = k;
          }, { ease: 'out3' }),
        ]);
        await run(1.5, k => {
          cap.position.y = 2.32 + Math.sin(Math.PI * k) * .1;
          cap.rotation.y = .3 + Math.sin(Math.PI * 1.45 * k) * .35;
          gleam = .91 + .09 * Math.cos(k * Math.PI * 4);
        });

        floating.copy(cap.position);
        const angle = cap.rotation.y;
        await Promise.all([
          run(.53, k => {
            S.root.worldToLocal(baby.head.localToWorld(landing.copy(seat)));
            cap.position.copy(floating).lerp(landing, k);
            cap.rotation.set(.12 * (1 - k), angle * (1 - k), -.13 * (1 - k));
            cap.scale.setScalar(THREE.MathUtils.lerp(1.42, baby.root.scale.x, k));
            gleam = 1 - k;
          }, { ease: 'inOut3' }),
          tw(baby.pose, { armLz: .12, armRz: -.12, armLx: 0, armRx: 0, eye: 1, glee: 0 }, { dur: .53 }),
        ]);
        glow.hidden = true;
        baby.head.add(cap);
        cap.position.copy(seat);
        cap.rotation.set(0, 0, 0);
        cap.scale.setScalar(1);
        markShadow();
        await wait(.35);
      } finally {
        baby.busy--;
      }
    },
    leave({ keepPico = false } = {}) {
      if (!active) return;
      active = false;
      gleam = 0;
      glow.hidden = true;
      page.classList.remove('cap-reveal-playing');
      if (keepPico) return cap;
      cap.removeFromParent();
      baby.reset();
      baby.root.visible = false;
      S.plate.visible = true;
      markShadow();
    },
  };
}
