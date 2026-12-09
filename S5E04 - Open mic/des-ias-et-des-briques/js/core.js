// Timing core: tweens, waits and "beat contexts" that can be fast-forwarded.
// Every beat runs inside a context. When the presenter clicks before a beat has
// finished, the context becomes stale: running tweens jump to their end and the
// rest of the beat replays instantly, so the next beat always starts from a
// coherent state.

export const clock = { t: 0, dt: 0 };

const EASE = {
  linear: (x) => x,
  in2: (x) => x * x,
  out2: (x) => 1 - (1 - x) * (1 - x),
  inOut2: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  in3: (x) => x * x * x,
  out3: (x) => 1 - Math.pow(1 - x, 3),
  inOut3: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out4: (x) => 1 - Math.pow(1 - x, 4),
  inOut4: (x) => (x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2),
  out5: (x) => 1 - Math.pow(1 - x, 5),
  outBack: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  outBackSoft: (x) => { const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  outElastic: (x) => (x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  outBounce: (x) => {
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  },
};
export const ease = EASE;

class Ctx {
  constructor() { this.stale = false; this.items = new Set(); }
  finish() {
    this.stale = true;
    for (const it of [...this.items]) it.finish();
    this.items.clear();
  }
}

let current = new Ctx();
current.stale = true; // nothing animates before the director starts
export const ctxNow = () => current;
export function newCtx() { current = new Ctx(); return current; }
export function staleCtx() { const c = new Ctx(); c.stale = true; current = c; return c; }

const active = new Set();
export const activeCount = () => active.size;

// tw(target, {prop: value}, {dur, ease, delay, onUpdate})
export function tw(target, to, opts = {}) {
  const ctx = current;
  const { dur = 0.8, delay = 0, onUpdate, onDone } = opts;
  const e = typeof opts.ease === 'function' ? opts.ease : EASE[opts.ease || 'inOut3'];
  const keys = Object.keys(to);
  if (ctx.stale || (dur <= 0 && delay <= 0)) {
    for (const k of keys) target[k] = to[k];
    onUpdate && onUpdate(1);
    onDone && onDone();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const from = {};
    let started = false;
    const item = {
      t0: clock.t + delay,
      step(now) {
        if (now < this.t0) return false;
        if (!started) { for (const k of keys) from[k] = target[k]; started = true; }
        const p = Math.min(1, (now - this.t0) / Math.max(dur, 1e-6));
        const v = e(p);
        for (const k of keys) target[k] = from[k] + (to[k] - from[k]) * v;
        onUpdate && onUpdate(v, p);
        if (p >= 1) { this.done(); return true; }
        return false;
      },
      finish() {
        for (const k of keys) target[k] = to[k];
        onUpdate && onUpdate(1, 1);
        this.done();
      },
      done() {
        if (this.closed) return;
        this.closed = true;
        active.delete(item); ctx.items.delete(item);
        onDone && onDone();
        resolve();
      },
    };
    active.add(item); ctx.items.add(item);
  });
}

// Animate a 0→1 progress value with a callback.
export function run(dur, fn, opts = {}) {
  const o = { p: 0 };
  return tw(o, { p: 1 }, { dur, ease: opts.ease || 'linear', delay: opts.delay || 0, onUpdate: () => fn(o.p) });
}

export function wait(sec) {
  const ctx = current;
  if (ctx.stale || sec <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    const item = {
      t0: clock.t + sec,
      step(now) { if (now >= this.t0) { this.finish(); return true; } return false; },
      finish() { if (this.closed) return; this.closed = true; active.delete(item); ctx.items.delete(item); resolve(); },
    };
    active.add(item); ctx.items.add(item);
  });
}

export const isFast = () => current.stale;

export function tick(dt) {
  clock.dt = dt; clock.t += dt;
  for (const it of [...active]) it.step(clock.t);
}

export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

// Seeded random so replays (back navigation) look identical.
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
