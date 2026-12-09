import { url } from './assets.js';

// Verbatim record from the consolidated train.jsonl, line 355.
const bucket = {
  "metadata": {
    "sourceId": "STUDIO-221342-0005",
    "task": "complete",
    "variant": "functional",
    "sourceModelPieces": 2
  },
  "messages": [
    {
      "role": "system",
      "content": "Generate a complete valid construction model in BrickIR 1. Use only canonical part and color names from the catalog; never emit REF identifiers or invent names. Return only BrickIR without Markdown or explanations."
    },
    {
      "role": "user",
      "content": "Build a small rounded bucket with a tapered body and a square arch handle mounted at the top.\nReturn a complete BrickIR 1 model."
    },
    {
      "role": "assistant",
      "content": "BRICKIR 1\nTITLE Small bucket with square handle\nDESCRIPTION Build a small classic bucket with a square overhead handle sitting on top.\n\nCOMMENT Design: traffic-sign\nCOMMENT Extracted from\nSTEP\nADD PART Bucket1x1x1Conical COLOR LightBluishGrey XYZ 30 0 -190 ROT Identity\nADD PART HandleForBucket1x1x1 COLOR DarkBluishGrey XYZ 30 -21 -190 ROT Identity\n"
    }
  ],
  "images": [
    "images/models-clean/STUDIO-221342-0005.webp"
  ]
};

export function datasetRecord(beat) {
  return `
    <article class="dataset-page dataset-record" data-b="${beat}" data-u="${beat + 1}">
      <header><p class="dataset-kicker">Le fichier d’entraînement</p>
        <h2>Que contient une ligne de <code>train.jsonl</code> ?</h2>
        <p>Chaque ligne est un objet JSON indépendant. Ici, tout l’exercice tient dans un seau de deux pièces.</p></header>
      <div class="dataset-record-body">
        <section class="dataset-code">
          <div class="dataset-codehead">train.jsonl · ligne 355 <span>Extrait abrégé et indenté</span></div>
          <pre><code>{
  <b>"metadata"</b>: { "task": "complete", "sourceModelPieces": 2 },
  <b>"messages"</b>: [
    { "role": <i>"system"</i>, "content": "Generate a complete valid construction model in BrickIR 1. …" },
    { "role": <i>"user"</i>, "content": "Build a small rounded bucket with a tapered body and a square arch handle mounted at the top. …" },
    { "role": <i>"assistant"</i>, "content": "BRICKIR 1\\n…\\nADD PART HandleForBucket1x1x1 COLOR DarkBluishGrey XYZ 30 -21 -190 ROT Identity\\n" }
  ],
  <b>"images"</b>: ["${bucket.images[0]}"]
}</code></pre>
          <details><summary>Voir la ligne complète</summary><pre tabindex="0"><code>${JSON.stringify(bucket)}</code></pre></details>
        </section>
        <aside class="dataset-annotation">
          <img src="${url('assets/img/dataset-seau.webp')}" alt="Les six vues du seau et de son anse fournies avec cet exemple.">
          <p><code>system</code> fixe les règles du jeu, ici le format BrickIR et les noms de pièces autorisés.</p>
          <p><code>user</code> demande le seau. <code>assistant</code> contient le corrigé sur lequel le modèle s’entraîne.</p>
        </aside>
      </div>
    </article>`;
}
