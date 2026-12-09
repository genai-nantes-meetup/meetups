import * as THREE from 'three';
import { C, PLATE_TOP as PT, STUD, makeBrick, makePanel, loadModel, resetPieces, plastic, markShadow, rbox, camera } from './world.js';
import { tw, wait, run, isFast, clock, damp } from './core.js';
import { url } from './assets.js';
import { selectSkill } from './skill-pages.js';
import { startTrainingSimulation, trainingSimulation } from './training-simulation.js';
import { observeTrainingAdvice } from './training-advice.js';
import { createDatasetCascade } from './dataset-cascade.js';
import { createContextLesson } from './context-lesson.js';
import { createKartScene } from './kart-scene.js';
import { createCapReveal, createSlideFloor } from './cap-reveal.js';
import { trainingIntroduction, trainingChapter, runPodBudget } from './finetune-pages.js';
import { curatorBase, curatorPane, curatorWindow } from './curator-window.js';
import { curatorGlass } from './curator-glass.js';
import { curatorDeliveries } from './curator-deliveries.js';
import { wakeupScene } from './wakeup.js';
import { proceduralStory } from './procedural-story.js';
import { createEditorCoder } from './editor-coder.js';
import { createLanguageEditor, editorEnd, editorHtml } from './language-editor.js';
import { openingArtwork } from './opening.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CAM = { pos: [3, 8.5, 22], at: [-0.8, 2.2, 0] };

// French typography: narrow no-break space before ! ? : ; % and inside « ».
export const fr = (s) => s.replace(/ ([!?:;%»])/g, ' $1').replace(/« /g, '« ');

// ---------- small staging helpers ----------
function put(S, obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; S.root.add(obj); return obj; }
function hide(obj) { obj.userData.s0 ??= obj.scale.x; obj.scale.setScalar(0.001); obj.visible = false; return obj; }
async function pop(obj, s = obj.userData.s0 ?? 1, dur = 0.6, delay = 0) {
  if (delay) await wait(delay);
  obj.visible = true; obj.scale.setScalar(0.001);
  await tw(obj.scale, { x: s, y: s, z: s }, { dur, ease: 'outBack' });
  markShadow();
}
async function unpop(obj, dur = 0.4) {
  obj.userData.s0 ??= obj.scale.x;
  await tw(obj.scale, { x: 0.001, y: 0.001, z: 0.001 }, { dur, ease: 'in3' });
  obj.visible = false; markShadow();
}
async function drop(obj, h = 6, dur = 0.9, delay = 0) {
  if (delay) await wait(delay);
  const y = obj.position.y; obj.visible = true; obj.scale.setScalar(1); obj.position.y = y + h;
  await tw(obj.position, { y }, { dur, ease: 'outBounce' });
  markShadow();
}
function fit(holder, max) {
  const s = holder.userData.size;
  holder.scale.setScalar(max / Math.max(s.x, s.z, s.y));
  holder.userData.s0 = holder.scale.x;
  holder.rotation.set(0, 0, 0);
  resetPieces(holder);
  holder.visible = true;
  return holder;
}
function panel(S, opts, x, z, ry = 0) {
  const p = makePanel({ frame: S.night ? C.ink : C.paper, ...opts });
  put(S, p, x, PT, z, ry);
  p.userData.ensure();
  (S.panels ||= []).push(p);
  S.dispose ||= () => dispose(S);
  if (opts.video) (S.videos ||= []).push(p);
  return p;
}
function dispose(S) {
  for (const p of S.panels || []) {
    p.userData.pause?.();
    const m = p.userData.screenMat; m.map?.dispose(); m.map = null;
    if (p.userData.videoEl) { p.userData.videoEl.removeAttribute('src'); p.userData.videoEl.load(); }
  }
}
const at = (S, x, y, z) => S.root.localToWorld(V(x, y, z));

function makePromptCar(S) {
  const car = put(S, new THREE.Group(), 0, PT + .27, -1.8, -.21);
  const chassis = makeBrick({ sx: 8, sz: 3, plates: 2, color: '#253d50' });
  const body = makeBrick({ sx: 8, sz: 3, color: '#e86437' });
  body.position.y = .4;
  const cabin = makeBrick({ sx: 4, sz: 3, plates: 4, color: '#4bafce' });
  cabin.position.set(-.25, 1, 0);
  const beam = makeBrick({ sx: 7, sz: 2, plates: 2, color: '#ffd449' });
  // Enter from above, then slice diagonally through the cabin and the bonnet.
  beam.rotation.set(0, -.47, -.34);
  beam.position.set(.46, 2.94, .46);
  car.add(chassis, body, cabin, beam);
  for (const part of car.children) part.visible = false;
  return { chassis, body, cabin, beam };
}

export function buildStory(E) {
  const { pico, tenon, baby, shot, arrive, el, bump, setHero, toyTo, toyPlace } = E;
  const both = () => [pico, tenon];

  const scenes = [];
  const boatPrompt = 'Génère moi un bateau';
  const carPrompt = 'Essaye avec une voiture';

  async function sendPrompt(text, message) {
    const chat = el('.boat-chat'), draft = el('.chat-draft');
    draft.textContent = '';
    chat.dataset.phase = 'typing';
    await wait(.55);
    await run(1.8, (k) => { draft.textContent = text.slice(0, Math.floor(k * text.length)); });
    await wait(.55);
    chat.dataset.phase = 'sending';
    await wait(.18);
    message.hidden = false;
    draft.textContent = '';
    chat.dataset.phase = 'sent';
  }

  // ======================================================================
  // 0 · Ouverture
  scenes.push({
    id: 'ouverture', label: 'Ouverture', plate: false,
    html: `
      <div class="opening-poster" data-b="0" data-u="2">
        <h1 class="opening-title"><span>Des IAs et des briques</span></h1>
        <p class="opening-subtitle">Le jour où j'ai demandé à l'IA de construire ma maison</p>
        <footer class="opening-billing">
          <p class="opening-credit">Rémi Wetteren · Namstudio · Meetup GenAI Nantes</p>
          <p class="opening-release">EN MEETUP LE 8 DÉCEMBRE 2026 EN 3D</p>
        </footer>
      </div>`,
    async build(S) {
      S.poster = await openingArtwork();
      S.root.add(S.poster.group);
      S.poster.group.visible = false;
    },
    async leave(S) {
      const section = el('.opening-poster').closest('.scene');
      const wash = document.getElementById('opening-wash');
      section.classList.add('opening-exit');
      wash.hidden = false;
      await S.poster.zoomThrough(wash);
      section.classList.remove('opening-exit');
    },
    camera(S) { return S?.poster?.group.visible ? S.poster.view : null; },
    update(S) { if (S?.poster?.group.visible) S.poster.update(); },
    beats: [
      async (S) => {
        for (const toy of both()) { toy.reset(); toy.root.visible = false; }
        // The perspective rig is also used for the characters' gaze.
        shot(0, [0, 4, 21], [0, 4, 0], 0);
        await S.poster.reveal(el('.opening-billing'));
        await Promise.all([
          S.poster.walkIn(pico, -.52, 3.6, 0, .1),
          S.poster.walkIn(tenon, .50, 2.1, .85, -.12),
        ]);
        await pico.wave(1);
      },
      async () => {
        pico.say(fr('Bonjour ! Moi, c’est Pico.'), 2.2);
        await pico.wave(1);
        await tenon.magnify(true);
        tenon.lookAt(V(0, 6.55, -.9));
        await tenon.brows(0.8);
        tenon.say(fr('« Construire » ? Je vais vérifier ça.'));
        await wait(0.8);
        pico.lookAt(tenon.pos.clone().add(V(0, 1.4, 0)));
        await pico.emote('?', 1.2);
        pico.lookAt(null);
      },
    ],
  });

  // ======================================================================
  // 1 · La question
  scenes.push({
    id: 'question', date: '25 juin', label: 'La question',
    beatLabels: { 4: 'Le premier prompt', 5: 'Le deuxième prompt' }, advanceAfter: 5, plate: false, cutIn: true,
    html: `
      <div class="question-story" data-b="0" data-u="4">
        <img class="question-model" data-b="0" data-u="2" src="${url('assets/img/maquette-maison.webp')}" width="1920" height="1440"
          alt="Maquette LEGO d’une maison avec ses terrasses, ses panneaux solaires et son jardin en pente.">
        <div class="question-intro" data-b="0" data-u="1">
          <p class="question-date">25 juin 2026</p>
          <h2>Ma maison<br>en LEGO</h2>
        </div>
        <div class="question-source" data-b="1" data-u="2">
          <h2>La même maison,<br>en <em>.ldr</em></h2>
          <figure class="question-file">
            <figcaption>maison.ldr</figcaption>
            <pre><code><span>0 STUDIOSTEPDESC ----- Fondations maison -----</span>
<span>0 STEP</span>
1 4 160 64 -160.0001  -1 0 0  0 1 0  0 0 -1  <b>3001.dat</b>
1 4  80 64 -160.0001  -1 0 0  0 1 0  0 0 -1  <b>3001.dat</b></code></pre>
          </figure>
          <p>Les deux dernières lignes placent chacune une brique rouge de 2 × 4 tenons dans les fondations.</p>
        </div>
        <div class="question-statement" data-b="2" data-u="3">
          <p><strong>Un LLM, ça génère du texte.</strong> En théorie, il devrait pouvoir générer le <em>.ldr</em> d’une maquette…</p>
        </div>
        <div class="question-final" data-b="3" data-u="4">
          <h2>Peut-on faire des<br>maquettes LEGO <em>en IA&#8239;?</em></h2>
        </div>
      </div>
      <div class="boat-chat" data-b="4" aria-label="Conversation de construction">
        <header class="chat-head"><strong><b aria-hidden="true">›_</b> brick-gen</strong><span>Session locale</span></header>
        <div class="chat-thread">
          <div class="chat-turn boat-turn">
            <div class="chat-user" hidden><small>Vous</small><p>${boatPrompt}</p></div>
            <div class="chat-reply" hidden><small>Pico</small><p>Je te construis ça&#8239;!</p></div>
          </div>
          <div class="chat-turn car-turn" hidden>
            <div class="chat-user" hidden><small>Vous</small><p>${carPrompt}</p></div>
            <div class="chat-reply" hidden><small>Pico</small><p>Je m’occupe des roues&#8239;!</p></div>
          </div>
          <div class="chat-loading" role="status" hidden><i></i>Assemblage des briques…</div>
        </div>
        <div class="chat-composer"><span class="chat-chevron" aria-hidden="true">›</span><span class="chat-draft"></span><span class="chat-send" aria-hidden="true">↑</span></div>
      </div>`,
    build(S) {
      S.view = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
      S.chatting = false;
      S.peek = 0;
      // A deliberately crude hull: two chunky bricks and one square mast.
      const model = new THREE.Group();
      put(S, model, 0, PT + .35, -1.8, -.19);
      S.boat = model;
      S.car = makePromptCar(S);
      S.boatBricks = [
        makeBrick({ sx: 8, sz: 4, color: '#356fa7' }),
        makeBrick({ sx: 6, sz: 2, color: C.brick }),
        makeBrick({ sx: 2, sz: 2, plates: 9, color: '#e8ba6d' }),
      ];
      S.boatBricks.forEach((brick, i) => {
        brick.position.y = .6 * i;
        brick.visible = false;
        model.add(brick);
      });
    },
    camera(S) { return S?.view; },
    update(S) {
      if (!S?.view) return;
      const height = S.chatting ? 8.2 : 10.4;
      const halfWidth = height * innerWidth / innerHeight / 2;
      S.view.top = height / 2; S.view.bottom = -S.view.top;
      S.view.right = halfWidth; S.view.left = -halfWidth;
      S.view.position.copy(E.W(S.si, 0, S.chatting ? 2.75 : 5.08, 20));
      S.view.updateProjectionMatrix();
      S.view.updateMatrixWorld();
      if (!S.chatting) {
        const center = S.root.parent.position.x;
        tenon.pos.x = center + halfWidth + 1.8 - 1.27 * S.peek;
        tenon.pose.lean = .78 * S.peek;
      }
    },
    async beforeBeat(b) {
      if (b === 4) {
        tenon.say('Bon et bah on va essayer tout ça ...');
        await wait(1.4);
        await run(.65, k => document.body.style.setProperty('--question-dim', k), { ease: 'inOut2' });
      }
    },
    beats: [
      async (S) => {
        document.body.style.removeProperty('--question-dim');
        el('.boat-chat').style.translate = '0 110vh';
        shot(S.si, [0, 4, 21], [0, 4, 0], 0);
        for (const toy of both()) toy.root.visible = false;
        const wash = document.getElementById('opening-wash');
        if (wash.hidden) await wait(1.1);
        else {
          await run(1.1, k => { wash.style.opacity = 1 - k; }, { ease: 'inOut2' });
          wash.hidden = true;
        }
      },
      () => {}, // LDraw excerpt, revealed by data-b.
      () => {}, // The LLM sentence stands alone.
      async (S) => {
        toyPlace(tenon, S.si, 5.2 * innerWidth / innerHeight + 1.8, 2);
        tenon.pos.y = 1.55;
        tenon.headOnly(true);
        tenon.lookAt(at(S, 0, 3, 20));
        await tw(S, { peek: 1 }, { dur: .85, ease: 'outBackSoft' });
      },
      async (S) => {
        for (const toy of both()) { toy.reset(); toy.root.visible = false; }
        const chat = el('.boat-chat'), reply = el('.boat-turn .chat-reply'), loading = el('.chat-loading');
        chat.dataset.turn = 'boat';
        for (const message of chat.querySelectorAll('.chat-user, .chat-reply, .car-turn, .chat-loading')) message.hidden = true;
        S.chatting = true;
        const halfWidth = 4.1 * innerWidth / innerHeight;
        document.body.style.setProperty('--question-dim', 1);
        await wait(1);
        document.body.style.removeProperty('--question-dim');
        await run(.72, k => { chat.style.translate = `0 ${110 * (1 - k)}vh`; }, { ease: 'outBackSoft' });
        await sendPrompt(boatPrompt, el('.boat-turn .chat-user'));
        await wait(.45);

        toyPlace(pico, S.si, -halfWidth * .46, 1, .14);
        pico.root.position.y = PT - 2.1;
        await tw(pico.root.position, { y: PT }, { dur: .85, ease: 'outBackSoft' });
        reply.hidden = false;
        await pico.wave(1);
        loading.hidden = false;
        await wait(1.15);
        loading.hidden = true;
        for (const brick of S.boatBricks) await drop(brick, 1.4, .36);
        pico.say(fr('Regarde ce mât !'));
        await pico.cheer(1);
        await wait(.55);

        toyPlace(tenon, S.si, halfWidth + 1.5, 1);
        await toyTo(tenon, S.si, halfWidth * .46, 1, { run: true, face: -.16 });
        tenon.lookAt(at(S, 0, 1.4, -1.8));
        await tenon.brows(.8);
        tenon.say("C'est nul ...");
      },
      async (S) => {
        pico.hush(); tenon.hush();
        el('.boat-chat').dataset.turn = 'car';
        el('.car-turn').hidden = false;
        await sendPrompt(carPrompt, el('.car-turn .chat-user'));
        await unpop(S.boat);
        el('.car-turn .chat-reply').hidden = false;
        const loading = el('.chat-loading');
        loading.hidden = false;
        await wait(.85);
        loading.hidden = true;

        const { chassis, body, cabin, beam } = S.car;
        await drop(chassis, .9, .45);
        await drop(body, 1.5, .42);
        await drop(cabin, 1.2, .42);
        beam.visible = true;
        await tw(beam.position, { y: 2 }, { dur: .42, ease: 'out3' });
        await wait(.28);
        await tw(beam.position, { y: 1.07 }, { dur: .85, ease: 'inOut3' });
        pico.say(fr('Elle est prête à rouler !'));
        await pico.cheer(1);
        tenon.lookAt(at(S, 0, 1.5, 18));
        await tenon.face(-.04, .24);
        await tenon.facepalm();
        await wait(1.7);
      },
    ],
  });

  // ======================================================================
  // 2 · Premier constat
  scenes.push({
    id: 'constat', label: 'Premier constat', plate: false, cutIn: true,
    html: `
      <div class="finding-page" data-b="0" data-u="1">
        <h2>Petit, moyen, gros modèle…<br><em>même collision.</em></h2>
        <p>J’ai essayé les trois. Aucun ne semble vraiment comprendre le LDraw.
          Dès qu’il faut placer les pièces dans l’espace, les briques se traversent.</p>
      </div>
      <div class="finding-page project-comparison" data-b="1" data-u="2">
        <h2>Je tombe sur <em>deux projets.</em></h2>
        <div class="finding-projects">
          <figure class="project-gpt">
            <div class="project-display">
              <h3>BrickGPT</h3>
              <p><a href="https://avalovelace1.github.io/BrickGPT/" target="_blank" rel="noopener">Voir les exemples de BrickGPT ↗</a></p>
            </div>
            <figcaption>Je regarde les constructions. <strong>Franchement, je les trouve moches.</strong></figcaption>
          </figure>
          <figure class="project-net">
            <div class="project-display">
              <h3>BrickNet</h3>
              <p><a href="https://kulits.github.io/BrickNet/" target="_blank" rel="noopener">Voir les exemples de BrickNet ↗</a></p>
            </div>
            <figcaption><strong>Je n’arrive pas à le faire tourner chez moi.</strong> Du coup, j’ai du mal à me fier aux conclusions.</figcaption>
          </figure>
        </div>
      </div>
      <div class="finding-page finding-question" data-b="2">
        <h2>Est-ce qu’un modèle<br><em>fine-tuné</em> pourrait y arriver&#8239;?</h2>
      </div>`,
    build(S) {
      S.view = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
      S.trappedX = 0;
      S.barrier = hide(put(S, new THREE.Group(), 0, PT + 1.39, 2.45));
      const red = plastic('#e63339');
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.35, .13, 18, 96), red);
      const slash = new THREE.Mesh(rbox(2.7, .24, .18, .075), red);
      slash.rotation.z = -Math.PI / 4;
      S.barrier.add(rim, slash);
      const colors = [C.brick, C.yellow];
      S.pair = colors.map((color) => hide(put(S, makeBrick({ sx: 4, sz: 2, color }), 0, PT, 0, -.18)));
    },
    camera(S) { return S?.view; },
    update(S) {
      if (!S?.view) return;
      const height = 8.8;
      const halfWidth = height * innerWidth / innerHeight / 2;
      S.view.top = height / 2; S.view.bottom = -S.view.top;
      S.view.right = halfWidth; S.view.left = -halfWidth;
      S.view.position.copy(E.W(S.si, 0, height / 2 - .05, 20));
      S.view.updateProjectionMatrix();
      S.view.updateMatrixWorld();
      const center = S.root.parent.position.x;
      S.barrier.position.x = -halfWidth * .53;
      pico.pos.x = center + S.barrier.position.x + S.trappedX;
      tenon.pos.x = center + halfWidth * .53;
    },
    beats: [
      async (S) => {
        shot(S.si, [0, 4, 20], [0, 4, 0], 0);
        const side = 8.8 * innerWidth / innerHeight * .265;
        toyPlace(pico, S.si, -side, 1, .17);
        toyPlace(tenon, S.si, side, 1, -.2);
        tenon.lookAt(at(S, -side, 1.4, 1));
        await wait(.4);
        await pop(S.barrier, 1, .48);
        await pico.emote('!', .36);

        for (const direction of [1, -1]) {
          pico.lookAt(at(S, -side + direction * 2, 1.4, 2));
          await pico.face(direction * .8, .24);
          pico.walking = 1.5;
          await tw(S, { trappedX: direction * .44 }, { dur: .32, ease: 'in3' });
          await Promise.all([
            pico.push(true),
            tw(S.barrier.rotation, { z: direction * -.07 }, { dur: .13 }),
          ]);
          await wait(.2);
          pico.walking = 0;
          await Promise.all([
            pico.push(false),
            tw(S, { trappedX: 0 }, { dur: .3, ease: 'out3' }),
            tw(S.barrier.rotation, { z: 0 }, { dur: .3, ease: 'outBack' }),
          ]);
        }
        await pico.face(.15, .25);
        pico.lookAt(at(S, -side, 2.9, 2.4));
        await pico.jump(.49);
        pico.lookAt(at(S, -side, .4, 4));
        await pico.sad();
      },
      async (S) => {
        await Promise.all([unpop(S.barrier), pico.sad(false)]);
        pico.lookAt(at(S, -2.8, 5.8, 1));
        await tenon.inspect(at(S, -2.8, 5.8, 1), .55);
        tenon.lookAt(at(S, 2.8, 5.8, 1));
      },
      async (S) => {
        await tenon.magnify(false);
        const [base, floating] = S.pair;
        floating.position.set(.7, 2.7, 0);
        floating.rotation.z = -.3;
        pico.lookAt(at(S, 0, 2, 0));
        tenon.lookAt(at(S, 0, 2, 0));
        await Promise.all([pop(base), pop(floating, 1, .5, .15)]);
        // Leave a gap above the studs: the next chapter will test this idea.
        await Promise.all([
          tw(floating.position, { x: 0, y: PT + 1.26 }, { dur: .75 }),
          tw(floating.rotation, { z: 0 }, { dur: .75 }),
          tenon.point(at(S, 0, PT + 1.26, 0)),
        ]);

        // The baby peeks out from behind the two bricks and toddles into view.
        toyPlace(baby, S.si, 0, -.95, .2);
        baby.lookAt(at(S, 1.4, .6, 4));
        await Promise.all([
          toyTo(baby, S.si, .6, 1.6, { speed: 2.5, face: .04 }),
          tw(base.position, { x: -1.55 }, { dur: .8 }),
          tw(floating.position, { x: -1.55, y: PT + .75 }, { dur: .8 }),
          tenon.unpoint(),
        ]);

        const yellowEyes = pico.pos.clone().add(V(0, 1.65, .35));
        const redEyes = tenon.pos.clone().add(V(0, 1.65, .35));
        const blueEyes = baby.pos.clone().add(V(0, .85, .35));
        pico.lookAt(redEyes);
        tenon.lookAt(yellowEyes);
        await Promise.all([
          tw(pico.pose, { lean: -.13, eye: .67 }, { dur: .4 }),
          tw(tenon.pose, { lean: .14, brow: .65 }, { dur: .4 }),
        ]);
        await wait(.45);
        pico.lookAt(blueEyes);
        await tenon.point(blueEyes);
        baby.lookAt(yellowEyes);
        await wait(.55);
        tenon.say('On va en faire un champion.');
        baby.lookAt(redEyes);
        await wait(.32);
        await Promise.all([baby.jump(.27, .42), baby.emote('!', .58)]);
        await tw(baby.pose, { lean: -.14, eye: 1.12, armLx: -1.05, armLz: -.22 }, { dur: .36 });

      },
    ],
  });

  // ======================================================================
  // 3 · Préparer le fine-tuning et constituer le corpus
  const introduction = trainingIntroduction();
  const corpusBeat = introduction.titles.length;
  const simulationBeat = corpusBeat + 1;
  const stopTraining = S => {
    S.simulationPending = false;
    S.simulation?.stop();
    S.simulation = null;
  };
  const closeCorpus = S => {
    S.deliveries.stop();
    S.glass.close();
    S.babyGlance = null;
    S.picoLanded = false;
  };
  // Local gaze targets with irregular holds, including a longer upward stare.
  const babyGlances = [
    [1.45, 1.1, .95], [-.95, .45, .6], [-.4, -1.25, .85],
    [1.7, .2, .95], [.45, 1.8, 1.45], [-1.55, .85, .85], [.08, -.8, .65],
  ];
  scenes.push({
    id: 'corpus', date: 'Juillet', label: 'Chapitre 1 · Le corpus', cutIn: true,
    beatLabels: [...introduction.titles, 'Chapitre 1 · Le corpus', trainingSimulation.topic],
    independentBeats: [simulationBeat],
    html: introduction.html + `
      <div class="col top">
        <p class="kicker" data-b="${corpusBeat}" data-u="${simulationBeat}" style="--d:1.6s"><span class="bk"></span>Chapitre 1 · Juin – juillet</p>
        <h2 class="h2" data-b="${corpusBeat}" data-u="${simulationBeat}" style="--d:1.8s">D'abord, constituer un set d'entrainement</h2>
        <p class="lede" data-b="${corpusBeat}" data-u="${simulationBeat}" style="--d:2.1s">Des MOCs de la communauté BrickLink Studio, extraits, normalisés, validés, rendus et décrits dans mon <strong>Curator</strong>.</p>
        <a class="curator-link" data-b="${corpusBeat}" data-u="${simulationBeat}" style="--d:2.1s" href="${curatorBase}" target="_blank" rel="noopener noreferrer" aria-label="Voir la démo du Curator dans un nouvel onglet">Voir la démo du Curator <span aria-hidden="true">↗</span></a>
      </div>
      ${curatorPane('curator-viewport')}` + trainingSimulation.render(simulationBeat),
    async build(S) {
      S.pA = panel(S, { src: 'assets/img/curator-data.jpg', width: 8.6, aspect: 1.5 }, 3.4, -3.2, -0.12); hide(S.pA);
      S.pB = panel(S, { src: 'assets/img/curator-catalogue.jpg', width: 3.8, aspect: 8 / 9, feet: false, studs: false }, 6.4, 1.0, -.5);
      S.pane = curatorWindow(document.querySelector('#s-corpus'));
      S.glass = curatorGlass(S.pB, S.pane);
      S.deliveries = curatorDeliveries(tenon, S.pane);
      S.dispose = () => { stopTraining(S); closeCorpus(S); dispose(S); };
      S.pB.userData.inner.rotation.x = -1.48;
      S.aimPlane = V();
    },
    exit(S) { stopTraining(S); closeCorpus(S); },
    camera(S) { return S?.simulation?.camera; },
    update(S, dt) {
      if (S?.simulationPending) {
        S.simulationPending = false;
        S.simulation = startTrainingSimulation(el('.training-sim'), S, E);
      }
      if (S?.simulation) {
        S.simulation.update(dt);
        return;
      }
      S?.glass?.update(dt);
      S?.deliveries?.update(dt);
      const glance = S?.babyGlance;
      if (glance) {
        if (clock.t >= glance.until) {
          glance.index = (glance.index + 1) % babyGlances.length;
          glance.until = clock.t + babyGlances[glance.index][2];
        }
        const [x, y] = babyGlances[glance.index];
        baby.root.localToWorld(baby.look.set(x, baby.height + y, 2.7));
        baby.pose.lean = damp(baby.pose.lean, -.07 * x, 4, dt);
        baby.pose.eye = damp(baby.pose.eye, 1.06 + .17 * Math.max(0, y), 7, dt);
      }
      if (S?.picoLanded) {
        const pointer = S.pane.pointer;
        if (pointer) {
          // Aim along the pointer ray, on a plane in front of Pico's face.
          const depth = pico.root.localToWorld(S.aimPlane.set(0, pico.height, 0)).applyMatrix4(camera.matrixWorldInverse).z;
          const z = S.aimPlane.set(0, 0, depth * .64).applyMatrix4(camera.projectionMatrix).z;
          pico.look.set(2 * pointer.x / innerWidth - 1, 1 - 2 * pointer.y / innerHeight, z).unproject(camera);
        } else {
          pico.look.copy(camera.position);
        }
      }
    },
    beats: [
      ...introduction.titles.map((_, beat) => () => {
        if (beat === introduction.recordBeat) el('.dataset-code details').open = false;
      }),
      async (S) => {
        S.pane.trackPointer();
        await arrive(S.si, CAM.pos, CAM.at, {
          pico: [.6, 3.6, 'left'], tenon: [-5.6, 4.0, 'left', .45], baby: [-3.55, 4.8, 'left', .75],
        });
        baby.lookAt(V());
        S.babyGlance = { index: 0, until: clock.t + babyGlances[0][2] };
        await pop(S.pA);
        await toyTo(pico, S.si, 5.8, 2.8, { face: 'none' });
        await pico.facePoint(at(S, 6.4, .4, 1));
        await pico.push(true);
        baby.say(fr('Tout ça pour moi ?'));
        await tw(S.pB.userData.inner.rotation, { x: 0 }, { dur: 1.1, ease: 'outBackSoft' });
        await S.glass.carry(pico);
        await pico.push(false);
        baby.hush();
        await S.glass.passAndPress(pico);
        S.pA.visible = false;
        const floor = at(S, -1.35, PT, 5.7);
        await pico.hopTo(floor.x, floor.y, floor.z, .8);
        await pico.face(.45, .28);
        S.glass.watch([[pico, .70], [baby, .28]]);
        pico.lookAt(camera.position);
        S.picoLanded = true;
      },
      S => {
        closeCorpus(S);
        S.simulationPending = true;
      },
    ],
  });

  // ======================================================================
  // 4 · Fine-tuning
  const training = trainingChapter();
  let observingAdvice = false;

  function hideTrainingStage(S) {
    S.dataset.group.visible = false;
    S.lesson.group.visible = false;
    S.lesson.hide();
    S.plate.visible = true;
  }

  scenes.push({
    id: 'finetune', date: '17 juil.', label: 'Chapitre 2 · Le fine-tuning', cutIn: true,
    advanceAfter: training.ideaBeat,
    independentBeats: [training.contextBeat, training.classroomBeat],
    beatLabels: training.titles,
    html: training.html + curatorPane('kart-curator-viewport'),
    build(S) {
      S.dataset = createDatasetCascade(S, E);
      S.lesson = createContextLesson(S, E);
      S.floor = createSlideFloor(S.si, E);
      S.dispose = () => { S.capReveal?.leave(); S.kart?.leave(); S.dataset.dispose(); S.lesson.dispose(); };
    },
    exit(S) { S.capReveal?.leave(); S.kart?.leave(); hideTrainingStage(S); },
    update(S) {
      if (S?.capReveal?.active) S.capReveal.update();
      if (S?.kart?.active) S.floor.fit();
    },
    camera(S) {
      if (S?.capReveal?.active || S?.kart?.active) return S.floor.camera;
    },
    nextAction(S, beat) {
      if (beat === training.kartBeat && S.kart?.waitingForRemi) return S.kart.playRemi;
    },
    beats: training.titles.map((_, beat) => (S) => {
      if (beat === training.kartBeat) {
        const previousCap = S.capReveal?.leave({ keepPico: true });
        S.kart ??= createKartScene(el('.ft-page.on'), S, E);
        return S.kart.playIntro(previousCap);
      }
      if (beat !== 0) S.capReveal?.leave();
      S.kart?.leave();
      if (beat === training.datasetBeat) return S.dataset.play();
      if (beat === training.contextBeat) return S.lesson.start();
      if (beat === training.ideaBeat) return S.lesson.idea();
      if (beat === training.classroomBeat) return S.lesson.teach();
      if (beat === 0 || S.dataset.group.visible || S.lesson.group.visible) {
        hideTrainingStage(S);
        shot(S.si, CAM.pos, CAM.at, 0);
        for (const toy of [pico, tenon, baby]) { toy.reset(); toy.root.visible = false; }
      }
      if (beat === 0 && !isFast()) {
        S.capReveal ??= createCapReveal(el('.ft-page.on'), S, E);
        return S.capReveal.play();
      }
      if (beat === training.adviceBeat && !observingAdvice) {
        observeTrainingAdvice(el('.training-advice'));
        observingAdvice = true;
      }
      if (beat >= training.overviewBeat && beat < training.after) {
        selectSkill(el('.skill-browser'), beat, !isFast() && !document.body.classList.contains('instant'));
      }
    }),
  });

  // ======================================================================
  // 5 · Inventer un langage
  const editor = createLanguageEditor(el, createEditorCoder(baby));
  const wakeBeat = editor.beats.length;
  const wake = wakeupScene(wakeBeat, el, editor, E.next);
  const procedural = proceduralStory(editor, el, wakeBeat + 1);
  const languageBeats = [...editor.beats, wake.play, ...procedural.beats];
  scenes.push({
    id: 'langages', date: 'Septembre', label: 'Chapitre 3 · Inventer un langage',
    cutIn: true,
    datedBeats: [{ beat: wakeBeat, date: '22 sept.' }],
    replayOnReturn: wakeBeat,
    nextAction: (_, beat) => beat === wakeBeat && wake.waiting ? wake.play : null,
    beforeBeat: beat => { if (beat !== wakeBeat) wake.leave(); },
    build(S) { S.dispose = wake.leave; },
    exit: wake.leave,
    independentBeats: languageBeats.map((_, i) => i),
    renderPreview: (renderer, beat) => {
      if (beat === wakeBeat) wake.render(renderer);
      else if (beat < editorEnd || procedural.hasPreview(beat)) editor.render(renderer);
      else renderer.clear();
      return true;
    },
    html: editorHtml + wake.html + procedural.html,
    beats: languageBeats,
  });

  // ======================================================================
  // 6 · Partir d'un lieu (nuit)
  scenes.push({
    id: 'carte', date: 'Depuis sept.', label: 'Chapitre 4 · Partir d’un lieu', theme: 'night',
    html: `
      <div class="col top">
        <p class="kicker" data-b="0" style="--d:.1s"><span class="bk"></span>Chapitre 4 · En parallèle, depuis septembre</p>
        <h2 class="h2" data-b="0" style="--d:.3s">Ok, c’est quoi la suite&#8239;?</h2>
        <p class="lede" data-b="0" data-u="1" style="--d:.5s">Passer de la carte à une maison qu’on peut construire.</p>
        <div data-b="1" class="stack" style="--d:.3s">
          <div class="chips"><span>Cadastre</span><span>OpenStreetMap</span><span>BD TOPO</span><span>RGE ALTI</span><span>LiDAR HD</span><span>Imagerie IGN</span></div>
          <p class="lede">Une maison de <strong>4,6 m</strong>, une annexe de <strong>2,8 m</strong>, un toit relevé par le LiDAR.</p>
          <p class="lede strong">L’emprise devient des tenons, la hauteur des plaques. Le reste se choisit dans l’atelier.</p>
        </div>
      </div>`,
    async build(S) {
      S.night = true;
      S.v = panel(S, { src: 'assets/video/world.mp4', video: true, width: 12.4, aspect: 1.754, frame: C.ink }, 4.2, -3.2, -0.1); hide(S.v);
      S.zoom = [['map-continents', 1.4, 2.6], ['map-city', 4.6, 1.4], ['map-tiny', 7.8, 0.2]].map(([n, x, z], i) => { const p = panel(S, { src: `assets/img/${n}.jpg`, width: 3.8, aspect: 1.5, frame: C.ink, feet: false }, x, z, -0.2 - i * 0.08); hide(p); return p; });
      S.scape = panel(S, { src: 'assets/img/brickscape.jpg', width: 3.4, aspect: 1.44, frame: C.ink, feet: false }, 0.8, -1.2, 0.2); hide(S.scape);
      // quantised footprint: an L-shaped house rising plate by plate
      S.q = new THREE.Group(); put(S, S.q, 5.6, PT, 1.4, -0.4); S.q.visible = false;
      const cells = []; for (let x = 0; x < 9; x++) for (let z = 0; z < 6; z++) if (!(x > 5 && z > 2)) cells.push([x, z]);
      S.qLayers = [];
      for (let l = 0; l < 10; l++) {
        const lay = new THREE.Group(); lay.position.y = l * 0.2;
        const mesh = new THREE.InstancedMesh(rbox(STUD * 0.98, 0.2, STUD * 0.98, 0.02), plastic(l < 7 ? '#d8cdb4' : C.brick), cells.length);
        const o = new THREE.Object3D();
        cells.forEach(([x, z], i) => { const edge = x === 0 || z === 0 || x === 8 || z === 5 || (x === 5 && z > 2) || (z === 2 && x > 5); o.position.set((x - 4) * STUD, 0.1, (z - 2.5) * STUD); o.scale.setScalar(edge || l === 0 || l > 6 ? 1 : 0.001); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
        mesh.castShadow = true; mesh.receiveShadow = true;
        lay.add(mesh); lay.visible = false; S.q.add(lay); S.qLayers.push(lay);
      }
      S.q.scale.setScalar(1.1);
    },
    beats: [
      async (S) => {
        await arrive(S.si, CAM.pos, CAM.at, { pico: [0.4, 4.0], tenon: [2.4, 4.6, 'run', 0.3] });
        await pop(S.v);
        S.v.userData.play();
        shot(S.si, [6.2, 9.2, 22], [1.4, 3.0, -0.4], 1.6);
        tw(S.v.position, { z: -5.2 }, { dur: 1 });
        await Promise.all([
          ...S.zoom.map((p, i) => pop(p, 1, 0.55, i * 0.35)),
          pop(S.scape, 1, 0.55, 1.2),
        ]);
      },
      async (S) => {
        S.zoom.forEach((p) => unpop(p)); unpop(S.scape);
        shot(S.si, [5.4, 8.4, 20.5], [1.4, 2.0, 0.6], 1.4);
        S.q.visible = true;
        for (const lay of S.qLayers) await drop(lay, 1.2, 0.22);
        await toyTo(tenon, S.si, 1.0, 4.0, { face: 'none' });
        await tenon.inspect(at(S, 5.6, 1, 1.4), 0.8);
        tenon.say(fr('Des mesures. Enfin.'));
        await tenon.faceCamera();
      },
    ],
  });

  // ======================================================================
  // 7 · Make it brick
  function playDemo(clip, title) {
    const video = el('.product-demo video');
    video.setAttribute('aria-label', title);
    video.src = url(`assets/video/${clip}.mp4`);
    video.play().catch(error => { if (error.name !== 'AbortError') console.error(error); });
  }
  function pauseDemo() { el('.product-demo video').pause(); }

  const demos = [
    { label: 'Carte', title: 'Explorer un lieu', clip: 'world' },
    { label: 'Atelier', title: 'Personnaliser la maison', clip: 'builder' },
    { label: 'Notice', title: 'Construire étape par étape', clip: 'montage' },
    { label: 'Panier', title: 'Commander les pièces', clip: 'commande' },
  ];
  scenes.push({
    id: 'produit', date: 'Novembre', label: 'Chapitre 5 · Make it brick',
    plate: false, cutIn: true, independentBeats: demos.map((_, i) => i),
    html: `
      <div class="product-demo">
        <header>
          <h2 class="h2"></h2>
          <nav aria-label="Démos Make it brick">
            ${demos.map(({ label }, i) => `<button type="button" data-demo="${i}">${label}</button>`).join('')}
          </nav>
        </header>
        <video muted playsinline loop></video>
      </div>`,
    beats: demos.map(({ clip, title }, i) => (S) => {
      shot(S.si, CAM.pos, CAM.at, 0);
      const demo = el('.product-demo');
      demo.querySelector('h2').textContent = title;
      demo.querySelectorAll('button').forEach((button, j) => {
        if (i === j) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      playDemo(clip, title);
    }),
    exit: pauseDemo,
    renderPreview() { return true; },
  });

  // ======================================================================
  // 8 · Ce que j'ai appris
  scenes.push({
    id: 'fin', date: '8 déc.', label: 'Ce que j’ai appris',
    cutIn: true, plate: false,
    html: `
      <div class="conclusion-page" data-b="0">
        <h2>Ce que j’ai appris</h2>
        <div class="conclusion-points">
          <article>
            <h3>Dataset</h3>
            <p class="conclusion-key">Qualité, quantité et diversité</p>
          </article>
          <article>
            <h3>Architecture</h3>
            <div class="conclusion-key conclusion-flow">
              <span>IA <small>Planifie</small></span>
              <b aria-hidden="true">→</b>
              <span>Moteur déterministe <small>Exécute</small></span>
            </div>
          </article>
          <article>
            <h3>Fine-tuning</h3>
            <p class="conclusion-key">Simple et abordable pour débuter</p>
            <p>Atteindre de bonnes performances reste difficile.</p>
          </article>
          <article>
            <h3>Petit modèle</h3>
            <p class="conclusion-key">Peut égaler un grand modèle à raisonnement avancé</p>
            <p>Sur une tâche bien cadrée, avec le bon entraînement et les bons outils.</p>
          </article>
        </div>
      </div>`,
    beats: [() => {}],
    renderPreview() { return true; },
  });

  scenes.push({
    id: 'proto', label: 'Ouverture · Brickwright v2', cutIn: true, plate: false,
    html: `
      <div class="product-demo">
        <header>
          <h2 class="h2"><span class="brick">Brickwright v2</span> · Du prompt à la maquette</h2>
          <span class="demo-replay">Relecture accélérée</span>
        </header>
        <video muted playsinline loop></video>
      </div>`,
    beats: [() => playDemo('brickwright-v2', 'L’éditeur Brickwright v2 construit une villa à partir du prompt « build this » et de son image de référence.')],
    exit: pauseDemo,
    renderPreview() { return true; },
  });

  const farewellCast = [pico, baby, tenon];
  scenes.push({
    id: 'merci', label: 'Clôture', cutIn: true, plate: [14, 6],
    html: `
      <div class="farewell" data-b="0">
        <h2 class="h1">Merci pour votre écoute&#8239;!</h2>
        <a href="https://make-it-brick.namstudio.fr" target="_blank" rel="noopener noreferrer">make-it-brick.namstudio.fr</a>
      </div>`,
    beats: [(S) => {
      toyPlace(pico, S.si, -2.05, 0, .12);
      toyPlace(baby, S.si, 0, .55);
      toyPlace(tenon, S.si, 2.05, 0, -.12);
      S.started = clock.t;
    }],
    update(S) {
      if (S?.started === undefined) return;
      if (S.aspect !== camera.aspect) {
        S.aspect = camera.aspect;
        shot(S.si, [0, 3.3, Math.max(8.6, 12.5 / S.aspect)], [0, 1.95, 0], 0);
      }
      const t = clock.t - S.started;
      farewellCast.forEach((toy, i) => {
        const phase = t * (i === 1 ? 6 : 4.4) + i * 1.8;
        const lift = Math.min(1, t * 2.5);
        toy.pose.armLz = -lift * (2.26 + .46 * Math.sin(phase));
        toy.pose.armRz = lift * (2.26 + .46 * Math.sin(phase + .9));
        toy.pose.lean = .045 * Math.sin(phase * .5);
      });
      markShadow(1);
    },
  });

  scenes.push({
    id: 'annexe', label: 'Annexe · Le budget RunPod', cutIn: true, plate: false,
    html: runPodBudget(),
    beats: [() => {}],
  });

  return scenes.map((s) => ({ ...s, html: fr(s.html) }));
}
