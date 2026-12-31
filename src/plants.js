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

export function roughen(geo, amp) {
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + amp * (Math.sin(a * 5 + y * 11.3) * 0.6 + Math.sin(a * 9 - y * 7.1) * 0.4);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function firGeos() {
  // organic fir: conical silhouette with six gently scalloped branch tiers, lightly roughened
  const prof = [
    [0.05, 0.10], [0.30, 0.17], [0.215, 0.33],
    [0.265, 0.45], [0.185, 0.60],
    [0.225, 0.72], [0.15, 0.86],
    [0.185, 0.97], [0.115, 1.10],
    [0.14, 1.20], [0.08, 1.33],
    [0.095, 1.42], [0.035, 1.55], [0.0, 1.66],
  ];
  const fol = roughen(mergeGeometries([
    xf(new THREE.CylinderGeometry(0.035, 0.062, 0.34, 6), 0, 0.17, 0),
    xf(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 11), 0, 0, 0),
  ]), 0.045);
  // snow skirts: each pad base sits just above a profile shoulder and its radius clears it
  const snow = roughen(mergeGeometries([
    xf(new THREE.ConeGeometry(0.34, 0.10, 11), 0, 0.24, 0),
    xf(new THREE.ConeGeometry(0.30, 0.095, 11), 0, 0.515, 0),
    xf(new THREE.ConeGeometry(0.255, 0.09, 11), 0, 0.775, 0),
    xf(new THREE.ConeGeometry(0.215, 0.085, 11), 0, 1.0175, 0),
    xf(new THREE.ConeGeometry(0.175, 0.08, 11), 0, 1.24, 0),
    xf(new THREE.ConeGeometry(0.13, 0.075, 11), 0, 1.4575, 0),
  ]), 0.045);
  return { fol, snow };
}

function birchGeo() {
  // winter birch: pale trunk, limbs and fine branchlets darkening outward via vertex colours
  const parts = [], tones = [];
  const keep = (geo, tone) => { parts.push(geo); tones.push(tone); };
  keep(xf(new THREE.CylinderGeometry(0.024, 0.05, 1.55, 7), 0, 0.775, 0), 0xffffff);
  const limb = (len, tilt, a, bx, by, bz, r0, r1) => {
    const g = new THREE.CylinderGeometry(r0, r1, len, 5);
    g.translate(0, len / 2, 0);
    g.rotateZ(-tilt);
    g.rotateY(a);
    g.translate(bx, by, bz);
    return g;
  };
  const dir = (tilt, a) => [Math.sin(tilt) * Math.cos(a), Math.cos(tilt), -Math.sin(tilt) * Math.sin(a)];
  const r = rng(606);
  for (let i = 0; i < 9; i++) {
    const h = 0.82 + r() * 0.6, a = r() * 6.28, len = 0.3 + r() * 0.36, tilt = 0.55 + r() * 0.45;
    keep(limb(len, tilt, a, 0, h, 0, 0.005, 0.015), 0xa9a094);
    const d = dir(tilt, a);
    for (let k = 0; k < 3; k++) {
      const f = 0.45 + k * 0.26;
      const a2 = a + (k - 1) * 0.75 + r() * 0.4, t2 = tilt + 0.25 + r() * 0.5, l2 = 0.08 + r() * 0.14;
      keep(limb(l2, t2, a2, d[0] * len * f, h + d[1] * len * f, d[2] * len * f, 0.0026, 0.0055), 0x877e74);
      const d2 = dir(t2, a2);
      keep(limb(l2 * 0.55, t2 + 0.25, a2 + 0.9, d[0] * len * f + d2[0] * l2 * 0.8, h + d[1] * len * f + d2[1] * l2 * 0.8, d[2] * len * f + d2[2] * l2 * 0.8, 0.0016, 0.0028), 0x6f675f);
    }
  }
  // crown leaders
  keep(limb(0.26, 0.12 + r() * 0.1, r() * 6.28, 0, 1.42, 0, 0.005, 0.012), 0xa9a094);
  keep(limb(0.19, 0.2 + r() * 0.12, r() * 6.28, 0, 1.34, 0, 0.004, 0.010), 0x877e74);
  const geo = mergeGeometries(parts);
  const col = new Float32Array(geo.getAttribute('position').count * 3);
  const c = new THREE.Color();
  let off = 0;
  for (let i = 0; i < parts.length; i++) {
    c.setHex(tones[i]);
    const n = parts[i].getAttribute('position').count;
    for (let k = 0; k < n; k++) { col[(off + k) * 3] = c.r; col[(off + k) * 3 + 1] = c.g; col[(off + k) * 3 + 2] = c.b; }
    off += n;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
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
    const s = 0.95 + r() * 0.6;
    mFirs.push({ p: [x, terrainH(x, z) - 0.06, z], r: [0, r() * 6.28, 0], s: [s * (0.85 + r() * 0.28), s * (0.9 + r() * 0.28), s * (0.85 + r() * 0.28)] });
  }

  // ---- flat-ground hero firs ----
  const flat = [
    [-14.2, 1.4, 1.15], [-14.3, 4.2, 1.0], [-14.2, 11.8, 1.1], [-13.9, 13.0, 0.9],
    [-8.6, 6.6, 0.95], [-5.3, 7.8, 0.85], [-11.9, 12.7, 0.95], [-3.7, 11.8, 0.9],
    [14.3, 3.6, 1.0], [14.2, 10.4, 1.15], [12.5, 10.9, 0.95], [9.9, 12.9, 1.05], [6.3, 12.8, 0.9],
    [3.9, 3.5, 0.85], [5.6, 3.7, 0.95], [-4.7, 5.2, 0.9], [-13.7, 0.4, 0.9], [-6.2, 2.2, 0.95],
    [-14.0, 7.8, 1.0], [13.6, 12.6, 0.9], [-1.9, 13.4, 0.85], [4.6, 10.4, 0.9],
  ];
  const firs = mFirs.concat(flat.map(([x, z, s], i) => ({
    p: [x, -0.04, z], r: [0, (x * 7.3 + z * 3.1) % 6.28, 0],
    s: [s * 1.12 * (0.86 + 0.09 * (i % 4)), s * 1.15 * (0.94 + 0.05 * (i % 3)), s * 1.12 * (0.88 + 0.07 * (i % 5))],
  })));

  const folMat = T(P.fir);
  const imF = instanced(g, fol, P.fir, firs, { mat: folMat, ol: 1.15, cast: true, recv: true });
  imF.name = 'firs';
  const imS = instanced(g, snow, 0xffffff, firs, { mat: T(0xf4faff), ol: false, cast: false, recv: true });
  imS.name = 'fir-snow';

  // ---- birches ----
  const bGeo = birchGeo();
  const bMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.birchBark, vertexColors: true, gradientMap: T(0xffffff).gradientMap });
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
