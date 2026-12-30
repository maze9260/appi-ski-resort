import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P, T, group, instanced, outline, rng, canvasTex } from './core.js';
import { tex } from './textures.js';
import { terrainH, pisteDist, LIFT, MT } from './terrain.js';

function xf(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
  if (rx) geo.rotateX(rx);
  if (ry) geo.rotateY(ry);
  if (rz) geo.rotateZ(rz);
  geo.translate(x, y, z);
  return geo;
}

function firGeos() {
  const fol = mergeGeometries([
    xf(new THREE.CylinderGeometry(0.045, 0.075, 0.5, 6), 0, 0.25, 0),
    xf(new THREE.ConeGeometry(0.44, 0.80, 9), 0, 0.74, 0),
    xf(new THREE.ConeGeometry(0.34, 0.72, 9), 0, 1.22, 0),
    xf(new THREE.ConeGeometry(0.23, 0.66, 9), 0, 1.59, 0),
  ]);
  const snow = mergeGeometries([
    xf(new THREE.ConeGeometry(0.27, 0.52, 9), 0, 1.00, 0),
    xf(new THREE.ConeGeometry(0.215, 0.46, 9), 0, 1.43, 0),
    xf(new THREE.ConeGeometry(0.165, 0.44, 9), 0, 1.78, 0),
  ]);
  return { fol, snow };
}

function birchGeo() {
  const parts = [xf(new THREE.CylinderGeometry(0.028, 0.05, 1.5, 7), 0, 0.75, 0)];
  const r = rng(606);
  for (let i = 0; i < 5; i++) {
    const h = 0.95 + r() * 0.5, a = r() * 6.28, len = 0.45 + r() * 0.35, tilt = 0.5 + r() * 0.35;
    const g = new THREE.CylinderGeometry(0.008, 0.018, len, 5);
    g.translate(0, len / 2, 0);
    g.rotateZ(-tilt);
    g.rotateY(a);
    g.translate(0, h, 0);
    parts.push(g);
  }
  return mergeGeometries(parts);
}

function liftDist(x, z) {
  const ax = LIFT.base[0], az = LIFT.base[1], bx = LIFT.top[0], bz = LIFT.top[1];
  const dx = bx - ax, dz = bz - az;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (ax + dx * k), z - (az + dz * k));
}

export function buildPlants(scene) {
  const g = group(scene, 0, 0, 0, 0, 'plants');
  const { fol, snow } = firGeos();

  // ---- mountain firs ----
  const r = rng(505);
  const mFirs = [];
  let guard = 0;
  while (mFirs.length < 190 && guard++ < 9000) {
    const x = (r() - 0.5) * 29.3, z = -4.05 - r() * 10.6;
    if (pisteDist(x, z) < 0.36) continue;
    if (liftDist(x, z) < 0.78) continue;
    if (Math.hypot(x - MT.summit[0], z - MT.summit[1]) < 1.6) continue;
    if (x > -2.8 && x < 10.8 && z > -6.6) continue;
    const s = 0.8 + r() * 0.55;
    mFirs.push({ p: [x, terrainH(x, z) - 0.06, z], r: [0, r() * 6.28, 0], s });
  }

  // ---- flat-ground hero firs ----
  const flat = [
    [-14.2, 1.4, 1.15], [-14.3, 4.2, 1.0], [-14.2, 11.8, 1.1], [-13.9, 13.0, 0.9],
    [-8.6, 6.6, 0.95], [-5.3, 7.8, 0.85], [-11.9, 12.7, 0.95], [-3.7, 11.8, 0.9],
    [14.3, 3.6, 1.0], [14.2, 10.4, 1.15], [12.5, 10.9, 0.95], [9.9, 12.9, 1.05], [6.3, 12.8, 0.9],
    [3.9, 3.5, 0.85], [5.6, 3.7, 0.95], [-4.7, 5.2, 0.9], [-13.7, 0.4, 0.9], [-6.2, 2.2, 0.95],
    [-14.0, 7.8, 1.0], [13.6, 12.6, 0.9], [-1.9, 13.4, 0.85], [4.6, 10.4, 0.9],
  ];
  const firs = mFirs.concat(flat.map(([x, z, s]) => ({ p: [x, -0.04, z], r: [0, (x * 7.3 + z * 3.1) % 6.28, 0], s })));

  const folMat = T(P.fir);
  const imF = instanced(g, fol, P.fir, firs, { mat: folMat, ol: 1.15, cast: true, recv: true });
  imF.name = 'firs';
  const imS = instanced(g, snow, 0xffffff, firs, { mat: T(0xf4faff), ol: false, cast: false, recv: true });
  imS.name = 'fir-snow';

  // ---- birches ----
  const bGeo = birchGeo();
  const bMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.birchBark, gradientMap: T(0xffffff).gradientMap });
  const birchPos = [];
  // avenue along the entrance road (both sides)
  for (let i = 0; i < 8; i++) {
    const z = 4.3 + i * 1.12;
    birchPos.push([0.42, z, 0.92 + ((i * 37) % 10) * 0.025], [2.7, z + 0.3, 0.9 + ((i * 53) % 10) * 0.025]);
  }
  // around the onsen
  [[-11.9, -2.3], [-11.7, 0.5], [-6.7, -2.9], [-7.1, -1.3], [-12.3, -0.7], [-5.9, -0.4], [-13.4, -2.5], [-8.5, -3.3], [-6.2, -2.2]]
    .forEach(([x, z], i) => birchPos.push([x, z, 0.95 + (i % 4) * 0.08]));
  // pension village + forest + pond edges
  [[-10.5, 10.7], [-7.3, 11.5], [-4.4, 10.3], [-12.8, 8.7], [-8.9, 13.1], [-3.2, 6.4], [10.9, 10.0], [14.1, 6.1], [9.1, 10.5], [6.5, 9.7], [13.9, 5.0], [-3.1, 13.5], [4.9, 13.5], [8.2, 4.9], [11.9, 5.9]]
    .forEach(([x, z], i) => birchPos.push([x, z, 0.95 + (i % 5) * 0.07]));
  const bItems = birchPos.map(([x, z, s], i) => ({ p: [x, -0.03, z], r: [0, (i * 1.7) % 6.28, 0], s }));
  const imB = instanced(g, bGeo, 0xffffff, bItems, { mat: bMat, ol: 1.05, cast: true, recv: true });
  imB.name = 'birches';

  return { g };
}
