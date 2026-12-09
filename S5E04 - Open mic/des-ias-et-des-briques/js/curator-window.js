export const curatorBase = new URL('curator.html', document.baseURI).href;

export function curatorPane(id) {
  return `<div class="curator-window" hidden>
    <div class="curator-grip" role="separator" tabindex="0" aria-label="Largeur de Curator" aria-controls="${id}" aria-orientation="vertical" aria-valuemin="28" aria-valuemax="82" title="Glisser pour redimensionner · flèches gauche et droite"></div>
    <iframe id="${id}" title="Démo du Curator"></iframe>
    <div class="curator-offline" role="status" hidden>
      <strong>Curator est inaccessible</strong>
      <span>Rechargez la démo pour l’afficher.</span>
      <button type="button">Réessayer</button>
    </div>
  </div>`;
}

// The DOM pane owns input. The stage uses its left edge in normalized screen coordinates.
export function curatorWindow(scene, { modelId } = {}) {
  const pane = scene.querySelector('.curator-window');
  const handle = pane.querySelector('[role="separator"]');
  const frame = pane.querySelector('iframe');
  const offline = pane.querySelector('.curator-offline');
  const tour = new URL(curatorBase);
  if (modelId) tour.searchParams.set('model', modelId);
  const origin = tour.origin;
  let fraction = .5, events, timeout, ready, manual, drag, pointer;
  function trackPointer() {
    if (events) return;
    events = new AbortController();
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') pointer = { x: e.clientX, y: e.clientY };
    }, { capture: true, passive: true, signal: events.signal });
  }
  function size(value) {
    fraction = Math.max(.28, Math.min(.82, value));
    scene.style.setProperty('--curator-width', fraction * 100 + '%');
    scene.dataset.compact = String(fraction > .68);
    handle.setAttribute('aria-valuenow', Math.round(fraction * 100));
    handle.setAttribute('aria-valuetext', Math.round(fraction * 100) + ' % de la largeur');
  }
  function explore() {
    manual = true;
    frame.contentWindow?.postMessage('brickgen:explore', origin);
  }
  function connect() {
    ready = false;
    offline.hidden = true;
    clearTimeout(timeout);
    frame.src = tour.href;
    timeout = setTimeout(() => { if (!ready) offline.hidden = false; }, 6500);
  }
  function open() {
    if (!pane.hidden) return;
    trackPointer();
    const options = { signal: events.signal };
    pane.hidden = false;
    size(.5);
    window.addEventListener('message', e => {
      if (e.origin !== origin || e.source !== frame.contentWindow) return;
      if (e.data?.type === 'brickgen:tour-pointer') {
        const { x, y } = e.data;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const rect = frame.getBoundingClientRect();
        pointer = { x: rect.left + x, y: rect.top + y };
        return;
      }
      if (e.data !== 'brickgen:tour-ready') return;
      ready = true;
      clearTimeout(timeout);
      offline.hidden = true;
      frame.contentWindow.postMessage('brickgen:watch-pointer', origin);
      if (manual) explore();
    }, options);
    offline.querySelector('button').addEventListener('click', connect, options);
    handle.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, width: fraction };
      handle.setPointerCapture(e.pointerId);
      pane.classList.add('resizing');
      explore();
    }, options);
    handle.addEventListener('pointermove', e => {
      if (drag?.id === e.pointerId) size(drag.width + (drag.x - e.clientX) / scene.clientWidth);
    }, options);
    handle.addEventListener('lostpointercapture', () => { drag = null; pane.classList.remove('resizing'); }, options);
    handle.addEventListener('keydown', e => {
      const widths = { ArrowLeft: fraction + .05, ArrowRight: fraction - .05, Home: .28, End: .82 };
      if (!(e.key in widths)) return;
      e.preventDefault(); e.stopPropagation();
      explore(); size(widths[e.key]);
    }, options);
    connect();
  }
  function close() {
    if (!events) return;
    events.abort(); events = null;
    clearTimeout(timeout);
    pane.hidden = true; offline.hidden = true;
    pane.classList.remove('resizing');
    frame.removeAttribute('src');
    drag = null; manual = false; pointer = null; size(.5);
  }
  return { trackPointer, open, close, get active() { return !pane.hidden; }, get edge() { return 1 - fraction; }, get pointer() { return pointer; } };
}
