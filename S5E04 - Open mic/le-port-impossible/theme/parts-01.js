// parts-01 · fragment 01 (actes 0 à 2)
// demo-live : flux USB de la Vita en direct (plugin udcd_uvc : la console se présente comme une webcam).
//   - touche L sur la slide #demo-live : bascule flux en direct ⇄ boucle de secours ;
//   - ?live dans l'URL : le flux s'ouvre dès que la slide devient active.
// Si aucune caméra n'est trouvée ou si l'accès est refusé, la boucle de secours continue de tourner.
const LIVE_HINT = /vita|uvc|psvita|playstation/i;
let stream = null;

async function openLive(video) {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    // une première demande débloque les libellés des périphériques
    let s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    const vita = cams.find((d) => LIVE_HINT.test(d.label));
    if (vita && s.getVideoTracks()[0]?.getSettings().deviceId !== vita.deviceId) {
      s.getTracks().forEach((t) => t.stop());
      s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: vita.deviceId }, width: { ideal: 960 }, height: { ideal: 544 } }, audio: false });
    }
    stream = s;
    video.dataset.fallback = video.getAttribute('src') || '';
    video.removeAttribute('src');
    video.srcObject = s;
    await video.play().catch(() => {});
    return true;
  } catch (e) {
    console.warn('[p01] flux USB indisponible, boucle de secours', e);
    return false;
  }
}

function closeLive(video) {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  if (video.dataset.fallback) video.setAttribute('src', video.dataset.fallback);
  video.play().catch(() => {});
}

function boot() {
  const slide = document.getElementById('demo-live');
  const video = slide?.querySelector('video');
  if (!slide || !video) return;
  const wantAuto = /[?&]live\b/.test(location.search);
  if (wantAuto) {
    const go = () => { if (slide.hasAttribute('active') && !stream) openLive(video); };
    new MutationObserver(go).observe(slide, { attributes: true, attributeFilter: ['active'] });
    go();
  }
  addEventListener('keydown', (e) => {
    if (e.key !== 'l' && e.key !== 'L') return;
    if (!slide.hasAttribute('active')) return;
    if (stream) closeLive(video); else openLive(video);
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
