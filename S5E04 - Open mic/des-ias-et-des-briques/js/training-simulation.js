import { clamp, lerp } from './core.js';
import { finaleTiming, makeTrainingStage } from './training-stage.js';
import { drawTrainingLossChart, simulationColors } from './training-loss-chart.js';

const NORMAL_SECONDS = 20 * 60;
const BOOST_SECONDS = 10;
const BOOST_COMPUTE_SECONDS = 3.65;
const SETUP_SECONDS = 3;
const TRAINING_END = NORMAL_SECONDS - finaleTiming.end;
const VALIDATION_SECONDS = 22;
const TRAINING_BATCHES = 240;
const VALIDATION_BATCHES = 30;
const TRAINING_OPS_PER_BATCH = 32e9;
const VALIDATION_OPS_PER_BATCH = 12e9;
const TRAINING_RAMP = .055;
const VALIDATION_LOSSES = [.91, .69, .54, .39, .47];
const BEST = VALIDATION_LOSSES.indexOf(Math.min(...VALIDATION_LOSSES));
const EPOCH_SECONDS = (TRAINING_END - SETUP_SECONDS) / VALIDATION_LOSSES.length;
const SAMPLES = 20;
const FLOW_PARTICLES = 6;

// Invert the accumulated work for a rate that rises gently across each epoch.
function trainingTimeFraction(workFraction) {
  const initialRate = 1 - TRAINING_RAMP;
  return 2 * workFraction / (initialRate + Math.sqrt(initialRate ** 2 + 4 * TRAINING_RAMP * workFraction));
}

const epochs = VALIDATION_LOSSES.map((loss, i) => {
  const start = SETUP_SECONDS + i * EPOCH_SECONDS;
  const end = i === VALIDATION_LOSSES.length - 1 ? TRAINING_END : start + EPOCH_SECONDS;
  const validate = end - VALIDATION_SECONDS;
  const samples = Array.from({ length: SAMPLES }, (_, j) => {
    const lot = Math.round(lerp(1, TRAINING_BATCHES, j / (SAMPLES - 1)));
    const fraction = trainingTimeFraction(lot / TRAINING_BATCHES);
    const x = i + fraction * (validate - start) / EPOCH_SECONDS;
    return { x, time: lerp(start, validate, fraction),
      loss: .15 + .96 * Math.exp(-.62 * x) + .042 * Math.sin(j * 2.6 + i) + .017 * Math.cos(j * 1.9) };
  });
  return { start, validate, end, loss, samples };
});
export const simulatedLosses = {
  training: epochs.map(epoch => epoch.samples),
  validation: epochs.map(({ loss }, index) => ({ x: index + 1, loss })),
  colors: simulationColors,
};
const trainingLosses = simulatedLosses.training.flat();
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const decimal = value => value.toFixed(2).replace('.', ',');
const operationUnits = [
  [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'],
];

function formatOperations(operations) {
  const [divisor, unit] = operationUnits.find(([scale]) => operations >= scale) ?? [1, ''];
  const count = number.format(operations / divisor);
  return unit ? `${count} ${unit}` : count;
}

export const trainingSimulation = {
  topic: 'L’entraînement en direct',
  render(beat) {
    return `<article class="training-sim" data-b="${beat}" data-u="${beat + 1}">
      <header><p class="skill-id">Fine-tuning · simulation</p><h2>Dans un entraînement</h2></header>
      <div class="training-layout">
        <div class="training-inputs">
          <div class="training-dataset">
            <div class="training-pass" role="progressbar" aria-label="Parcours de train.jsonl" aria-valuenow="0"></div>
            <span>Données d’entraînement</span><strong>train.jsonl</strong><small>Consignes et montages corrigés</small>
          </div>
          <div><span>Modèle de base</span><strong>Qwen2.5-Coder-7B</strong><small>Poids de départ figés</small></div>
        </div>
        <div class="training-gpu">
          <div>
            <span class="training-gpu-name">RTX A6000</span>
            <strong><span class="training-ops">0</span> <small>opérations/s</small></strong>
            <small class="training-batches">0 lot/s</small>
          </div>
          <button class="training-upgrade" type="button"><i aria-hidden="true"></i><span>Upgrade</span></button>
        </div>
        <section class="training-monitor" aria-label="Suivi des cinq époques">
          <div class="training-monitor-head">
            <h3>Loss du modèle</h3>
            <div class="training-legend">
              <span><i></i><b>Training loss</b><small>Au fil des lots</small></span>
              <span><i></i><b>Validation loss</b><small>En fin d’époque</small></span>
            </div>
            <div class="training-clock">Temps restant <time class="training-time">20:00</time></div>
          </div>
          <canvas class="training-chart" role="img" aria-label="Courbes simulées de loss d’entraînement et de validation"></canvas>
          <div class="training-phase" role="status"><strong></strong><span></span></div>
        </section>
        <div class="training-stage" role="img" aria-label="Pico pilote le GPU. Petit Pico et Tenon attendent. Deux briques testent leurs assemblages.">
          <span class="training-verdict" hidden></span>
        </div>
        <svg class="training-flow" aria-hidden="true" hidden>
          <path fill="none" />
          ${Array.from({ length: FLOW_PARTICLES }, (_, i) => `<circle r="${[2.5, 3.8, 3][i % 3]}" opacity="0" />`).join('')}
        </svg>
      </div>
    </article>`;
  },
};

// Keep a visible evaluation pause even when the five passes fit into a few seconds.
function boostSchedule(from) {
  const segments = [
    { start: 0, end: SETUP_SECONDS, weight: .35 },
    ...epochs.flatMap(({ start, validate, end }) => [
      { start, end: validate },
      { start: validate, end, weight: .36 },
    ]),
  ].filter(segment => segment.end > from).map(segment => ({ ...segment, start: Math.max(from, segment.start) }));
  const fixed = segments.reduce((total, segment) => total + (segment.weight || 0), 0);
  const training = segments.reduce((total, segment) => total + (segment.weight ? 0 : segment.end - segment.start), 0);
  const trainingBudget = Math.min(BOOST_COMPUTE_SECONDS - fixed, training / 2);
  let elapsed = 0;
  for (const segment of segments) {
    segment.duration = segment.weight ?? trainingBudget * (segment.end - segment.start) / training;
    elapsed += segment.duration;
    segment.until = elapsed;
  }
  segments.push({ start: TRAINING_END, end: NORMAL_SECONDS, duration: BOOST_SECONDS - elapsed, until: BOOST_SECONDS });
  return segments;
}

function boostedClock(segments, elapsed) {
  const segment = segments.find(s => elapsed < s.until);
  if (!segment) return { time: NORMAL_SECONDS, speed: 0 };
  const progress = 1 - (segment.until - elapsed) / segment.duration;
  return {
    time: lerp(segment.start, segment.end, clamp(progress, 0, 1)),
    speed: (segment.end - segment.start) / segment.duration,
  };
}

function lotsPerSecond(epoch, time, speed) {
  if (!epoch || time < epoch.start) return 0;
  if (time >= epoch.validate) return speed * VALIDATION_BATCHES / (epoch.end - epoch.validate);
  const duration = epoch.validate - epoch.start;
  const progress = (time - epoch.start) / duration;
  return speed * TRAINING_BATCHES / duration * (1 + TRAINING_RAMP * (2 * progress - 1));
}

function makeDatasetFlow(layout, card, gpuReadout, gpuInlet) {
  const progressBar = card.querySelector('.training-pass');
  const layer = layout.querySelector('.training-flow');
  const path = layer.querySelector('path');
  const particles = layer.querySelectorAll('circle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)');
  let pathKey, length;

  return (pass, flight) => {
    const progress = pass * (1 - TRAINING_RAMP + TRAINING_RAMP * pass);
    card.style.setProperty('--dataset-progress', `${(progress * 100).toFixed(2)}%`);
    const percent = String(Math.floor(progress * 100));
    if (progressBar.getAttribute('aria-valuenow') !== percent) progressBar.setAttribute('aria-valuenow', percent);

    const active = flight !== undefined && !reducedMotion.matches;
    layer.toggleAttribute('hidden', !active);
    if (!active) return;

    const { left, top } = layout.getBoundingClientRect();
    const source = card.getBoundingClientRect();
    const readoutBottom = gpuReadout.getBoundingClientRect().bottom - top;
    const startX = (portrait.matches ? source.left : source.right) - left;
    const startY = source.top - top + source.height * .68;
    const lane = startX + (portrait.matches ? -left * .45 : (innerWidth * .0225) / 2);
    const endX = gpuInlet.x - left;
    const endY = gpuInlet.y - top;
    const turnY = Math.min(readoutBottom + 4, endY - 12);
    const route = `M ${startX} ${startY} Q ${lane} ${startY} ${lane} ${startY + 22}
      L ${lane} ${turnY} C ${lane} ${lerp(turnY, endY, .55)} ${endX} ${turnY} ${endX} ${endY}`;
    if (route !== pathKey) {
      pathKey = route;
      path.setAttribute('d', route);
      length = path.getTotalLength();
    }
    particles.forEach((particle, i) => {
      const progress = (flight - i * .16) % 1.3;
      const opacity = clamp(Math.min(progress * 15, (1 - progress) * 9), 0, 1);
      particle.setAttribute('opacity', opacity);
      if (!opacity) return;
      const point = path.getPointAtLength(progress * length);
      particle.setAttribute('cx', point.x);
      particle.setAttribute('cy', point.y);
    });
  };
}

function drawSimulationChart(canvas, count, validated, evaluating, selected) {
  let validationWindow;
  if (evaluating >= 0) {
    const { start, validate, end } = epochs[evaluating];
    validationWindow = { start: evaluating + (validate - start) / (end - start), end: evaluating + 1 };
  }
  const training = simulatedLosses.training.map((samples, index) =>
    samples.slice(0, Math.max(0, count - index * SAMPLES)));
  drawTrainingLossChart(canvas, [{
    training, validation: simulatedLosses.validation.slice(0, validated), colors: simulationColors,
  }], { epochs: epochs.length, validationWindow, bestEpoch: selected ? BEST + 1 : undefined, showLatest: true });
}

const finaleStatus = [
  [finaleTiming.pickupStart, 'Le chapeau LoRA prend forme'],
  [finaleTiming.carryStart, 'Pico prend le chapeau'],
  [finaleTiming.placeStart, 'Pico apporte le chapeau à Petit Pico'],
  [finaleTiming.learnStart, 'Pico pose le chapeau sur Petit Pico'],
  [finaleTiming.rebootStart, 'Petit Pico assimile les placements'],
  [finaleTiming.buildStart, 'Petit Pico redémarre…'],
  [finaleTiming.end, 'Petit Pico enchaîne les constructions'],
  [Infinity, 'Entraînement terminé'],
];

export function startTrainingSimulation(article, S, env) {
  const node = name => article.querySelector('.training-' + name);
  const chart = node('chart'), timer = node('time'), operations = node('ops');
  const batches = node('batches');
  const gpuName = node('gpu-name'), button = node('upgrade'), phase = node('phase');
  const signal = new AbortController();
  const started = performance.now();
  let upgrade = null;
  let chartKey, labelKey;
  const stage = makeTrainingStage(node('stage'), S, env);
  const showDatasetFlow = makeDatasetFlow(node('layout'), node('dataset'), node('gpu'), stage.gpuInlet);

  article.dataset.boost = 'false';
  button.disabled = false;
  button.querySelector('span').textContent = 'Upgrade';
  gpuName.textContent = 'RTX A6000';
  button.addEventListener('click', event => {
    event.stopPropagation();
    if (upgrade) return;
    const now = performance.now();
    const elapsed = (now - started) / 1000;
    if (elapsed >= TRAINING_END) return;
    upgrade = { at: now, segments: boostSchedule(elapsed) };
    article.dataset.boost = 'true';
    button.disabled = true;
    button.querySelector('span').textContent = 'Boost actif';
    gpuName.textContent = 'GPU boosté';
    stage.boost();
  }, { signal: signal.signal });

  function update(dt) {
    const now = performance.now();
    const elapsed = Math.max(0, (now - started) / 1000);
    const boostAge = upgrade ? (now - upgrade.at) / 1000 : 0;
    const { time, speed } = upgrade
      ? boostedClock(upgrade.segments, boostAge)
      : { time: Math.min(elapsed, NORMAL_SECONDS), speed: 1 };
    const remaining = Math.max(0, Math.ceil(upgrade ? BOOST_SECONDS - boostAge : NORMAL_SECONDS - elapsed));
    const clock = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
    if (timer.textContent !== clock) timer.textContent = clock;
    const validated = epochs.filter(epoch => time >= epoch.end).length;
    const epoch = epochs[validated];
    const done = !epoch;
    const ready = time >= SETUP_SECONDS;
    const evaluating = !done && time >= epoch.validate;
    const endAge = time === NORMAL_SECONDS ? finaleTiming.end : Math.max(0, time - TRAINING_END);
    const selected = endAge >= 1;
    let label, detail;
    if (!ready) {
      label = 'Chargement des données et du modèle';
      detail = 'L’adaptateur LoRA est prêt à apprendre.';
    } else if (done) {
      label = finaleStatus.find(([end]) => endAge < end)[1];
      detail = selected ? `Tenon retient l’époque ${BEST + 1} · loss de validation minimale (${decimal(epochs[BEST].loss)}).` : 'Tenon compare les cinq points de validation.';
    } else if (evaluating) {
      label = `Époque ${validated + 1}/${epochs.length} · Calcul de la validation`;
      detail = 'Pause de l’entraînement. Le GPU évalue les exemples réservés, poids figés.';
    } else {
      label = `Époque ${validated + 1}/${epochs.length} · Entraînement`;
      detail = 'Le GPU prédit les tokens, les compare au corrigé et ajuste LoRA.';
    }
    if (label !== labelKey) {
      labelKey = label;
      phase.firstElementChild.textContent = label;
      phase.lastElementChild.textContent = detail;
      article.dataset.phase = !ready ? 'setup' : done ? 'done' : evaluating ? 'validation' : 'training';
      batches.title = ready && !done
        ? `Coût simulé par lot · ${formatOperations(evaluating ? VALIDATION_OPS_PER_BATCH : TRAINING_OPS_PER_BATCH)} opérations`
        : '';
      if (done) {
        button.disabled = true;
        button.querySelector('span').textContent = upgrade ? 'Boost utilisé' : 'Upgrade';
      }
    }
    const batchRate = lotsPerSecond(epoch, time, speed);
    const countText = formatOperations(batchRate * (evaluating ? VALIDATION_OPS_PER_BATCH : TRAINING_OPS_PER_BATCH));
    if (operations.textContent !== countText) operations.textContent = countText;
    const batchUnit = !batchRate ? 'lot/s' : evaluating ? 'lots de validation/s' : 'lots d’entraînement/s';
    const batchText = `${number.format(batchRate)} ${batchUnit}`;
    if (batches.textContent !== batchText) batches.textContent = batchText;

    const sampleCount = trainingLosses.filter(sample => time >= sample.time).length;
    const evaluatingAt = evaluating ? validated : -1;
    const width = chart.clientWidth, height = chart.clientHeight, scale = Math.min(devicePixelRatio, 2);
    const drawKey = [width, height, scale, sampleCount, validated, evaluatingAt, selected].join();
    if (drawKey !== chartKey && width > 0 && height > 0) {
      chartKey = drawKey;
      drawSimulationChart(chart, sampleCount, validated, evaluatingAt, selected);
      chart.setAttribute('aria-label', `Loss simulées. ${sampleCount} relevés d’entraînement. ${validated ? 'Validation par époque : ' + epochs.slice(0, validated).map(epoch => decimal(epoch.loss)).join(', ') : 'Validation en attente.'}`);
    }
    stage.update({ dt, elapsed, ready, evaluating, done, endAge, boosted: Boolean(upgrade) });

    const training = ready && !done && !evaluating;
    const passDuration = training ? epoch.validate - epoch.start : 0;
    const passElapsed = training ? time - epoch.start : 0;
    const pass = training ? clamp(passElapsed / passDuration, 0, 1) : Number(ready);
    const flight = training ? passElapsed / Math.min(1.15 * speed, .8 * passDuration) : undefined;
    showDatasetFlow(pass, flight);
  }

  return {
    camera: stage.camera,
    update,
    stop() {
      signal.abort();
      showDatasetFlow(0);
      stage.stop();
    },
  };
}
