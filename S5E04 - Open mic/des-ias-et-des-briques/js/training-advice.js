import { simulatedLosses } from './training-simulation.js';
import { drawTrainingLossChart } from './training-loss-chart.js';

const weightedColors = { training: '#246b87', validation: '#7b4c83' };
const placementFraction = .25;
const placementWeight = 4;

// In this illustration, one token out of four belongs to a placement. The two
// groups retain the same predictions and per-token losses under both rules.
function reweight(point, placementGap) {
  const placementLoss = point.loss + placementGap;
  const extraWeight = placementFraction * (placementWeight - 1);
  return { x: point.x, loss: (point.loss + extraWeight * placementLoss) / (1 + extraWeight) };
}

const validationGaps = [.37, .39, .36, .51, .22];
const weightedLosses = {
  training: simulatedLosses.training.map(lots => lots.map(point =>
    reweight(point, .34 + .08 * Math.exp(-point.x) + .06 * Math.sin(point.x * 1.7)))),
  validation: simulatedLosses.validation.map((point, index) => reweight(point, validationGaps[index])),
  colors: weightedColors,
};

function legendRow(name, colors) {
  return `<tr><th scope="row">${name}</th>
    <td><span class="training-advice-key" style="--curve-color:${colors.training}"></span>Entraînement</td>
    <td><span class="training-advice-key is-validation" style="--curve-color:${colors.validation}"></span>Validation</td></tr>`;
}

export const trainingAdvice = {
  topic: 'Conseils d’entraînement',
  render(beat) {
    return `<article class="ft-page training-advice" data-b="${beat}" data-u="${beat + 1}">
      <header><p class="skill-id">Fine-tuning</p><h2>Conseils pour votre entraînement</h2></header>
      <div class="training-advice-body">
        <figure class="training-advice-plot">
          <h3>Même simulation, deux calculs de loss</h3>
          <table class="training-advice-legend" aria-label="Légende des courbes de loss par pondération">
            <tbody>
              ${legendRow('Règle d’origine', simulatedLosses.colors)}
              ${legendRow('Tokens de placement ×4', weightedColors)}
            </tbody>
          </table>
          <canvas class="training-advice-chart" role="img" aria-label="Quatre courbes simulées sur cinq époques. La validation est la plus basse à l’époque 4 avec le calcul d’origine, et à l’époque 5 avec la nouvelle pondération."></canvas>
          <figcaption>Avec la pondération ×4, le minimum de validation passe de l’époque 4 à la 5.</figcaption>
        </figure>
        <ul class="training-advice-tips">
          <li>Comparez sur le même lot, à pondération identique.</li>
          <li>Variez les constructions.</li>
          <li>Gardez l’époque où la loss de validation est minimale.</li>
        </ul>
      </div>
      <aside hidden>Courbes issues de la simulation du chapitre précédent. Pour l’exemple pondéré, un quart des tokens sont des tokens de placement et leur contribution à la moyenne est multipliée par quatre. Les pertes par groupe sont illustratives. Voir finetune/remote/train.py pour la pondération par token.</aside>
    </article>`;
  },
};

export function observeTrainingAdvice(article) {
  const canvas = article.querySelector('canvas');
  const draw = () => drawTrainingLossChart(canvas, [simulatedLosses, weightedLosses], {
    epochs: simulatedLosses.validation.length,
    ticks: [0, .3, .6, .9, 1.2, 1.5],
  });
  new ResizeObserver(draw).observe(canvas);
  draw();
}
