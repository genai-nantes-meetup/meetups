// The two short LDraw experiments share their placements with the preview.
// BrickScript 1 uses the small demonstrator. BrickScript 2 and 3 use their compiler outputs.
import * as THREE from 'three';
import { makeBrick, loadModel, U, scene } from './world.js';
import { run } from './core.js';

const plain = [
  { part: 3001, color: 70, x: 0, y: -24, z: 0 },
  { part: 3020, color: 15, x: 0, y: -32, z: 0 },
  { part: 3003, color: 71, x: 20, y: -56, z: 0 },
];
const tangled = [
  plain[0],
  { part: 3001, color: 71, x: -14, y: -30, z: 3, turn: true },
  { part: 3020, color: 15, x: 13, y: -17, z: 10 },
  { part: 3001, color: 28, x: 15, y: -14, z: -4, turn: true },
  { part: 3003, color: 70, x: 20, y: -40, z: -8 },
  { part: 3020, color: 15, x: -7, y: -37, z: 6, turn: true },
  { part: 3003, color: 71, x: 18, y: -32, z: 18 },
];

function ldraw(parts) {
  return ['0 Comptoir de café', ...parts.map(({part, color, x, y, z, turn}) =>
    `1 ${color} ${x} ${y} ${z} ${turn ? '0 0 1 0 1 0 -1 0 0' : '1 0 0 0 1 0 0 0 1'} ${part}.dat`)];
}

const trials = [
  { title: 'Un comptoir de café en LDraw', file: 'comptoir.ldr', name: 'LDraw', parts: tangled,
    code: ldraw(tangled), status: 'Collisions', note: 'La traverse grise passe à travers le comptoir en bois.' },
  { title: 'Et avec trois pièces seulement ?', file: 'comptoir.ldr', name: 'LDraw', parts: plain,
    code: ldraw(plain), status: 'Assemblage valide', note: 'Les trois pièces tiennent. Qui reconnaîtrait un comptoir de café ?' },
  { title: 'Et si on retirait les coordonnées ?', file: 'comptoir.ldr', name: 'LDraw', parts: plain,
    code: ldraw(plain), status: 'Hypothèse', note: 'Calculer chaque position semble dépasser le modèle. Et si on lui demandait sur quoi poser chaque pièce ?' },
  { title: 'Les coordonnées reviennent par la fenêtre', file: 'comptoir.bs', name: 'BrickScript 1', parts: plain,
    code: ['brickscript 1', '', 'step "Étape 1" {', '  place 3068b color color_15 as p_003,', '    at column 1 row 7.5 level 0', '  place 3069b color color_28 as p_004,', '    at column 7 row 7 level 0', '  place 3069b color color_15 as p_005,', '    at column 9 row 7 level 0', '  …', '}'],
    status: 'Copie fidèle', note: 'Pour retranscrire le LDraw, on a gardé column, row et level. Sur les 1 942 pièces du test, toutes utilisent cette échappatoire. L’aperçu montre le démonstrateur à trois pièces.' },
  { title: 'On assemble des modules', file: 'coffee_bar.bs2', name: 'BrickScript 2', model: 'coffee-bs2',
    code: ['brickscript 2', '', 'structure {', '  floor on ground, centered', '  counter on floor, at the front', '  worktop on counter, centered', '  backline on floor, at the back', '  machine on backtop, centered', '  grinder on backtop, at the right', '  …', '}'],
    status: 'Structure reconnaissable', note: 'Le comptoir se place devant, la machine derrière. L’ensemble se lit mieux, mais la machine reste sommaire.' },
  { title: 'Chaque face a un nom', file: 'coffee_bar.bs3', name: 'BrickScript 3', model: 'coffee-bs3',
    code: ['brickscript 3', 'model coffee_bar', '', 'ground floor', 'attach counter.bottom to floor.top align front', 'attach worktop.bottom to counter.top align center', '', 'attach grille.back to machine.front align middle', 'attach dial_red.back to machine.front align top,right'],
    status: 'Une piste à creuser', note: 'La grille et le voyant trouvent leur place sur la façade. Il manque encore des détails, mais là, on tient quelque chose.' },
];

function highlight(line, trial) {
  if (trial.name === 'LDraw' && line.startsWith('1 ')) {
    const [, type, color, xyz, rotation, part] = line.match(/^(1) (\d+) ([-\d]+ [-\d]+ [-\d]+) (.+) (\d+\.dat)$/);
    return `${type} ${color} <mark>${xyz}</mark> ${rotation} <em>${part}</em>`;
  }
  return line.replace(/(at column [\d.]+ row [\d.]+ level [\d.]+|\b\w+\.(?:bottom|top|back|front)\b|\bon (?:floor|counter|backtop|ground)\b)/g, '<mark>$1</mark>')
    .replace(/\b(brickscript|brickwright|module|house|build|seed|end|structure|step|place|attach|align|model|ground)\b/g, '<em>$1</em>');
}

export const editorEnd = trials.length * 2;
export const editorHtml = `
  <div class="language-lab" data-phase="intro" data-b="0">
    <p class="kicker"><span class="bk"></span>Chapitre 3 · Inventer un langage</p>
    <h2 class="h2 lab-title"></h2>
    <div class="lab-window">
      <header class="lab-bar"><b><i class="bk"></i> BrickGen Designer</b><span>comptoir de café</span></header>
      <div class="lab-panes">
        <div class="lab-preview"><div class="lab-tab">Aperçu 3D</div><div class="lab-viewport" role="img"></div></div>
        <div class="lab-source"><div class="lab-tab"><b class="lab-file"></b><span class="lab-mode"></span></div><pre></pre><canvas class="lab-coder" role="img" aria-label="Petit Pico au clavier"></canvas></div>
      </div>
      <footer><b></b><span></span></footer>
    </div>
  </div>`;

const colors = { 15: '#f5f0df', 28: '#a68c65', 70: '#774129', 71: '#919aa2' };
function sample(parts) {
  const root = new THREE.Group();
  for (const { part, color, x, y, z, turn } of parts) {
    const plates = part === 3020 ? 1 : 3;
    const b = makeBrick({ sx: part === 3003 ? 2 : 4, sz: 2, plates, color: colors[color] });
    b.position.set(x * U, (-y - plates * 8) * U, -z * U);
    if (turn) b.rotation.y = Math.PI / 2;
    root.add(b);
  }
  return root;
}

export function createLanguageEditor(el, drawCoder) {
  const stage = new THREE.Scene();
  stage.environment = scene.environment;
  const key = new THREE.DirectionalLight('#fff5df', 2.2);
  key.position.set(-3, 6, 4);
  stage.add(key, new THREE.HemisphereLight('#fffaf0', '#aab5bd', 1.6));
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 100);
  const bounds = new THREE.Box3(), center = new THREE.Vector3(), size = new THREE.Vector3();
  const direction = new THREE.Vector3(.85, .72, 1.5).normalize();
  let model, slot, radius, small, bad;
  function mount(holder, viewport, angle = [.85, .72, 1.5], margin = .73) {
    if (model) stage.remove(model);
    model = holder;
    slot = viewport;
    stage.add(model);
    bounds.setFromObject(model).getCenter(center);
    bounds.getSize(size);
    direction.set(...angle).normalize();
    radius = Math.max(size.x, size.y, size.z) * margin;
    camera.position.copy(center).addScaledVector(direction, Math.max(24, radius * 3));
    camera.lookAt(center);
    camera.zoom = 1;
  }

  async function showTrial(trial, animate, write) {
    if (model) stage.remove(model);
    model = null;
    const code = el('.lab-source pre');
    code.replaceChildren();
    const simple = Boolean(trial.parts);
    if (trial.parts === plain) model = small ??= sample(plain);
    else if (trial.parts === tangled) model = bad ??= sample(tangled);
    else model = await loadModel(trial.model);
    model.rotation.y = 0;
    mount(model, slot, trial.angle, trial.margin);
    code.innerHTML = trial.code.map(line => `<code>${highlight(line, trial) || ' '}</code>`).join('');
    const lines = [...code.children];
    const pieces = simple ? model.children : model.userData.pieces;
    if (trial.buildUp) pieces.sort((a, b) => a.userData.wy - b.userData.wy);
    const duration = trial.buildUp ? 3.8 : 2.4;
    function draw(progress) {
      const cursor = lines.length * progress;
      if (animate) write(progress < 1 ? Math.sin(progress * duration * 2 * Math.PI * 3) : 0);
      lines.forEach((line, i) => {
        line.style.visibility = i <= cursor ? 'visible' : 'hidden';
        line.style.clipPath = i === Math.floor(cursor)
          ? `inset(0 max(0px, calc(100% - ${4 + Math.ceil(trial.code[i].length * (cursor - i))}ch)) 0 0)` : '';
      });
      const shown = simple ? Math.max(0, Math.floor(cursor) - 1) : Math.ceil(pieces.length * progress);
      pieces.forEach((piece, i) => { piece.visible = i < shown; });
    }
    draw(animate ? 0 : 1);
    if (animate) await run(duration, draw);
  }

  // Each title is a presenter-controlled stop. Reconstruct the preceding still
  // so jumping back to a title looks the same as arriving there going forward.
  function trialBeats(trial, index, previous) {
    return [true, false].map(intro => async () => {
      const lab = el('.language-lab');
      const visibleTrial = intro ? previous : trial;
      const canvas = el('.lab-coder');
      const write = stroke => drawCoder(canvas, !trial.bareheaded, stroke);
      write(0);
      el('.lab-bar span').textContent = trial.subject ?? 'comptoir de café';
      lab.dataset.phase = intro ? 'intro' : 'demo';
      lab.dataset.trial = intro ? index - 1 : index;
      el('.lab-title').textContent = trial.title;
      el('.lab-file').textContent = (visibleTrial ?? trial).file;
      el('.lab-mode').textContent = (visibleTrial ?? trial).name + (visibleTrial?.model && !visibleTrial.fullCode ? ' · extrait' : '');
      el('.lab-window footer b').textContent = intro ? '' : trial.status;
      el('.lab-window footer span').textContent = intro ? '' : trial.note;
      slot = el('.lab-viewport');
      slot.setAttribute('aria-label', visibleTrial?.note ?? 'Aperçu vide');
      if (visibleTrial) {
        const animate = !intro && index !== 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
        await showTrial(visibleTrial, animate, write);
      } else {
        if (model) stage.remove(model);
        model = null;
        el('.lab-source pre').replaceChildren();
      }
    });
  }
  const beats = trials.flatMap((trial, i) => trialBeats(trial, i, trials[i - 1]));

  function render(renderer) {
    renderer.clear();
    if (!slot || !model) return;
    const { x, y, width, height } = slot.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    camera.top = radius / Math.min(aspect, 1);
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setViewport(x, innerHeight - y - height, width, height);
    renderer.render(stage, camera);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
  }
  return {
    beats, trialBeats, mount, render,
    isShowing: (holder, viewport) => model === holder && slot === viewport,
    setZoom: zoom => { camera.zoom = zoom; },
  };
}
