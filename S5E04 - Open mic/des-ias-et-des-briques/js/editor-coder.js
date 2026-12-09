import * as THREE from 'three';
import { plastic, rbox } from './world.js';
import { makeTrainingCap } from './training-stage.js';

export function createEditorCoder(baby) {
  // Copy the neutral rig before the story starts moving or dressing Petit Pico.
  const body = baby.body.clone();
  const head = body.children[baby.body.children.indexOf(baby.head)];
  const arms = baby.arms.map(arm => body.children[baby.body.children.indexOf(arm)]);
  const cap = makeTrainingCap();
  head.add(cap);
  const stage = new THREE.Scene();
  stage.add(body);
  const light = new THREE.DirectionalLight('#fff5df', 2.4);
  light.position.set(-3, 5, 4);
  stage.add(light, new THREE.HemisphereLight('#ffffff', '#bcced7', 1.9));

  function block(w, h, d, color, x, y, z, radius = .025) {
    const mesh = new THREE.Mesh(rbox(w, h, d, radius), plastic(color));
    mesh.position.set(x, y, z);
    stage.add(mesh);
    return mesh;
  }
  block(1.6, .10, .62, '#b9854e', 0, .40, .51);
  for (const side of [-1, 1]) block(.11, .36, .46, '#805737', side * .66, .18, .52);
  block(1.34, .07, .41, '#526466', 0, .48, .52);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 8; i++) {
      block(.13, .035, .075, '#d4dbd4', (i - 3.5) * .156, .53, .39 + row * .12, .009);
    }
  }
  const camera = new THREE.OrthographicCamera(-1.37, 1.37, 1.37, -1.37, .1, 30);
  camera.position.set(-2.6, 2.2, 4.2);
  camera.lookAt(0, 1.0, .15);
  let renderer;
  return (canvas, wearsCap, stroke = 0) => {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(384, 384, false);
      renderer.toneMapping = THREE.NeutralToneMapping;
    }
    cap.visible = wearsCap;
    arms[0].rotation.set(-1.17 + .29 * stroke, 0, .05);
    arms[1].rotation.set(-1.17 - .29 * stroke, 0, -.05);
    head.rotation.set(.15 + .025 * stroke * stroke, -.10, .025 * stroke);
    renderer.render(stage, camera);
  };
}
