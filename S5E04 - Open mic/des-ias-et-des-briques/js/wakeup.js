import * as THREE from 'three';
import { run, wait, isFast } from './core.js';
import { createWakeRoom } from './wakeup-room.js';

const videoId = 'lCR9epzSNGc';
const title = 'Claude Opus 5.5 builds daydreams that hold together';
const watch = 'https://www.youtube.com/watch?v=' + videoId;
const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;
const takeoff = 7.70;
const impact = 8.37;
const revealAt = 10.65;
const duration = 12.05;

function eyelids(t) {
  // Two hesitant glimpses, then the eyes stay open.
  return .31 * (smooth(t, 1.0, 1.54) - smooth(t, 1.77, 2.04)) +
    .66 * (smooth(t, 2.25, 2.81) - smooth(t, 3.00, 3.22)) + smooth(t, 3.43, 4.20);
}

function makeAlarmSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  const audio = new Audio();
  audio.resume().catch(() => { });
  const gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination);
  const tone = audio.createOscillator();
  tone.type = 'triangle'; tone.frequency.value = 840;
  tone.connect(gain); tone.start();
  let last = false;
  return {
    get suspended() { return audio.state === 'suspended'; },
    update(t) {
      const ring = t > 1.55 && t < impact && (t - 1.55) % 1.18 < .56 && (t - 1.55) % .28 < .14;
      if (ring === last) return;
      last = ring; gain.gain.setTargetAtTime(ring ? .085 : 0, audio.currentTime, .009);
    },
    stop() { gain.disconnect(); tone.stop(); audio.close().catch(() => { }); },
  };
}

export function wakeupScene(beat, el, editor, next) {
  const html = `<div class="wake-scene" data-b="${beat}" data-u="${beat + 1}" aria-label="Le réveil du 22 septembre en vue subjective">
    <button class="wake-start" type="button">▶ Lancer la scène avec le son</button>
    <div class="wake-vignette"></div>
    <div class="wake-lids"></div>
    <div class="wake-dateline"><span></span>22 septembre</div>
    <article class="wake-watch" hidden>
      <header><b><i aria-hidden="true">▶</i> YouTube</b><a href="${watch}" target="_blank" rel="noopener">Ouvrir sur YouTube ↗</a></header>
      <div class="wake-player"><div class="wake-screen"></div>
        <div class="wake-fallback" hidden><p>Le lecteur intégré est indisponible.</p><a href="${watch}" target="_blank" rel="noopener">Regarder la vidéo sur YouTube ↗</a></div>
      </div>
      <footer><div><strong>${title}</strong><span>Claude</span></div>
        <button type="button" class="wake-transport" disabled>Lire</button>
        <button type="button" class="wake-next">Continuer vers « Le déclic » →</button></footer>
    </article>
  </div>`;
  let bedroom, page, panel, releasePlayer, sound, directEntry, time = 0;
  const target = new THREE.Vector3(), fingertip = new THREE.Vector3();
  function pose(t) {
    const { camera, alarm, button, claude, arms, feetShadow } = bedroom;
    const turn = smooth(t, 4.00, 6.20), lean = smooth(t, 5.20, 6.75);
    const head = Math.sin(t * 1.34) * .015;
    const follow = smooth(t, 7.40, 8.15);
    camera.position.set(-1.68 + .88 * turn + .27 * lean, 1.74 + .13 * turn + head + .13 * follow, 3.36 - .39 * lean + .17 * follow);
    target.set(mix(-3.18, .06, turn), mix(2.47, 1.41, turn) + .38 * follow, mix(-2.45, .08, turn));
    camera.up.set(Math.sin(mix(-.14, -.012, turn)), 1, 0);
    camera.lookAt(target);
    camera.fov = 53 - 9 * lean + 3 * follow;

    // Walk around the clock at tabletop height before gathering for one jump.
    const along = smooth(t, 5.95, 7.08);
    const around = smooth(t, 6.77, 7.45);
    const stride = (1.14 * along + .56 * around) * 2 * Math.PI / .36;
    const stepping = smooth(t, 5.95, 6.16) - smooth(t, 7.18, 7.45);
    const walkX = mix(-.18, .96, along);
    const walkZ = mix(-.37, .24, around);
    bedroom.feet.forEach((foot, i) => {
      const swing = Math.sin(stride + (i % 2) * Math.PI) * stepping;
      foot.position.y = .115 + .055 * Math.max(0, swing);
      foot.position.x = foot.userData.restX + .040 * swing;
    });

    // Constant horizontal speed in flight and constant downward acceleration.
    // At contact the cap and the feet travel down together, then stay planted.
    const flight = THREE.MathUtils.clamp((t - takeoff) / (impact - takeoff), 0, 1);
    const arc = 4 * flight * (1 - flight);
    const push = smooth(t, 7.43, 7.61) - smooth(t, 7.61, takeoff);
    const landing = smooth(t, impact, impact + .09) - smooth(t, impact + .09, impact + .32);
    const depression = smooth(t, impact, impact + .085);
    button.position.y = .803 - .052 * depression;
    const ringing = smooth(t, 1.55, 2.12) * (1 - smooth(t, impact - .035, impact));
    alarm.rotation.z = ringing * .032 * Math.sin(t * 48);
    alarm.position.x = -.48 + ringing * .012 * Math.sin(t * 47);

    const squeeze = .105 * push + .095 * landing;
    const gait = .012 * (1 - Math.cos(stride * 2)) * stepping;
    const top = button.position.y + .040;
    claude.visible = t >= 5.95;
    claude.position.set(mix(walkX, -.48, flight), .878 + gait + top * flight + .68 * arc, mix(walkZ, .245, flight));
    claude.scale.set(.86 * (1 + squeeze * .55), .86 * (1 - squeeze), .86);
    claude.rotation.y = .38 * stepping - .50 * smooth(t, 7.20, takeoff) + .51 * smooth(t, 8.65, 9.55);
    // Keep the soles level at takeoff and landing. Bank only in the air.
    claude.rotation.z = .095 * arc;
    const present = smooth(t, 9.55, 10.60);
    arms[0].rotation.z = -.14 - .57 * arc - 1.05 * present;
    arms[1].rotation.z = .14 + .57 * arc + .26 * present;
    feetShadow.visible = claude.visible && flight < 1;
    feetShadow.position.set(claude.position.x, .878, claude.position.z);
    feetShadow.material.opacity = .83 * (1 - flight) * (1 - .65 * arc);
  }

  function mountPlayer(autoplay) {
    if (releasePlayer) return;
    const source = new URL('wake-player.html', document.baseURI);
    source.searchParams.set('play', autoplay ? '1' : '0');
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    // The deck owns pointer and keyboard input, even during playback.
    frame.tabIndex = -1;
    frame.inert = true;
    const screen = panel.querySelector('.wake-screen');
    const fallback = panel.querySelector('.wake-fallback');
    const transport = panel.querySelector('.wake-transport');
    const forward = panel.querySelector('.wake-next');
    const events = new AbortController();
    const options = { signal: events.signal };
    let playing = false, timer;
    function unavailable() {
      clearTimeout(timer);
      frame.remove();
      fallback.hidden = false;
      transport.hidden = true;
    }
    function timeout(ms) {
      clearTimeout(timer);
      timer = setTimeout(unavailable, ms);
    }
    function toggle() {
      if (!transport.disabled && !transport.hidden)
        frame.contentWindow?.postMessage({ type: 'wake-transport', play: !playing }, source.origin);
    }
    window.addEventListener('message', event => {
      if (!frame.isConnected || event.source !== frame.contentWindow || event.origin !== source.origin || event.data?.type !== 'wake-video') return;
      const { state } = event.data;
      if (state === 'loading') { timeout(15000); return; }
      clearTimeout(timer);
      if (state === 'unavailable') { unavailable(); return; }
      if (state === 'ended') { next(); return; }
      if (state === 'ready' && autoplay) timeout(12000);
      playing = state === 'playing';
      transport.disabled = false;
      transport.textContent = playing ? 'Pause' : 'Lire';
    }, options);
    transport.addEventListener('click', toggle, options);
    screen.addEventListener('click', toggle, options);
    forward.addEventListener('click', next, options);
    // The external film opens in its own tab. Returning to the deck resumes the talk.
    panel.addEventListener('click', event => {
      if (event.target.closest('a[target="_blank"]')) {
        setTimeout(() => { if (!events.signal.aborted) next(); }, 0);
      }
    }, options);
    transport.hidden = false;
    transport.disabled = true;
    transport.textContent = 'Lire';
    fallback.hidden = true;
    frame.src = source.href;
    screen.replaceChildren(frame);
    timeout(12000);
    releasePlayer = () => {
      events.abort();
      clearTimeout(timer);
      frame.remove();
    };
  }

  function draw(t, live, still = false) {
    time = t;
    const roomVisible = t >= .85;
    page.toggleAttribute('data-room', roomVisible);
    document.body.style.setProperty('--wake-black', roomVisible ? 0 : directEntry ? 1 : smooth(t, 0, .82));
    if (!roomVisible) return;
    pose(t);
    const open = eyelids(t);
    page.style.setProperty('--wake-aperture', (open * 103).toFixed(2) + '%');
    page.style.setProperty('--wake-date', (smooth(t, 3.65, 4.5) - smooth(t, 5.55, 6.35)).toFixed(3));
    sound?.update(t);
    if (t >= impact && sound) { sound.stop(); sound = null; }
    const show = smooth(t, revealAt, duration);
    panel.hidden = show === 0;
    if (show > 0) {
      // Grow the page out of the raised hand, even after a viewport resize.
      bedroom.camera.updateMatrixWorld();
      bedroom.arms[0].localToWorld(fingertip.set(-.16, 0, .11)).project(bedroom.camera);
      panel.style.transformOrigin = `calc(50% + ${50 * fingertip.x}vw) calc(50% - ${50 * fingertip.y}vh)`;
      panel.style.setProperty('--show', show.toFixed(4));
      if (live || still) mountPlayer(live);
    }
  }

  function leave() {
    sound?.stop(); sound = null;
    releasePlayer?.(); releasePlayer = null;
    page?.removeAttribute('data-room');
    page?.removeAttribute('data-waiting');
    if (panel) panel.hidden = true;
    document.body.style.removeProperty('--wake-black');
  }
  async function play() {
    const fromStartButton = page?.hasAttribute('data-waiting');
    leave();
    page = el('.wake-scene'); panel = page.querySelector('.wake-watch');
    bedroom ??= createWakeRoom();
    directEntry = fromStartButton || document.body.classList.contains('instant');
    if (isFast()) { draw(duration, false, true); return; }
    sound = makeAlarmSound();
    draw(0, true);
    if (sound?.suspended && !navigator.userActivation?.hasBeenActive) {
      // Opening a deep link in a fresh browser may need one gesture for sound.
      await wait(.16);
      if (isFast()) return;
      if (sound.suspended) {
        sound.stop(); sound = null;
        page.setAttribute('data-waiting', '');
        document.body.style.setProperty('--wake-black', 0);
        page.querySelector('.wake-start').focus({ preventScroll: true });
        return;
      }
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const [frame, hold] of [[1, .5], [4.2, 1], [6.2, 1.3], [7.2, .8], [8.43, 1], [10.5, .8]]) {
        draw(frame, true);
        await wait(hold);
        if (isFast()) return;
      }
      draw(duration, true);
      return;
    }
    await run(duration, k => draw(k * duration, !isFast()));
  }
  function render(renderer) {
    if (!bedroom || time < .85) { editor.render(renderer); return; }
    const { camera, room } = bedroom;
    const aspect = innerWidth / innerHeight;
    // Keep the clock and both landing points in view on narrower screens.
    camera.aspect = aspect;
    const normalFov = camera.fov;
    if (aspect < 1.4) camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(normalFov) / 2) * 1.4 / aspect));
    camera.updateProjectionMatrix(); renderer.render(room, camera); camera.fov = normalFov;
  }
  return { html, play, render, leave, get waiting() { return page?.hasAttribute('data-waiting'); } };
}
