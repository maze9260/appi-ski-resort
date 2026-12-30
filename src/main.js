import * as THREE from 'three';
import { renderer, scene, camera, controls, resize, updaters } from './core.js';
import { buildAtmosphere } from './atmosphere.js';
import { buildBase } from './base.js';
import { buildTerrain } from './terrain.js';
import { buildPlants } from './plants.js';
import { buildHotel } from './hotel.js';
import { buildGondola } from './gondola.js';
import { buildPlaza } from './plaza.js';
import { buildOnsen } from './onsen.js';
import { buildVillage } from './village.js';
import { buildSnowPlay } from './snowplay.js';
import { buildRail } from './rail.js';
import { buildPeople } from './people.js';
import { initBuntingAnimation } from './kit.js';
import { initViewpoints, setViewpoint, finishTween, getCurrentViewpoint } from './viewpoints.js';
import { initUI } from './ui.js';
import { initTour, tourStart, tourApply, tourDuration, tourInfo } from './tour.js';
import { optimizeStatics } from './optimize.js';
import { resizePost, renderPost, post } from './post.js';

// ---------- build scene ----------
buildAtmosphere();
buildBase(scene);
const { summitY } = buildTerrain(scene);
buildPlants(scene);
buildHotel(scene);
buildGondola(scene, summitY);
buildPlaza(scene);
buildOnsen(scene);
buildVillage(scene);
buildSnowPlay(scene);
buildRail(scene);
buildPeople(scene);
initBuntingAnimation();
optimizeStatics(scene, applyTime);

// ---------- app state ----------
const app = {
  t: 0,
  mode: 'interactive', // 'interactive' | 'export'
  fps: 30,
  paused: false,
};

function applyTime(t, dt) {
  for (let i = 0; i < updaters.length; i++) updaters[i](t, dt);
}

function renderAt(t) {
  applyTime(t, 0);
  renderPost();
}

// ---------- UI & viewpoints ----------
let ui = null;
initViewpoints((v) => { if (ui) ui.setActive(v); });
ui = initUI();
initTour();
function onResize() { resize(); resizePost(); }
onResize();
window.addEventListener('resize', onResize);
if (window.ResizeObserver) {
  new ResizeObserver(() => onResize()).observe(document.documentElement);
}

// ---------- interactive loop ----------
let last = performance.now();
let lastTick = performance.now();
let frameCount = 0;
function tick(dt) {
  if (app.mode === 'interactive' && !app.paused) {
    app.t += dt;
    applyTime(app.t, dt);
    controls.update();
    renderPost();
    frameCount++;
  }
  lastTick = performance.now();
}
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.06, Math.max(0.0001, (now - last) / 1000));
  last = now;
  tick(dt);
});
// hidden-page fallback (rAF is paused when the tab is hidden)
setInterval(() => {
  if (performance.now() - lastTick > 220) {
    last = performance.now() - 40;
    tick(0.04);
  }
}, 60);

// ---------- video export API ----------
let exportState = null;
window.videoExport = {
  runs: ['tour'],
  async begin(run, opts = {}) {
    if (run !== 'tour') throw new Error('unknown run: ' + run);
    const fps = opts.fps || 30;
    finishTween();
    app.mode = 'export';
    app.fps = fps;
    document.body.classList.add('exporting');
    if (ui) ui.close();
    tourStart();
    const frames = Math.round(tourDuration() * fps);
    exportState = { fps, frames };
    renderAt(0);
    return { frames };
  },
  async frame(i) {
    if (!exportState) throw new Error('call begin() first');
    const t = Math.max(0, Math.min(exportState.frames, i)) / exportState.fps;
    tourApply(t, exportState.fps);
    // apply other updaters at the exported time (tour controls the camera)
    applyTime(t, 0);
    renderPost();
  },
  end() {
    if (!exportState) return;
    exportState = null;
    app.mode = 'interactive';
    document.body.classList.remove('exporting');
    const cur = getCurrentViewpoint();
    setViewpoint(cur ? cur.id : 'overview', true);
    last = performance.now();
  },
};

// debug handle for QA
async function postShot(name) {
  const data = renderer.domElement.toDataURL('image/png');
  const blob = await (await fetch(data)).blob();
  const r = await fetch('/__shot/' + name, { method: 'POST', body: blob });
  return r.json();
}
window.__app = {
  app, scene, camera, controls, renderer, setViewpoint, getCurrentViewpoint, post,
  get frameCount() { return frameCount; },
  tourPose(t) {
    const info = tourInfo(t);
    tourApply(t, 30);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    return { info, p: camera.position.toArray(), f: f.toArray() };
  },
  renderAt(t) { applyTime(t, 0); controls.update(); renderPost(); },
  async snap(name) {
    controls.update();
    applyTime(app.t, 0);
    renderPost();
    return postShot(name);
  },
  async snapAt(name, t) {
    tourApply(t, 30);
    applyTime(t, 0);
    renderPost();
    return postShot(name);
  },
  async snapView(name, id, t = 0) {
    setViewpoint(id, true);
    applyTime(t, 0);
    controls.update();
    renderPost();
    return postShot(name);
  },
};
