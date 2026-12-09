import * as THREE from 'three';
import { url } from './assets.js';
import { run, wait, isFast } from './core.js';
import { loadModel, burst } from './world.js';

const cottage = {
  title: 'Combien de lignes faut-il pour une maison ?', subject: 'Maison · 12 × 10 tenons',
  name: 'Brickwright', file: 'cottage.bw', model: 'bw-cottage', fullCode: true, buildUp: true,
  code: ['brickwright 1', 'model cottage "La maison" seed 7', 'module home', '  house cottage width 12 depth 10', 'end', 'build', '  home = home', 'end'],
  status: '248 pièces', note: 'Le programme fixe le type de maison, ses dimensions et sa graine. Le moteur construit les murs et la toiture.',
};

const inn = {
  title: 'Brickwright 2 · Écrire le plan du bâtiment', subject: 'Auberge à colombages',
  name: 'Brickwright 2', bareheaded: true, file: 'auberge.bw', model: 'bw-auberge', buildUp: true, angle: [-.75, .55, 1.4],
  code: [
    'building.facade margin=2',
    '  ground:',
    '    bay.classic-glazing frame=green',
    '    bay.medieval-portal',
    '    bay.classic-glazing frame=green',
    '  upper:',
    '    bay.medieval-lattice panes=2 infill=white',
    '    bay.medieval-lattice panes=2 infill=white',
  ],
  status: '1 045 pièces', note: 'Le plan réserve le portail au rez-de-chaussée et deux baies à l’étage. Les recettes construisent les assemblages.',
};

function photo(name, alt) {
  return `<img src="${url('assets/img/bw-' + name + '.webp')}" alt="${alt}">`;
}

export function proceduralStory(editor, el, start) {
  const page = (offset, cls, html) => `<div class="bw-page ${cls}" data-b="${start + offset}" data-u="${start + offset + 1}">${html}</div>`;
  const kicker = text => `<p class="kicker"><span class="bk"></span>${text}</p>`;
  const heading = (section, title) => `${kicker(section)}<h2 class="h2">${title}</h2>`;
  const html = [
    page(0, 'bw-break', `${kicker('Le déclic')}
      <h2>L’IA écrit le plan.<br><strong>Le moteur pose les briques.</strong></h2>
      <p>On passe à la génération procédurale. L’IA choisit la forme et les techniques. Le moteur exécute ces choix avec du code déterministe.</p>
      <div class="bw-repeat">Même plan + même graine = même construction</div>`),
    page(3, 'bw-gallery', `${heading('Le corpus', 'Comment les constructeurs ont-ils fait ?')}
      <div class="bw-specimens">
        <figure>${photo('corner','Immeuble d’angle avec commerce au rez-de-chaussée')}<figcaption>Immeuble d’angle <small>STUDIO-43847</small></figcaption></figure>
        <figure>${photo('castle','Château de pierre avec des tours d’angle')}<figcaption>Château fort <small>STUDIO-158340</small></figcaption></figure>
        <figure>${photo('medieval','Façade médiévale avec un étage en bois')}<figcaption>Façade médiévale <small>STUDIO-27761</small></figcaption></figure>
      </div>`),
    page(4, 'bw-inspect', `${heading('Détection · STUDIO-27761', 'Deux fenêtres, un même montage')}
      <div class="bw-inspection"><div class="bw-scan-slot" role="img" aria-label="Les 17 pièces de la baie à croisillons."></div>
        <div class="bw-observation"><h3>Une baie à croisillons</h3><p>Deux cadres cintrés portent chacun une grille. Une traverse en bois les relie.</p>
        <p class="bw-count"><b>17</b> pièces repérées dans la façade</p></div></div>`),
    page(5, 'bw-extraction', `${heading('Extraction', 'Du détail observé à la recette')}
      <div class="bw-pair">
        <figure>${photo('extract','Les cadres et les traverses extraits du fichier d’origine')}<figcaption><b>17 pièces isolées</b><span>Dans la maquette, le mur porte la baie.</span></figcaption></figure>
        <figure>${photo('window','Baie à croisillons avec appui, montants et traverses reconstruits')}<figcaption><b>26 pièces dans la recette</b><span>On reconstruit l’appui et les traverses pour poser la baie ailleurs.</span></figcaption></figure>
      </div>`),
    page(8, 'bw-finale', `${kicker('Brickwright 2')}
      <h2 class="h2">L’auberge à colombages</h2><p>Deux niveaux, un portail maçonné et quatre fenêtres à croisillons sous un toit à lucarnes.</p>
      <div class="bw-final-frame"><div class="bw-final-slot" role="img" aria-label="Auberge complète compilée en 1 045 pièces"></div></div>`),
  ].join('');

  async function inspect() {
    const window = await loadModel('bw-window-selection');
    editor.mount(window, el('.bw-scan-slot'), [.25, .16, 1.5], .68);
  }

  async function showcase() {
    const model = await loadModel(inn.model);
    model.userData.pieces.forEach(p => { p.visible = true; });
    model.rotation.y = 0;
    const page = el('.bw-finale');
    const section = page.parentElement;
    const source = el('.lab-viewport');
    const frame = el('.bw-final-frame');
    const target = el('.bw-final-slot');
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && !isFast();
    const transfer = motion && editor.isShowing(model, source) && !document.body.classList.contains('instant');
    if (transfer) section.classList.add('bw-presenting');
    editor.mount(model, target, inn.angle, .73);

    function place(t) {
      if (transfer) {
        const from = source.getBoundingClientRect(), to = frame.getBoundingClientRect();
        const dx = (from.left - to.left) * (1 - t), dy = (from.top - to.top) * (1 - t);
        const sx = THREE.MathUtils.lerp(from.width / to.width, 1, t);
        const sy = THREE.MathUtils.lerp(from.height / to.height, 1, t);
        target.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
        section.style.setProperty('--bw-editor-opacity', 1 - THREE.MathUtils.smoothstep(t, 0, .52));
        section.style.setProperty('--bw-caption-opacity', THREE.MathUtils.smoothstep(t, .45, 1));
      }
      editor.setZoom(THREE.MathUtils.lerp(1, .73 / .65, t));
      model.rotation.y = -.26 * t;
    }

    try {
      place(transfer ? 0 : 1);
      if (transfer) await run(1.65, place, { ease: 'inOut3' });
    } finally {
      section.classList.remove('bw-presenting');
      target.style.removeProperty('transform');
      section.style.removeProperty('--bw-editor-opacity');
      section.style.removeProperty('--bw-caption-opacity');
    }
    if (!motion || isFast()) return;
    const celebration = new THREE.Group();
    model.add(celebration);
    const { x, y, z } = model.userData.size;
    try {
      for (const side of [-1, 1]) {
        burst(new THREE.Vector3(side * x * .48, y * .38, z * .25), 48,
          { parent: celebration, spread: 8, up: Math.sqrt(44 * y * .64), seed: 19 + side });
      }
      await wait(4.4);
    } finally {
      celebration.removeFromParent();
    }
  }

  const pause = () => {};
  const beats = [
    pause, ...editor.trialBeats(cottage, start), pause, inspect, pause,
    ...editor.trialBeats(inn, start + 1, cottage), showcase,
  ];
  const hasPreview = new Set([1, 2, 4, 6, 7, 8]);
  return { html, beats, hasPreview: beat => hasPreview.has(beat - start) };
}
