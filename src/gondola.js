import * as THREE from 'three';
import { P, T, add, box, cyl, cone, sph, plane, torus, group, outline, glow, onUpdate, canvasTex } from './core.js';
import { labelTex } from './textures.js';
import { terrainH } from './terrain.js';
import { lampPost } from './kit.js';

const PERIOD = 30;
const CABINS_PER_SIDE = 6;

export function buildGondola(scene, summitY) {
  const g = group(scene, 0, 0, 0, 0, 'gondola');

  // ---------- cable geometry ----------
  const A = new THREE.Vector3(-4.5, 1.44, -2.3);
  const B = new THREE.Vector3(-0.55, summitY + 1.38, -12.45);
  const dx = B.x - A.x, dz = B.z - A.z;
  const hlen = Math.hypot(dx, dz);
  const ux = dx / hlen, uz = dz / hlen;
  const px = uz, pz = -ux; // horizontal perpendicular (unit)
  const towerT = [0.13, 0.29, 0.45, 0.61, 0.77, 0.91];
  const supports = [{ t: 0, x: A.x, y: A.y, z: A.z }];
  for (const t of towerT) {
    const x = A.x + dx * t, z = A.z + dz * t;
    supports.push({ t, x, y: terrainH(x, z) + 2.15, z, tower: true });
  }
  supports.push({ t: 1, x: B.x, y: B.y, z: B.z });

  // cable polyline with sag between supports
  function buildCable(sign) {
    const pts = [];
    const o = 0.17 * sign;
    for (let i = 0; i < supports.length - 1; i++) {
      const s0 = supports[i], s1 = supports[i + 1];
      const n = 10;
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const x = s0.x + (s1.x - s0.x) * u + px * o;
        const z = s0.z + (s1.z - s0.z) * u + pz * o;
        const y = s0.y + (s1.y - s0.y) * u - 0.15 * 4 * u * (1 - u);
        pts.push(new THREE.Vector3(x, y, z));
      }
    }
    const lx = s0last().x + px * o, lz = s0last().z + pz * o;
    pts.push(new THREE.Vector3(lx, s0last().y, lz));
    function s0last() { return supports[supports.length - 1]; }
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  }
  const cableUp = buildCable(1);    // +perp side rides up
  const cableDown = buildCable(-1); // -perp side rides down
  const cableMat = T(0x3a4152);
  for (const c of [cableUp, cableDown]) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 140, 0.022, 5, false), cableMat);
    tube.castShadow = false; tube.receiveShadow = false;
    g.add(tube);
    // second thin rail (return/haul rope illusion)
    const tube2 = new THREE.Mesh(new THREE.TubeGeometry(c, 140, 0.013, 4, false), cableMat);
    tube2.position.y = 0.09; tube2.castShadow = false;
    g.add(tube2);
  }

  // ---------- towers ----------
  const armRy = Math.atan2(-pz, px);
  for (const s of supports) {
    if (!s.tower) continue;
    const baseY = terrainH(s.x, s.z);
    const col = group(g, s.x, 0, s.z, armRy, 'tower');
    // concrete footing
    box(col, 0.42, 0.24, 0.42, P.stoneLight, 0, baseY + 0.08, 0, { ol: 1.2 });
    // tapered steel mast
    cyl(col, 0.085, 0.14, s.y - baseY - 0.1, P.steel, 0, (s.y + baseY) / 2 - 0.05, 0, { ol: 1.3, seg: 10 });
    // cross arm + sheave trains
    box(col, 0.7, 0.085, 0.12, P.gondola, 0, s.y - 0.06, 0, { ol: 1.3 });
    box(col, 0.74, 0.05, 0.14, P.roofSnow, 0, s.y + 0.01, 0, { ol: 1.0 });
    for (const sg of [-1, 1]) {
      const sh = cyl(col, 0.07, 0.07, 0.05, P.steelDark, sg * 0.17, s.y - 0.12, 0, { ol: 1.1, seg: 10 });
      sh.rotation.z = Math.PI / 2;
      box(col, 0.03, 0.14, 0.05, P.steelDark, sg * 0.17, s.y - 0.09, 0, { ol: false });
    }
    // little ladder rungs
    for (let i = 0; i < 3; i++) box(col, 0.02, 0.02, 0.2, P.steelDark, 0.11, baseY + 0.45 + i * 0.38, 0, { ol: false, cast: false });
  }

  // ---------- base station ----------
  {
    const st = group(g, -4.5, 0, -1.35, 0, 'gondola-base');
    box(st, 2.1, 0.18, 2.6, P.stoneLight, 0, 0.09, 0, { ol: 1.35 });
    box(st, 2.16, 0.05, 0.3, P.roofSnow, 0, 0.2, 1.2, { ol: 1.0 });
    // corner posts + lower walls
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(st, 0.11, 1.5, 0.11, P.hotelTrim, sx * 0.95, 0.93, sz * 1.21, { ol: 1.3 });
    for (const sx of [-1, 1]) {
      box(st, 0.08, 0.55, 2.42, P.gondola, sx * 0.97, 0.45, 0, { ol: 1.25 });
      box(st, 0.1, 0.06, 2.46, P.roofSnow, sx * 0.97, 0.75, 0, { ol: 1.0 });
    }
    box(st, 1.9, 1.42, 0.1, P.hotelTrim, 0, 0.89, -1.22, { ol: 1.3 });
    box(st, 1.94, 0.2, 0.08, P.gondola, 0, 1.1, -1.26, { ol: 1.1 });
    // fascia beams + open roof slot for the cables
    box(st, 2.2, 0.24, 0.12, P.gondola, 0, 1.44, 1.3, { ol: 1.35 });
    box(st, 2.2, 0.24, 0.12, P.gondola, 0, 1.44, -1.3, { ol: 1.35 });
    for (const sx of [-1, 1]) box(st, 0.12, 0.24, 2.72, P.gondola, sx * 1.05, 1.44, 0, { ol: 1.35 });
    for (const sx of [-1, 1]) {
      const x0 = sx * 0.62;
      box(st, 0.72, 0.1, 2.78, 0xeef2f7, x0, 1.62, 0, { ol: 1.35 });
      box(st, 0.74, 0.08, 2.82, P.roofSnow, x0, 1.7, 0, { ol: 1.25 });
    }
    // sign band on the front fascia
    const sgn = new THREE.MeshToonMaterial({ map: labelTex('APPI GONDOLA', { bg: '#2f5fb8', fg: '#ffffff', w: 512, h: 80, font: 'bold 52px Arial,sans-serif', radius: 12 }), gradientMap: T(0xffffff).gradientMap });
    plane(st, 1.55, 0.24, sgn, 0, 1.44, 1.365, { ol: false });
    // bull wheels
    const wheels = [];
    for (const wz of [-0.55, 0.7]) {
      const w = torus(st, 0.46, 0.055, P.steelDark, 0, 1.28, wz, { rx: Math.PI / 2, ol: 1.1, seg: 20, rseg: 6 });
      wheels.push(w);
    }
    // ticket booth
    box(st, 0.44, 0.52, 0.36, P.hotelTrim, 0.72, 0.44, 0.86, { ol: 1.25 });
    plane(st, 0.3, 0.22, T(P.glass), 0.72, 0.52, 1.045, { ol: false });
    box(st, 0.48, 0.06, 0.4, P.roofSnow, 0.72, 0.73, 0.86, { ol: 1.0 });
    // queue railings
    for (let i = 0; i < 4; i++) {
      cyl(st, 0.022, 0.022, 0.36, P.steel, -0.75 + i * 0.5, 0.27, 1.55, { ol: 1.0, seg: 6 });
    }
    box(st, 1.6, 0.03, 0.035, P.gondolaLight, 0, 0.44, 1.55, { ol: 1.0 });
    lampPost(st, -1.25, 1.6, 1.5, { ry: 0 });
    onUpdate((t) => {
      for (let i = 0; i < wheels.length; i++) wheels[i].rotation.z = t * (i ? 1.5 : -1.5);
    });
  }

  // ---------- summit terminal ----------
  {
    const tm = group(g, -0.55, summitY, -12.45, 0, 'gondola-top');
    box(tm, 1.3, 0.5, 1.2, P.hotelTrim, 0, 0.95, 0, { ol: 1.4 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(tm, 0.1, 1.5, 0.1, P.gondola, sx * 0.6, 0.78, sz * 0.56, { ol: 1.25 });
    box(tm, 1.36, 0.16, 1.26, P.gondola, 0, 1.56, 0, { ol: 1.3 });
    for (const sx of [-1, 1]) {
      box(tm, 0.56, 0.1, 1.3, 0xeef2f7, sx * 0.36, 1.68, 0, { ol: 1.3 });
      box(tm, 0.58, 0.08, 1.34, P.roofSnow, sx * 0.36, 1.77, 0, { ol: 1.2 });
    }
    box(tm, 1.0, 0.5, 0.08, P.hotelTrim, 0, 1.0, -0.6, { ol: 1.2 });
    const sgn = new THREE.MeshToonMaterial({ map: labelTex('山頂駅', { bg: '#2f5fb8', fg: '#ffffff', w: 256, h: 80, font: 'bold 46px "Yu Gothic","Meiryo",sans-serif', radius: 12 }), gradientMap: T(0xffffff).gradientMap });
    plane(tm, 0.7, 0.22, sgn, 0, 1.56, 0.64, { ol: false });
  }

  // ---------- cabins ----------
  const cabins = [];
  const accents = [P.gondolaRed, P.gondolaYellow, P.gondolaLight, P.gondolaRed, P.orange, P.gondolaYellow];
  function makeCabin(accent) {
    const c = new THREE.Group();
    cyl(c, 0.022, 0.022, 0.34, P.steel, 0, -0.17, 0, { ol: 1.1, seg: 6 });
    box(c, 0.14, 0.07, 0.16, P.steelDark, 0, -0.02, 0, { ol: 1.1 });
    const body = box(c, 0.36, 0.4, 0.52, P.gondolaBody, 0, -0.55, 0, { ol: 1.3 });
    // wrap-around windows
    for (const s of [1, -1]) plane(c, 0.28, 0.19, T(P.glassDark), 0, -0.5, s * 0.262, { ol: false, ry: s > 0 ? 0 : Math.PI });
    for (const s of [1, -1]) plane(c, 0.4, 0.19, T(P.glassDark), s * 0.182, -0.5, 0, { ol: false, ry: s * Math.PI / 2 });
    box(c, 0.38, 0.07, 0.54, accent, 0, -0.78, 0, { ol: 1.2 });
    box(c, 0.2, 0.05, 0.3, accent, 0, -0.34, 0, { ol: 1.1 });
    box(c, 0.3, 0.03, 0.44, P.roofSnow, 0, -0.335, 0, { ol: false });
    // tiny passenger silhouette
    sph(c, 0.07, P.skin, 0.05, -0.52, 0.05, { ol: false, seg: 8 });
    return c;
  }
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < CABINS_PER_SIDE; i++) {
      const c = makeCabin(accents[(i + side * 2) % accents.length]);
      g.add(c);
      cabins.push({ c, side, i });
    }
  }
  onUpdate((t) => {
    for (const cb of cabins) {
      let u = ((t / PERIOD + cb.i / CABINS_PER_SIDE) % 1 + 1) % 1;
      const curve = cb.side === 0 ? cableUp : cableDown;
      if (cb.side === 1) u = 1 - u;
      const vis = u > 0.03 && u < 0.97;
      cb.c.visible = vis;
      if (!vis) continue;
      const p = curve.getPointAt(u);
      const tg = curve.getTangentAt(u);
      if (cb.side === 1) tg.multiplyScalar(-1);
      cb.c.position.copy(p);
      cb.c.rotation.y = Math.atan2(tg.x, tg.z);
      // gentle sway
      cb.c.rotation.z = Math.sin(t * 1.4 + cb.i * 1.7) * 0.035;
    }
  });

  return { g, A, B };
}
