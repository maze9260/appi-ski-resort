import * as THREE from 'three';
import { camera, controls, onUpdate } from './core.js';

// Each viewpoint: pos (camera), target (orbit centre), optional d:[min,max],
// polar:[min,max] absolute polar angle range, azim:{half} relative azimuth range around initial direction.
export const VIEWPOINTS = [
  { id: 'overview', name: '全景', pos: [28.6, 16.6, 42.5], target: [-0.2, 4.6, 0.2], d: [24, 100] },

  { id: 'section', name: '底座剖面', pos: [5.4, 2.7, 28.0], target: [0.4, 1.4, 14.0], d: [8, 30], polar: [0.95, 1.55], azim: 0.75 },
  { id: 'mountain', name: '前森山與雪道', pos: [17.8, 14.2, 9.5], target: [-2.2, 6.8, -8.6], d: [8, 36], polar: [0.5, 1.5], azim: 0.85 },
  { id: 'gondola', name: '安比纜車', pos: [2.6, 4.6, 4.4], target: [-2.6, 7.0, -7.4], d: [5, 26], polar: [0.55, 1.5], azim: 0.75 },
  { id: 'summit', name: '山頂 APPI 1304', pos: [2.2, 15.7, -7.8], target: [-0.5, 14.9, -12.7], d: [3.5, 14], polar: [0.8, 1.5], azim: 0.9 },
  { id: 'hotel', name: '皇冠假日酒店', pos: [14.2, 6.4, 8.4], target: [4.6, 3.4, -1.3], d: [6, 26], polar: [0.6, 1.5], azim: 0.85 },
  { id: 'rink', name: '安比廣場冰場', pos: [6.9, 3.4, 6.6], target: [3.7, 1.15, 1.7], d: [3, 14], polar: [0.7, 1.5], azim: 0.85 },
  { id: 'onsen', name: '白樺之湯', pos: [-5.4, 4.8, 5.6], target: [-8.9, 1.2, -0.6], d: [4, 16], polar: [0.55, 1.5], azim: 0.8 },
  { id: 'forest', name: '安比之森', pos: [10.4, 5.2, 11.2], target: [9.7, 1.9, 3.9], d: [3.5, 16], polar: [0.6, 1.5], azim: 0.6 },
  { id: 'ranch', name: '安比高原牧場', pos: [7.6, 4.6, 4.6], target: [12.6, 0.9, 0.1], d: [3.5, 15], polar: [0.6, 1.5], azim: 0.8 },
  { id: 'snowplay', name: '雪遊びランド', pos: [1.6, 3.4, 11.6], target: [4.75, 0.55, 7.2], d: [3.5, 14], polar: [0.65, 1.5], azim: 0.85 },
  { id: 'glamping', name: '豪華露營地與牧場之池', pos: [5.0, 3.6, 12.4], target: [9.8, 0.55, 7.8], d: [4, 16], polar: [0.6, 1.5], azim: 0.8 },
  { id: 'village', name: 'ペンション村與 HOUSE APPI', pos: [-1.6, 5.0, 12.8], target: [-8.0, 1.2, 8.2], d: [5, 22], polar: [0.5, 1.5], azim: 0.85 },
  { id: 'station', name: '安比高原駅與列車', pos: [5.6, 3.4, 22.0], target: [-1.0, 1.15, 13.9], d: [4, 24], polar: [0.65, 1.5], azim: 0.85 },
  { id: 'avenue', name: '白樺並木與正門招牌', pos: [1.25, 2.15, 18.8], target: [1.55, 1.4, 11.3], d: [2.5, 13], polar: [0.9, 1.56], azim: 0.45 },
  { id: 'iwate', name: '岩手山遠景', pos: [14.0, 11.8, 15.0], target: [-4.0, 8.6, -14.5], d: [10, 48], polar: [0.5, 1.5], azim: 0.65 },
];

let current = null;
let tween = null;
let onSwitchCb = null;

export function getCurrentViewpoint() { return current; }

function boundsFor(v) {
  const p = new THREE.Vector3(...v.pos);
  const t = new THREE.Vector3(...v.target);
  const off = p.clone().sub(t);
  const r = off.length();
  const phi = Math.acos(THREE.MathUtils.clamp(off.y / r, -1, 1));
  const theta = Math.atan2(off.x, off.z);
  const out = {
    minDistance: v.d ? v.d[0] : 4,
    maxDistance: v.d ? v.d[1] : 80,
    minPolarAngle: v.polar ? v.polar[0] : 0.12,
    maxPolarAngle: v.polar ? Math.min(v.polar[1], Math.PI * 0.495) : Math.PI * 0.495,
    minAzimuthAngle: -Infinity,
    maxAzimuthAngle: Infinity,
    theta, phi, r,
  };
  if (v.azim) {
    out.minAzimuthAngle = theta - v.azim;
    out.maxAzimuthAngle = theta + v.azim;
  }
  return out;
}

function applyBounds(b) {
  controls.minDistance = b.minDistance;
  controls.maxDistance = b.maxDistance;
  controls.minPolarAngle = b.minPolarAngle;
  controls.maxPolarAngle = b.maxPolarAngle;
  controls.minAzimuthAngle = b.minAzimuthAngle;
  controls.maxAzimuthAngle = b.maxAzimuthAngle;
}

export function setViewpoint(id, instant = false, dur = 1.5) {
  const v = VIEWPOINTS.find((x) => x.id === id);
  if (!v) return;
  current = v;
  if (onSwitchCb) onSwitchCb(v);
  const toPos = new THREE.Vector3(...v.pos);
  const toTgt = new THREE.Vector3(...v.target);
  if (instant) {
    camera.position.copy(toPos);
    controls.target.copy(toTgt);
    applyBounds(boundsFor(v));
    controls.update();
    tween = null;
    controls.enabled = true;
    return;
  }
  const fromTgt = controls.target.clone();
  const off = camera.position.clone().sub(fromTgt);
  const fromR = Math.max(off.length(), 0.001);
  const fromPhi = Math.acos(THREE.MathUtils.clamp(off.y / fromR, -1, 1));
  const fromTheta = Math.atan2(off.x, off.z);
  const b = boundsFor(v);
  let dTheta = b.theta - fromTheta;
  while (dTheta > Math.PI) dTheta -= Math.PI * 2;
  while (dTheta < -Math.PI) dTheta += Math.PI * 2;
  tween = {
    t: 0, dur: Math.max(0.35, dur),
    fromTgt, toTgt,
    fromR, toR: b.r,
    fromPhi, toPhi: b.phi,
    fromTheta, dTheta,
    v,
  };
  controls.enabled = false;
}

export function initViewpoints(cb) {
  onSwitchCb = cb;
  setViewpoint('overview', true);
  onUpdate((t, dt) => {
    if (!tween) return;
    const step = Math.min(dt, 0.05);
    tween.t += step;
    const k = Math.min(1, tween.t / tween.dur);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const tgt = tween.fromTgt.clone().lerp(tween.toTgt, e);
    const r = THREE.MathUtils.lerp(tween.fromR, tween.toR, e);
    const phi = THREE.MathUtils.lerp(tween.fromPhi, tween.toPhi, e);
    const theta = tween.fromTheta + tween.dTheta * e;
    camera.position.set(
      tgt.x + r * Math.sin(phi) * Math.sin(theta),
      tgt.y + r * Math.cos(phi),
      tgt.z + r * Math.sin(phi) * Math.cos(theta)
    );
    controls.target.copy(tgt);
    camera.lookAt(tgt);
    if (k >= 1) {
      applyBounds(boundsFor(tween.v));
      tween = null;
      controls.enabled = true;
      controls.update();
    }
  });
}

export function finishTween() {
  if (tween) {
    const v = tween.v;
    camera.position.set(...v.pos);
    controls.target.set(...v.target);
    tween = null;
    applyBounds(boundsFor(v));
    controls.enabled = true;
    controls.update();
  }
}
