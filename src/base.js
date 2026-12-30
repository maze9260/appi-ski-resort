import * as THREE from 'three';
import { BASE, HALF, SOIL_DEPTH, P, T, add, box, plane, group, instanced, rng } from './core.js';
import { tex } from './textures.js';

// Plinth: snow ground top, cross-section side walls (snow / ice / ash / loam / rock), lacquer base, subtle drifts.
export function buildBase(scene) {
  const g = group(scene, 0, 0, 0, 0, 'base');

  const topMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.snow });
  const top = plane(g, BASE, BASE, topMat, 0, 0, 0, { rx: -Math.PI / 2, ol: false });
  top.name = 'ground-top';

  const sideMat = (rep) => {
    const t = tex.snowSide.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, 1);
    return new THREE.MeshToonMaterial({ color: 0xffffff, map: t });
  };
  const mkSide = (w, x, z, ry) => {
    const m = plane(g, w, SOIL_DEPTH, sideMat(1.6), x, -SOIL_DEPTH / 2, z, { ry, ol: false });
    m.castShadow = false;
    return m;
  };
  mkSide(BASE, 0, HALF, 0).name = 'side-front';
  mkSide(BASE, 0, -HALF, Math.PI).name = 'side-back';
  mkSide(BASE, HALF, 0, Math.PI / 2).name = 'side-right';
  mkSide(BASE, -HALF, 0, -Math.PI / 2).name = 'side-left';

  // thin lacquer base under the section
  const lacquer = new THREE.MeshToonMaterial({ color: 0x2c3140 });
  box(g, BASE + 0.5, 0.35, BASE + 0.5, lacquer, 0, -SOIL_DEPTH - 0.18, 0, { ol: false, cast: false });

  // snow lip along the top rim (thin white frame so the rim reads as a thick snow cushion)
  const lip = new THREE.MeshToonMaterial({ color: P.snowLit });
  const lipH = 0.07, lipW = 0.34;
  box(g, BASE + 0.1, lipH, lipW, lip, 0, lipH / 2 - 0.01, HALF - lipW / 2 + 0.05, { ol: false, cast: false });
  box(g, BASE + 0.1, lipH, lipW, lip, 0, lipH / 2 - 0.01, -HALF + lipW / 2 - 0.05, { ol: false, cast: false });
  box(g, lipW, lipH, BASE + 0.1, lip, HALF - lipW / 2 + 0.05, lipH / 2 - 0.01, 0, { ol: false, cast: false });
  box(g, lipW, lipH, BASE + 0.1, lip, -HALF + lipW / 2 - 0.05, lipH / 2 - 0.01, 0, { ol: false, cast: false });

  // soft snow mounds scattered over the open snowfield (pure decoration)
  const r = rng(404);
  const mounds = [];
  const reserved = [
    [-2.8, 10.8, -4.8, 3.4],   // hotel terrace
    [-6.2, -2.6, -4.4, 1.9],   // gondola base area
    [-12.6, -6.4, -3.0, 1.8],  // onsen
    [-13.2, -3.8, 5.8, 12.4],  // pension village + HOUSE APPI
    [-1.2, 4.2, 3.2, 13.8],    // entrance road / stairs / station forecourt
    [2.2, 7.2, 4.4, 9.8],      // snow play land
    [6.0, 9.6, 5.4, 9.8],      // glamping
    [9.4, 14.6, 5.0, 9.4],     // makiba pond
    [6.8, 13.2, 2.2, 5.8],     // appi forest
    [10.0, 14.9, -3.4, 3.2],   // ranch
    [-3.0, 3.8, 12.2, 14.8],   // platform / station
  ];
  let guard = 0;
  while (mounds.length < 70 && guard++ < 2000) {
    const x = (r() - 0.5) * 29.2, z = (r() - 0.5) * 29.2;
    if (reserved.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
    if (Math.abs(z) > 14.3 || Math.abs(x) > 14.3) continue;
    if (Math.abs(z - 14.1) < 0.9 || z < -3.6) continue;
    const s = 0.5 + r() * 1.1;
    mounds.push({ p: [x, -0.06 * s, z], s: [s, s * (0.22 + r() * 0.16), s * (0.6 + r() * 0.5)], r: [0, r() * 3, 0] });
  }
  instanced(g, new THREE.SphereGeometry(1, 10, 7), 0xffffff, mounds, { mat: T(0xf3f9ff), ol: false, cast: false });

  return { g };
}
