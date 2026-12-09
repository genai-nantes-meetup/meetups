import { url } from './assets.js';
import { trainingAdvice } from './training-advice.js';
import { datasetRecord } from './dataset-pages.js';
import { contextPage, hypothesesPage } from './context-lesson.js';
import { skillTitles, skillPages } from './skill-pages.js';
import { kartEvidence } from './kart-scene.js';
import { capGlow } from './cap-reveal.js';

const visual = (file, alt) => `<img src="${url('assets/img/' + file)}" alt="${alt}">`;
const figure = (art, caption, extraClass = '') => `<figure class="ft-figure ${extraClass}">${art}<figcaption>${caption}</figcaption></figure>`;
const entries = rows => `<dl class="ft-entries">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;

const july = 'finetune/CLAUDE.md, premier entraînement du 17 juillet et essai du 4 août. Configuration de juillet dans finetune/remote/train.py au commit e70fe3d5b.';
const jsonlPage = { topic: 'Le fichier JSONL', render: datasetRecord };
const datasetCallout = {
  topic: 'Un plus gros dataset',
  render: beat => `<article class="dataset-callout" data-b="${beat}" data-u="${beat + 1}">
    <h2>IL FAUT UN<br><span>PLUS GROS DATASET&#8239;!!</span></h2>
  </article>`,
};
const contextLesson = { topic: 'Petit modèle, petit contexte', render: contextPage };
const classroom = { topic: 'Trois hypothèses', render: hypothesesPage };
const idea = { topic: classroom.topic, render: () => '' };
const kartPage = {
  topic: 'Les trois lots du dataset', title: 'Le modèle sait-il construire ou récite-t-il la notice ?',
  media: kartEvidence(),
  art: figure(entries([
    ['Entraînement · 80 %', 'Ajuster les poids'],
    ['Validation · 10 %', 'Choisir la meilleure version'],
    ['Test · 10 %', 'Évaluer sur des maquettes inédites'],
  ]), 'Répartition cible par maquette source.'),
  source: 'curator/consolidate-dataset/config/default.json et sampler.ts au commit e70fe3d5b pour la répartition cible de juillet par identifiant de maquette. docs/DATASET-FAMILY-SPLITS.md pour le regroupement des variantes proches par famille. Visuels d’archive : rendu du kart et bilan de l’essai de juillet. Maquette Go-Kart_DC de danycode23, aperçu du corpus STUDIO-513943.',
};

const introduction = [
  {
    topic: 'Le fine-tuning', title: 'Apprendre à produire du BrickIR',
    lead: 'Des consignes et leurs corrigés pour spécialiser un modèle préentraîné.',
    art: figure(`<div class="ft-brief">« Construis un seau avec une anse carrée. »</div>${visual('skill-seau.webp', 'Maquette de référence du seau gris avec son anse.')}`, 'Corrigé · deux pièces'),
    source: 'curator/data/dataset/train.jsonl, ligne 355. Illustration de la cible de l’exercice.',
  },
  {
    topic: 'Le modèle de départ', title: 'Qwen2.5-Coder-7B',
    lead: '7 milliards de paramètres',
    body: 'Un modèle qui sait coder peut-il apprendre à placer des pièces ?',
    art: figure(`<div class="ft-code">1 4 160 64 -160.0001<br>-1 0 0 &nbsp; 0 1 0 &nbsp; 0 0 -1 &nbsp; <b>3001.dat</b></div>`, 'Une pièce de la maquette en LDraw'),
    source: 'Modèle de base de juillet, e70fe3d5b. Fiche du modèle : https://huggingface.co/Qwen/Qwen2.5-Coder-7B . Ligne 13 du fichier LDraw de la maquette, zéros décimaux raccourcis.',
  },
  jsonlPage,
  {
    topic: 'La machine', title: 'Le Mac prépare, le GPU entraîne',
    lead: 'NVIDIA RTX A6000',
    body: '48 Go de VRAM · RunPod',
    art: entries([
      ['Sur le Mac', 'Préparer les JSONL'],
      ['Sur le GPU', 'LoRA sur le modèle chargé en 4 bits'],
      ['Retour sur le Mac', 'Récupérer l’adaptateur'],
    ]),
    source: july + ' Hu et al., LoRA : https://arxiv.org/abs/2106.09685 .',
  },
];

const experiments = [
  {
    topic: 'Premier essai · 17 juillet', title: 'Premier entraînement complet',
    overlay: capGlow,
    media: entries([
      ['Loss de validation', '0,397'],
      ['Facture RunPod · 16 et 17 juillet', '5,26 $ US'],
    ]),
    art: `<div class="ft-big-number">1,02 <span>$ US</span></div>
      <div class="ft-unit">Coût estimé du run terminé</div>
      <p class="ft-equation">2 h 05 × 0,49 $ US/h</p>`,
    source: july + ' Tarif GPU × durée du run réussi = 1,02083 USD. Relevé RunPod, journées UTC des 16 et 17 juillet 2026 : 1,532 + 3,726 = 5,258 USD.',
  },
  kartPage,
  trainingAdvice,
  datasetCallout,
  contextLesson,
  idea,
  classroom,
];

const ldrawTokenization = {
  topic: 'Les tokens spéciaux LDraw',
  render(beat) {
    // Both tokenizers use Ġ for spaces carried by byte-level tokens.
    const row = (label, groups) => {
      const sequence = groups.flatMap(([, tokens]) => tokens);
      const literal = sequence.join('').replaceAll('Ġ', ' ');
      const tokens = groups.map(([field, group]) => `<span class="ft-token-group ${field}">${group.map(token => {
        const text = token.replace(/[Ġ ]/g, '·');
        return `<span class="ft-token${token === 'Ġ' ? ' space' : ''}">${text}</span>`;
      }).join('')}</span>`).join('');
      return `<div class="ft-token-row">
        <h3>${label}</h3><span class="ft-token-count">${sequence.length} tokens</span>
        <code class="ft-code ft-token-line" aria-label="${literal}">${tokens}</code>
      </div>`;
    };
    return `<article class="ft-page" data-b="${beat}" data-u="${beat + 1}">
      <header><p class="skill-id">${this.topic}</p><h2>Une même pièce en LDraw et en BrickIR</h2></header>
      <figure class="ft-token-comparison">
        ${row('Qwen3.5-4B · tokenizer natif', [
          ['', ['1', 'Ġ']],
          ['color', ['2']],
          ['position', ['Ġ', '0', 'Ġ-', '8', 'Ġ', '0']],
          ['', ['Ġ']],
          ['rotation', '1 0 0 0 1 0 0 0 1'.split(/( )/).map(token => token === ' ' ? 'Ġ' : token)],
          ['', ['Ġ']],
          ['part', ['4', '1', '5', '3', '9', '.dat']],
        ])}
        ${row('BrickIR · Qwen3-VL avec notre vocabulaire', [
          ['', ['ADD PART']],
          ['part', ['ĠPlate', '8x8']],
          ['color', ['ĠCOLOR', 'ĠGreen']],
          ['position', ['ĠXYZ', 'Ġ', '0', 'Ġ', '-8', 'Ġ', '0']],
          ['rotation', ['ĠROT', 'ĠIdentity']],
        ])}
      </figure>
      <aside hidden>docs/BRICKIR.md et docs/BRICKIR-EXPERIMENT-REPORT-2026-08-08.md. Ligne LDraw issue du handoff du 6 août. Tokenizer natif Qwen3.5-4B : https://huggingface.co/Qwen/Qwen3.5-4B/blob/1eef1f4e0bc57dec8f814d1e4c714c8e0065d261/tokenizer.json . Tokenizer enrichi : finetune/output/20260829-micro-qwen3vl-coordinates/tokenizer.json. Décomptes sans jetons de début ou de fin.</aside>
    </article>`;
  },
};

export function runPodBudget() {
  return page({
    topic: 'Annexe · Le budget RunPod', title: 'Combien ai-je dépensé sur RunPod ?',
    lead: 'Sur mon relevé, 96,5 % de la dépense vient de la location de GPU.',
    body: 'Août concentre 97,99 $ US sur douze journées facturées. La plus chère, le 10 août, revient à 12,51 $ US.',
    art: figure(`<div class="ft-big-number">114,20 <span>$</span></div>
      <div class="ft-unit">19 journées facturées, du 16 juillet au 11 octobre 2026</div>
      <div class="billing-bar" aria-hidden="true"><i></i><i></i><i></i></div>
      <dl class="billing-breakdown">
        <div><dt>GPU cloud</dt><dd>110,238 $</dd></div>
        <div><dt>Serverless</dt><dd>2,539 $</dd></div>
        <div><dt>Stockage</dt><dd>1,427 $</dd></div>
      </dl>
      <button class="billing-open" type="button" aria-haspopup="dialog" aria-controls="billing-statement">Voir les sous-totaux mensuels</button>`, 'Montants en dollars US sur les lignes visibles du relevé.')
      + `<dialog id="billing-statement" aria-labelledby="billing-title">
          <div class="billing-toolbar"><strong id="billing-title">Coûts RunPod · juillet à octobre 2026</strong>
            <form method="dialog"><button class="billing-close" type="submit">Fermer</button></form></div>
          <div class="billing-scroll"><dl class="billing-breakdown">
            <div><dt>Juillet</dt><dd>8,556 $</dd></div>
            <div><dt>Août</dt><dd>97,991 $</dd></div>
            <div><dt>Octobre</dt><dd>7,657 $</dd></div>
          </dl></div></dialog>`,
    source: 'Capture originale du relevé RunPod. Sous-totaux des journées affichées : juillet 8,556 USD, août 97,991 USD, octobre 7,657 USD. Total 114,204 USD. Part GPU : 110,238 / 114,204. Le relevé agrège les coûts du compte par journée UTC et par service.',
  }, 0);
}

function page({topic, title, lead, body, media, art, source, overlay = ''}, beat) {
  const content = media ?? `<div class="ft-text"><p>${lead}</p>${body ? `<p>${body}</p>` : ''}</div>`;
  return `<article class="ft-page" data-b="${beat}" data-u="${beat + 1}">
    <header><p class="skill-id">${topic}</p><h2>${title}</h2></header>
    <div class="ft-body">${content}<div class="ft-art">${art}</div></div>
    <aside hidden>${source}</aside>${overlay}</article>`;
}

export function trainingIntroduction() {
  return {
    titles: introduction.map(p => p.topic),
    recordBeat: introduction.indexOf(jsonlPage),
    html: introduction.map((item, i) => item.render ? item.render(i) : page(item, i)).join(''),
  };
}

export function trainingChapter() {
  const overviewBeat = experiments.length;
  const after = overviewBeat + 1 + skillTitles.length;
  const titles = [...experiments.map(p => p.topic), 'Les skills du dataset', ...skillTitles, ldrawTokenization.topic];
  return {
    titles, overviewBeat, after, kartBeat: experiments.indexOf(kartPage), adviceBeat: experiments.indexOf(trainingAdvice),
    datasetBeat: experiments.indexOf(datasetCallout), contextBeat: experiments.indexOf(contextLesson),
    ideaBeat: experiments.indexOf(idea), classroomBeat: experiments.indexOf(classroom),
    html: experiments.map((item, i) => item.render ? item.render(i) : page(item, i)).join('') + skillPages(overviewBeat) + ldrawTokenization.render(after),
  };
}
