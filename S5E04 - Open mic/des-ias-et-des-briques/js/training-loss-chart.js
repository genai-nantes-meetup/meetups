import { clamp, lerp } from './core.js';

export const simulationColors = { training: '#245340', validation: '#a33926' };

export function drawTrainingLossChart(canvas, series, {
  epochs, ticks = [0, .3, .6, .9, 1.2], validationWindow, bestEpoch, showLatest = false,
}) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const font = clamp(Math.min(width * .03, height * .071), 11, 22);
  const left = font * 2.55, right = width - font * .85;
  const top = font * .55, bottom = height - font * 2.75;
  const x = epoch => lerp(left, right, epoch / epochs);
  const y = loss => lerp(bottom, top, loss / ticks.at(-1));
  if (validationWindow) {
    const { start, end } = validationWindow;
    ctx.fillStyle = '#eadacd';
    ctx.fillRect(x(start), top, x(end) - x(start), bottom - top);
  }
  if (bestEpoch !== undefined) {
    ctx.fillStyle = '#efdfb3';
    ctx.fillRect(x(bestEpoch - .28), top, x(bestEpoch + .28) - x(bestEpoch - .28), bottom - top + font * .95);
  }
  ctx.font = `400 ${font}px Manrope, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (const tick of ticks) {
    ctx.fillStyle = '#546057';
    ctx.fillText(tick.toFixed(1).replace('.', ','), left - font * .54, y(tick));
    ctx.strokeStyle = '#cccec1';
    ctx.beginPath(); ctx.moveTo(left, y(tick)); ctx.lineTo(right, y(tick)); ctx.stroke();
  }
  ctx.textAlign = 'center';
  for (let step = 1; step <= epochs; step++) {
    ctx.strokeStyle = '#b7beb0';
    ctx.beginPath(); ctx.moveTo(x(step), top); ctx.lineTo(x(step), bottom); ctx.stroke();
    ctx.fillStyle = '#273b33'; ctx.fillText(step, x(step), bottom + font * .85);
  }
  ctx.fillText('Époque', (left + right) / 2, bottom + font * 2.16);

  const line = (points, color, dashed) => {
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = Math.max(2.5, font * .19);
    ctx.lineJoin = 'round';
    ctx.setLineDash(dashed ? [font * .52, font * .34] : []);
    ctx.beginPath();
    points.forEach((point, i) => {
      if (i === 0) ctx.moveTo(x(point.x), y(point.loss));
      else ctx.lineTo(x(point.x), y(point.loss));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  };
  for (const { training, validation, colors } of series) {
    const trainingPoints = training.flat();
    line(trainingPoints, colors.training, false);
    const last = showLatest && trainingPoints.at(-1);
    if (last) {
      ctx.beginPath(); ctx.arc(x(last.x), y(last.loss), font * .23, 0, Math.PI * 2); ctx.fill();
    }
    line(validation, colors.validation, true);
    validation.forEach(({ x: step, loss }) => {
      const cx = x(step), cy = y(loss), radius = font * (step === bestEpoch ? .45 : .34);
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius); ctx.lineTo(cx + radius, cy);
      ctx.lineTo(cx, cy + radius); ctx.lineTo(cx - radius, cy); ctx.closePath(); ctx.fill();
    });
  }
}
