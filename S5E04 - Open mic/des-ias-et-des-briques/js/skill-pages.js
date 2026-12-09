// Selected excerpts from curator/data/dataset/train.jsonl, with omissions marked by ….
const skills = [
  {
    task: 'complete', miniature: 'seau', label: 'Construire', title: 'Construire un modèle entier', rows: '355',
    prompt: 'Build a small rounded bucket with a tapered body and a square arch handle mounted at the top.',
    answer: `BRICKIR 1
…
ADD PART Bucket1x1x1Conical COLOR LightBluishGrey XYZ 30 0 -190 ROT Identity
ADD PART HandleForBucket1x1x1 COLOR DarkBluishGrey XYZ 30 -21 -190 ROT Identity`,
    views: [['seau-eclate', 'Les deux pièces du fichier'], ['seau', 'Le seau assemblé']],
  },
  {
    task: 'subassembly', miniature: 'roue', label: 'Isoler un groupe', title: 'Isoler un sous-assemblage', rows: '1 780',
    answer: `GROUP right rear wheel
  ADD PART WheelRim6p4x8 COLOR Red XYZ 0 0 0 ROT Identity
  ADD PART Tyre480x8SingleSmoothType1 COLOR Black XYZ 0 0 0 ROT MATRIX …
END
…
ADD GROUP right rear wheel XYZ 0 0 0 ROT Identity`,
    views: [['buggy', 'Le buggy de départ'], ['roue', 'La roue isolée']],
  },
  {
    task: 'next-step', miniature: 'colonne', label: 'Continuer la notice', title: 'Poursuivre la notice', rows: '568',
    prompt: 'Attach the tall lamp-post column vertically at the center of the base.',
    answer: '+ADD PART Support2x2x7LamppostWith6BaseFlutes COLOR White XYZ 60 -104 80 ROT Identity',
    views: [['socle', 'Étape 1 · le socle en gros plan'], ['colonne', 'Étape 2 · le mât en place']],
  },
  {
    task: 'completion', miniature: 'bureau', label: 'Compléter', title: 'Retrouver la pièce manquante', rows: '2 266',
    prompt: 'MISSING_GROUP:\nkeyboard',
    answer: '+ADD PART Tile1x3 COLOR LightBluishGrey XYZ -10 -8 -30 ROT Identity',
    views: [['bureau-incomplet', 'Le clavier a été retiré'], ['bureau', 'Le clavier à sa place']],
  },
  {
    task: 'modification', miniature: 'cone-brun', label: 'Recolorer', title: 'Changer la couleur d’une pièce', rows: '2 802',
    answer: `-ADD PART Cone2x2Truncated COLOR Orange XYZ 0 -32 0 ROT Identity
+ADD PART Cone2x2Truncated COLOR ReddishBrown XYZ 0 -32 0 ROT Identity`,
    views: [['cone', 'Le cône d’origine'], ['cone-brun', 'Une seule pièce recolorée']],
  },
  {
    task: 'hierarchy', miniature: 'tracteur', label: 'Relier les groupes', title: 'Expliquer ce qui tient sur quoi', rows: '5 350',
    answer: '{"dependencies":[{"before":"chassis_hood_and_wheels","after":"cab_and_exhaust"}]}',
    views: [['tracteur-base', 'Le châssis porte les roues'], ['tracteur', 'La cabine repose sur le châssis']],
  },
  {
    task: 'visual-connection', miniature: 'fleur', label: 'Lire un assemblage', title: 'Reconstituer un assemblage', rows: '14 465',
    image: 'images/focus/fe637f338379bbb53fb2c578.webp',
    answer: `ADD PART Plate1x1RoundWith3Leaves COLOR BrightGreen XYZ 0 0 0 ROT Identity
ADD PART Plate1x1With5Petals COLOR Yellow XYZ 0 -8 0 ROT Y90+Y90+Y90`,
    views: [['vue-fleur', 'La fleur telle que la voit le modèle', true], ['fleur-eclatee', 'Les deux pièces en vue éclatée']],
  },
  {
    task: 'edit-plan', miniature: 'parasol', label: 'Planifier un ajout', title: 'Écrire un plan de modification', rows: '4 588',
    prompt: 'Cap the center of the canopy with the small red round tile.',
    answer: '{"operations":[{"operation":"add","part":"Tile1x1RoundWithGroove","color":"Red","xyz":[10,-144.69,-10],"rotation":"Identity"}]}',
    views: [['vue-parasol', 'Le parasol avant la pose', true], ['parasol', 'La pastille rouge au sommet']],
  },
];

export const skillTitles = skills.map(skill => skill.title);

function excerptString(value) {
  return JSON.stringify(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('\\n', '\\n<br><span class="skill-code-indent" aria-hidden="true"></span>');
}

function skillExcerpt({ rows, prompt, answer, image }) {
  const promptMessage = prompt
    ? `  { <b>"role"</b>: <i>"user"</i>, <b>"content"</b>: ${excerptString(prompt)} },\n`
    : '';
  const imageField = image ? ` <b>"images"</b>: [${excerptString(image)}],\n ` : ' ';
  return `<figure class="skill-excerpt">
    <figcaption><code>train.jsonl</code> · ligne ${rows} <span>Extrait abrégé</span></figcaption>
    <pre><code>{${imageField}<b>"messages"</b>: [
${promptMessage}  { <b>"role"</b>: <i>"assistant"</i>, <b>"content"</b>:
    ${excerptString(answer)} }
] }</code></pre>
  </figure>`;
}

export function skillPages(overviewBeat) {
  const first = overviewBeat + 1;
  const buttons = skills.map(({task, miniature, label, title}, i) => `
    <button type="button" class="skill-choice" data-skill-beat="${first + i}" aria-controls="example-${task}" title="${title}">
      <span class="skill-art${task.startsWith('visual-') ? ' camera-view' : ''}" aria-hidden="true">
        <span class="skill-model" data-model-view="${miniature}"></span>
      </span>
      <span class="skill-caption"><strong>${label}</strong><code>${task}</code></span>
    </button>`).join('');

  const pages = skills.map((skill, i) => {
    const { task, title, views } = skill;
    const beat = first + i;
    const figures = views.map(([view, caption, fromImage]) => `
      <figure class="skill-view${fromImage ? ' training-view' : ''}">
        <div class="skill-viewport" data-model-view="${view}" role="img" aria-label="${caption}"></div>
        <figcaption>${caption}</figcaption>
      </figure>`).join(`<span class="skill-flow" aria-hidden="true">→</span>`);
    return `
      <article id="example-${task}" class="skill-page" data-b="${beat}" data-u="${beat + 1}" aria-labelledby="skill-${task}">
        <header><p class="skill-id"><code>${task}</code>${task.startsWith('visual-') ? ' · série vision de fin août' : ''}</p>
          <h2 id="skill-${task}">${title}</h2></header>
        <div class="skill-views">${figures}</div>
        ${skillExcerpt(skill)}
      </article>`;
  }).join('');

  return `<div class="skill-browser" data-b="${overviewBeat}" data-u="${first + skills.length}" data-layout="gallery">
    <header class="skill-intro"><h2><em>${skills.length}</em> skills du dataset</h2>
      <button type="button" class="skill-start" data-skill-beat="${first}">Parcourir <span aria-hidden="true">→</span></button></header>
    <nav class="skill-menu" aria-label="Skills du dataset">
      <button type="button" class="skill-index" data-skill-beat="${overviewBeat}"><span aria-hidden="true">←</span> Vue d’ensemble</button>
      <div class="skill-choices">${buttons}</div>
    </nav>
    ${pages}
  </div>`;
}

export function selectSkill(browser, beat, animate) {
  const layout = beat === Number(browser.dataset.b) ? 'gallery' : 'menu';
  const choices = [...browser.querySelectorAll('.skill-choice')];
  const move = animate && browser.dataset.layout !== layout && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Keep both the miniature and its caption on screen as their shared button changes shape.
  const parts = move ? [...browser.querySelectorAll('.skill-art, .skill-caption')] : [];
  const before = parts.map(part => part.getBoundingClientRect());
  const keepFocus = browser.contains(document.activeElement);
  browser.dataset.layout = layout;
  browser.classList.toggle('skill-docking', move && layout === 'menu');
  choices.forEach(button => {
    if (Number(button.dataset.skillBeat) === beat) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (keepFocus) {
    const current = browser.querySelector('.skill-choice[aria-current]') || browser.querySelector('.skill-start');
    current.focus({ preventScroll: true });
  }
  parts.forEach(part => part.getAnimations().forEach(animation => animation.cancel()));
  const after = parts.map(part => part.getBoundingClientRect());
  parts.forEach((part, i) => {
    const from = before[i], to = after[i];
    const x = from.left - to.left, y = from.top - to.top;
    part.animate([
      { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})` },
      { transform: 'none' }
    ], { duration: 560, delay: Math.floor(i / 2) * 16, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'backwards' });
  });
}
