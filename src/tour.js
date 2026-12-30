import * as THREE from 'three';
import { camera } from './core.js';
import { clamp, lerp } from './wind.js';

// Camera tour: 15 shots, 96 s. Every pose is a pure function of t (deterministic export).
const TOTAL = 96.0;
const DEG = Math.PI / 180;

const shots = [
  {
    name: '全景推進', t0: 0, t1: 7.5, amt: 0.05,
    p: [[28.6, 16.8, 42.5], [19.5, 11.8, 30.5]],
    g: [[-0.2, 4.6, 0.3], [-1.0, 4.4, 0.0]],
  },
  {
    name: '遠景半圈', t0: 7.5, t1: 15.5, orbit: true,
    o: { cx: 0, cz: 0, r0: 46, r1: 44.5, y0: 21.5, y1: 17.5, a0: 34 * DEG, a1: -128 * DEG },
    g: [[-0.4, 4.4, 0.2], [0.6, 5.0, -2.4]],
  },
  {
    name: '纜車升空', t0: 15.5, t1: 23.5, amt: 0.15,
    p: [[-0.8, 3.4, 3.4], [0.2, 6.0, -0.4], [1.1, 9.2, -3.8], [1.9, 12.9, -6.9]],
    g: [[-4.4, 2.2, -3.0], [-3.8, 4.8, -5.8], [-2.6, 8.2, -8.8], [-1.3, 12.2, -11.4]],
  },
  {
    name: '山頂回望', t0: 23.5, t1: 29.5, amt: 0.2,
    p: [[3.6, 15.5, -7.2], [4.2, 15.8, -9.0], [3.4, 16.4, -11.2], [1.6, 17.2, -12.9]],
    g: [[-0.5, 14.9, -12.4], [-0.5, 14.6, -12.2], [-2.6, 9.0, -6.0], [-3.2, 3.2, 1.0]],
  },
  {
    name: '雪道滑行', t0: 29.5, t1: 35.5, amt: 0.12,
    p: [[-2.0, 2.5, 2.8], [-1.7, 3.4, 2.4], [-1.3, 4.4, 2.0], [-0.9, 5.4, 1.6]],
    g: [[-2.0, 6.4, -7.2], [-1.7, 7.4, -7.6], [-1.2, 8.4, -8.2], [-0.6, 9.2, -8.8]],
  },
  {
    name: '酒店外觀', t0: 35.5, t1: 41.5, amt: 0.15,
    p: [[14.6, 5.8, 8.8], [11.6, 5.6, 9.6], [7.6, 6.0, 10.8], [2.8, 6.6, 11.8]],
    g: [[5.2, 4.0, -1.8], [4.8, 3.8, -1.8], [4.0, 3.6, -1.8], [3.2, 4.0, -1.6]],
  },
  {
    name: '廣場冰場', t0: 41.5, t1: 46.5, amt: 0.15,
    p: [[8.6, 3.6, 8.2], [7.4, 3.3, 6.8], [5.8, 3.0, 5.6], [4.4, 2.8, 4.8]],
    g: [[3.9, 1.2, 1.7], [3.8, 1.15, 1.7], [3.75, 1.15, 1.75], [3.7, 1.2, 1.8]],
  },
  {
    name: '白樺之湯', t0: 46.5, t1: 51.5, amt: 0.15,
    p: [[-4.6, 4.4, 6.4], [-5.2, 3.9, 4.8], [-5.8, 3.4, 3.4], [-6.4, 3.0, 2.2]],
    g: [[-9.2, 1.3, -1.6], [-9.0, 1.2, -1.0], [-8.7, 1.1, -0.4], [-8.4, 1.05, 0.1]],
  },
  {
    name: '安比之森與牧場', t0: 51.5, t1: 58.0, amt: 0.12,
    p: [[5.4, 7.4, 9.4], [7.4, 7.8, 9.6], [9.6, 7.8, 9.4], [11.6, 7.2, 8.6]],
    g: [[9.0, 1.6, 3.6], [10.2, 1.5, 3.2], [11.6, 1.4, 1.6], [12.7, 1.2, -0.2]],
  },
  {
    name: '雪遊びランド', t0: 58.0, t1: 63.5, amt: 0.15,
    p: [[5.6, 4.4, 12.6], [4.9, 3.9, 12.0], [4.3, 3.4, 11.4], [3.8, 3.0, 10.9]],
    g: [[4.5, 0.5, 7.5], [4.75, 0.45, 7.1], [4.95, 0.45, 6.8], [5.15, 0.5, 6.5]],
  },
  {
    name: 'ペンション村', t0: 63.5, t1: 69.5, amt: 0.12,
    p: [[0.4, 4.2, 12.9], [-1.6, 4.0, 12.4], [-3.6, 3.8, 11.8], [-5.2, 3.5, 11.2]],
    g: [[-5.8, 1.5, 8.2], [-6.6, 1.4, 8.4], [-7.8, 1.3, 8.6], [-8.8, 1.3, 8.8]],
  },
  {
    name: '露營與釣魚池', t0: 69.5, t1: 75.5, amt: 0.15,
    p: [[4.6, 3.6, 12.6], [6.0, 3.4, 11.8], [7.6, 3.2, 11.0], [9.4, 3.0, 10.2]],
    g: [[8.2, 0.6, 7.6], [9.2, 0.5, 7.4], [10.8, 0.4, 7.2], [12.2, 0.4, 7.1]],
  },
  {
    name: '安比高原駅與列車', t0: 75.5, t1: 83.0, amt: 0.2,
    p: [[5.6, 2.4, 20.6], [4.2, 2.0, 19.4], [2.6, 1.7, 18.4], [1.0, 1.6, 17.8]],
    g: [[-0.8, 1.0, 14.2], [-1.0, 0.9, 14.1], [-1.2, 0.85, 14.0], [-1.3, 0.85, 13.9]],
  },
  {
    name: '白樺並木', t0: 83.0, t1: 89.5, amt: 0.12,
    p: [[1.5, 4.2, 19.8], [1.5, 3.6, 18.9], [1.5, 3.0, 18.2], [1.5, 2.6, 17.8]],
    g: [[1.55, 1.3, 12.0], [1.55, 1.2, 11.4], [1.55, 1.15, 10.8], [1.6, 1.15, 10.2]],
  },
  {
    name: '收尾拉高', t0: 89.5, t1: 96.0, ease: 'outSin',
    p: [[2.4, 3.4, 19.6], [10.0, 8.4, 27.6], [19.0, 12.8, 34.6], [28.6, 16.8, 42.5]],
    g: [[0.6, 1.6, 12.0], [-0.2, 3.4, 5.0], [-0.4, 4.4, 1.2], [-0.2, 4.6, 0.2]],
  },
];

const _p = new THREE.Vector3();
const _g = new THREE.Vector3();

function makeCurve(keys) {
  if (keys.length < 3) return null;
  return new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal', 0.5);
}

function sample(shot, which, k, out) {
  const keys = shot[which];
  const curve = shot[which + 'Curve'];
  if (!curve) {
    const a = keys[0], b = keys[1];
    out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  } else {
    curve.getPointAt(clamp(k, 0, 1), out);
  }
  return out;
}

function ease(shot, tau) {
  if (shot.ease === 'out2') return lerp(tau, 1 - (1 - tau) * (1 - tau), shot.amt || 0);
  if (shot.ease === 'outSin') return Math.sin((tau * Math.PI) / 2);
  const a = shot.amt || 0;
  return (1 - a) * tau + a * tau * tau * (3 - 2 * tau);
}

export function initTour() {
  for (const s of shots) {
    if (s.orbit) continue;
    s.pCurve = makeCurve(s.p);
    s.gCurve = makeCurve(s.g);
  }
}

export function tourStart() {}

export function tourDuration() { return TOTAL; }

export function tourInfo(t) {
  const tt = clamp(t, 0, TOTAL);
  for (let i = 0; i < shots.length; i++) {
    if (tt < shots[i].t1 || i === shots.length - 1) return { index: i, name: shots[i].name, t0: shots[i].t0, t1: shots[i].t1 };
  }
  return null;
}

export function tourApply(t, fps) {
  const tt = clamp(t, 0, TOTAL);
  let s = shots[shots.length - 1];
  for (let i = 0; i < shots.length; i++) {
    if (tt < shots[i].t1) { s = shots[i]; break; }
  }
  const tau = clamp((tt - s.t0) / (s.t1 - s.t0), 0, 1);
  if (s.orbit) {
    const o = s.o;
    const a = lerp(o.a0, o.a1, tau);
    const r = lerp(o.r0, o.r1, tau);
    _p.set(o.cx + Math.sin(a) * r, lerp(o.y0, o.y1, tau), o.cz + Math.cos(a) * r);
    const g = s.g;
    _g.set(lerp(g[0][0], g[1][0], tau), lerp(g[0][1], g[1][1], tau), lerp(g[0][2], g[1][2], tau));
  } else {
    const k = ease(s, tau);
    sample(s, 'p', k, _p);
    sample(s, 'g', k, _g);
  }
  camera.position.copy(_p);
  camera.up.set(0, 1, 0);
  camera.lookAt(_g);
  camera.updateMatrixWorld();
}
