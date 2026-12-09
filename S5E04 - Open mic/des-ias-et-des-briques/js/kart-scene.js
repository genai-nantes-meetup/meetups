import * as THREE from 'three';
import { url } from './assets.js';
import { curatorWindow } from './curator-window.js';
import { makeTrainingCap } from './training-stage.js';

const kartId = 'STUDIO-513943';

export function kartEvidence() {
  return `<figure class="ft-split-evidence">
    <div class="kart-shot">
      <img src="${url('assets/img/kart-juillet.webp')}" alt="Kart généré en juillet, avec deux points d’interrogation à la place des roues.">
    </div>
    <p class="kart-message">Les roues ne correspondent pas à la demande. Le reste du kart forme un assemblage sans pièces qui se chevauchent.</p>
  </figure>`;
}

export function createKartScene(page, S, env) {
  const { baby, tenon, W, PLATE_TOP, shot, wait, isFast, markShadow } = env;
  const { camera, fit } = S.floor;
  const image = page.querySelector('.kart-shot img');
  const pane = curatorWindow(page.closest('.scene'), { modelId: kartId });
  let active = false, waitingForRemi = false, cap;

  function enterFromLeft(toy) {
    const start = camera.position.x + camera.left - 1.5;
    toy.place(start, W(S.si, 0, 0, .65).z, Math.PI / 2);
    toy.groundY = PLATE_TOP;
  }

  function walkAlongFloor(toy, fraction, duration, face) {
    const x = camera.position.x + camera.right * fraction;
    const speed = Math.abs(x - toy.pos.x) / duration;
    return toy.walkTo(x, toy.pos.z, { speed, face });
  }

  function kartPoint() {
    const { left, top, width, height } = image.getBoundingClientRect();
    const x = 2 * (left + width * .55) / innerWidth - 1;
    const y = 1 - 2 * (top + height * .7) / innerHeight;
    return new THREE.Vector3(x, y, 0).unproject(camera).setZ(W(S.si, 0, 0, .92).z);
  }

  return {
    get active() { return active; },
    get waitingForRemi() { return waitingForRemi; },
    async playIntro(previousCap) {
      active = true;
      waitingForRemi = true;
      page.classList.add('kart-playing');
      S.plate.visible = false;
      fit();
      if (!previousCap) {
        shot(S.si, [0, 4, 15], [0, 1, 0], 0);
        enterFromLeft(baby);
      }
      cap = previousCap ?? makeTrainingCap();
      if (!previousCap) baby.head.add(cap);
      await walkAlongFloor(baby, -.28, previousCap ? 1.15 : 1.9, .25);

      baby.say('Regarde, j’ai construit un kart !', 3);
      baby.groundY = null;
      await baby.cheer(1);
      baby.groundY = PLATE_TOP;
      await baby.point(kartPoint());
    },
    async playRemi() {
      waitingForRemi = false;
      enterFromLeft(tenon);
      await Promise.all([
        walkAlongFloor(tenon, -.62, 1.6, .28),
        baby.unpoint(),
      ]);
      baby.lookAt(tenon.pos.clone().add(new THREE.Vector3(0, 1.5, 0)));
      tenon.say('Hop hop hop, ça me dit quelquechose ce truc là ...');
      await Promise.all([tenon.brows(.85), tenon.point(kartPoint())]);
      await wait(2.55);
      tenon.hush();
      await tenon.unpoint();
      if (!isFast()) pane.open();
    },
    leave() {
      if (!active) return;
      active = false;
      waitingForRemi = false;
      pane.close();
      page.classList.remove('kart-playing');
      cap.removeFromParent();
      for (const toy of [baby, tenon]) { toy.reset(); toy.root.visible = false; }
      S.plate.visible = true;
      markShadow();
    },
  };
}
