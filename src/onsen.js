import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, group, instanced, outline, glow, onUpdate, canvasTex, rng } from './core.js';
import { tex, labelTex } from './textures.js';
import { gableRoof, lampPost } from './kit.js';
import { steam } from './atmosphere.js';

export const ONSEN = { bath: [-8.15, 0.62], bldg: [-10.45, -1.45] };

export function buildOnsen(scene) {
  const g = group(scene, 0, 0, 0, 0, 'onsen');

  // ---------- ryokan building ----------
  const b = group(g, ONSEN.bldg[0], 0, ONSEN.bldg[1], 0.06, 'ryokan');
  const w = 2.7, d = 1.65, h = 1.12, rise = 0.62;
  const wallMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.logWall, gradientMap: T(0xffffff).gradientMap });
  box(b, w, h, d, 0xffffff, 0, 0.5 + h / 2 - 0.0, 0, { ol: 1.5, mat: wallMat });
  // stone footing
  box(b, w + 0.12, 0.5, d + 0.12, P.stone, 0, 0.25, 0, { ol: 1.45 });
  const triGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(d / 2, 0), new THREE.Vector2(-d / 2, 0), new THREE.Vector2(0, rise)]));
  const gableMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.plankWall, side: THREE.DoubleSide, gradientMap: T(0xffffff).gradientMap });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(triGeo, gableMat);
    m.position.set(s * (w / 2 - 0.012), 0.5 + h, 0); m.rotation.y = Math.PI / 2; b.add(m);
  }
  const roof = gableRoof(w + 0.1, d + 0.1, rise, { ov: 0.28, thick: 0.14, ol: 1.5 });
  roof.position.y = 0.5 + h; b.add(roof);
  // ridge ornament
  box(b, 0.5, 0.12, 0.16, P.woodDark, 0, 0.5 + h + rise + 0.14, 0, { ol: 1.2 });

  // warm shoji-like windows on the front (+z)
  const zf = d / 2 + 0.012;
  const winMat = new THREE.MeshToonMaterial({ color: 0xffdf9f, emissive: 0x9a6c22, gradientMap: T(0xffffff).gradientMap });
  for (const wx of [-0.85, -0.22, 0.42]) {
    plane(b, 0.46, 0.46, winMat, wx, 0.5 + 0.58, zf, { ol: false });
    for (let i = 0; i < 3; i++) box(b, 0.46, 0.022, 0.03, P.woodDark, wx, 0.5 + 0.42 + i * 0.155, zf + 0.012, { ol: false, cast: false });
    box(b, 0.022, 0.46, 0.03, P.woodDark, wx, 0.5 + 0.58, zf + 0.012, { ol: false, cast: false });
    glow(b, 0xffd48a, 0.9, wx, 0.5 + 0.56, zf + 0.12, 0.34);
  }
  // entrance with noren curtain (ゆ)
  const norenT = labelTex('ゆ', { bg: '#7d2a22', fg: '#f7f1e0', w: 160, h: 160, font: 'bold 110px "Yu Gothic","Meiryo",serif', radius: 4 });
  const nm = new THREE.MeshToonMaterial({ map: norenT, gradientMap: T(0xffffff).gradientMap, side: THREE.DoubleSide });
  plane(b, 0.44, 0.4, nm, 1.02, 0.5 + 0.62, zf + 0.03, { ol: false });
  box(b, 0.02, 0.4, 0.02, P.woodDark, 1.02, 0.5 + 0.62, zf + 0.035, { ol: false, cast: false });
  plane(b, 0.42, 0.25, T(0xffe2a6, { emissive: 0x6a4a10 }), 1.02, 0.5 + 0.22, zf, { ol: false });
  box(b, 0.56, 0.05, 0.4, P.woodDark, 1.02, 0.5 + 0.06, zf + 0.18, { ol: 1.1 });
  box(b, 0.58, 0.05, 0.42, P.roofSnow, 1.02, 0.5 + 0.13, zf + 0.18, { ol: 1.0 });
  // hanging paper lanterns
  for (const lx of [-1.22, 1.28]) {
    cyl(b, 0.075, 0.075, 0.2, T(0xffb070, { emissive: 0xa04a10 }), lx, 0.5 + h - 0.3, zf + 0.22, { ol: 1.1, seg: 10 });
    cyl(b, 0.05, 0.05, 0.03, P.woodDark, lx, 0.5 + h - 0.18, zf + 0.22, { ol: 1.0, seg: 8 });
    cyl(b, 0.05, 0.05, 0.03, P.woodDark, lx, 0.5 + h - 0.42, zf + 0.22, { ol: 1.0, seg: 8 });
    glow(b, 0xffb060, 0.6, lx, 0.5 + h - 0.3, zf + 0.24, 0.62);
  }
  // side annex
  const an = group(b, -1.95, 0, 0.35, 0.22, 'annex');
  box(an, 1.15, 1.5, 1.25, 0xffffff, 0, 0.75, 0, { ol: 1.45, mat: new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.plankDark, gradientMap: T(0xffffff).gradientMap }) });
  const ar = gableRoof(1.2, 1.3, 0.48, { ov: 0.2, thick: 0.12, ol: 1.45 });
  ar.position.y = 1.5; an.add(ar);
  plane(an, 0.34, 0.34, winMat, 0.2, 0.95, 0.64, { ol: false });
  box(an, 0.28, 0.42, 0.28, P.brownHotelDark, -0.2, 1.5 + 0.55, -0.2, { ol: 1.2 });
  box(an, 0.34, 0.06, 0.34, P.roofSnow, -0.2, 1.5 + 0.79, -0.2, { ol: 1.0 });
  steam(an, -0.2, 1.5 + 0.86, -0.2, { n: 4, rise: 1.1, size: 0.36, period: 4.6, op: 0.35, seed: 71 });

  // ---------- open-air rock bath ----------
  const [bx, bz] = ONSEN.bath;
  const pool = group(g, bx, 0, bz, 0, 'rotenburo');
  // milky hot water
  const wmat = new THREE.MeshToonMaterial({ color: 0x9adcf2, emissive: 0x1a6684, gradientMap: T(0xffffff).gradientMap });
  const water = add(pool, new THREE.CircleGeometry(0.76, 28), wmat, 0, 0.2, 0, { rx: -Math.PI / 2, ol: false, cast: false });
  const wring = torus(pool, 0.74, 0.045, 0xd8f2fb, 0, 0.2, 0, { rx: Math.PI / 2, seg: 28, rseg: 6, ol: false, cast: false, mat: T(0xe4f6fd, { emissive: 0x3a8aa8 }) });
  // rippling glow on the water (animated)
  const shimmer = glow(pool, 0xbff0ff, 1.0, 0, 0.28, 0, 0.4);
  onUpdate((t) => {
    const k = 0.5 + 0.5 * Math.sin(t * 1.3);
    shimmer.material.opacity = 0.26 + 0.22 * k;
    const s = 1.0 + 0.1 * Math.sin(t * 0.9 + 1.0);
    shimmer.scale.set(s, s * 0.7, 1);
    water.rotation.z = Math.sin(t * 0.4) * 0.02;
  });
  // boulders around the rim
  const r = rng(929);
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rocks = [];
  const snowR = [];
  const N = 13;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.12;
    const rad = 0.86 + r() * 0.1;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.94;
    const s = 0.2 + r() * 0.13;
    const ry = r() * 6.28;
    rocks.push({ p: [x, 0.08 + r() * 0.06, z], r: [r() * 0.6, ry, r() * 0.6], s: [s, s * (0.7 + r() * 0.3), s] });
    if (r() > 0.3) snowR.push({ p: [x, 0.2 + r() * 0.06, z], r: [0, ry, 0], s: [s * 0.82, s * 0.34, s * 0.82] });
  }
  instanced(pool, rockGeo, P.rockDark, rocks, { ol: 1.2, cast: true });
  instanced(pool, new THREE.SphereGeometry(1, 9, 6), P.roofSnow, snowR, { ol: false, cast: false });
  // rock border inner snow ring
  torus(pool, 0.82, 0.04, P.roofSnow, 0, 0.1, 0, { rx: Math.PI / 2, seg: 26, rseg: 6, ol: false, cast: false });
  // steam drifting off the bath
  steam(pool, 0, 0.28, 0, { n: 8, rise: 1.75, size: 0.62, period: 5.0, op: 0.4, spread: 0.42, seed: 97 });

  // bamboo fence behind the bath
  {
    const fg = group(g, -8.3, 0, -0.42, 0, 'fence');
    for (let i = 0; i < 9; i++) {
      cyl(fg, 0.035, 0.04, 0.78, 0xcfc09a, -1.2 + i * 0.3, 0.39, 0, { ol: 1.15, seg: 8 });
    }
    for (const yy of [0.24, 0.56]) box(fg, 2.62, 0.045, 0.05, 0x9c8a62, 0, yy, 0.045, { ol: 1.05 });
    box(fg, 2.66, 0.07, 0.1, P.roofSnow, 0, 0.81, 0, { ol: 1.1 });
  }

  // stone lanterns + name board
  const stoneLantern = (x, z) => {
    const l = group(g, x, 0, z, 0, 'lantern');
    cyl(l, 0.09, 0.13, 0.12, P.stoneLight, 0, 0.06, 0, { ol: 1.2, seg: 8 });
    cyl(l, 0.055, 0.065, 0.34, P.stone, 0, 0.29, 0, { ol: 1.2, seg: 8 });
    box(l, 0.26, 0.055, 0.26, P.stoneLight, 0, 0.48, 0, { ol: 1.2 });
    box(l, 0.17, 0.2, 0.17, T(0xffd890, { emissive: 0xb07620 }), 0, 0.6, 0, { ol: 1.1 });
    cone(l, 0.24, 0.2, P.roofSnow, 0, 0.8, 0, { ol: 1.25, seg: 4, ry: Math.PI / 4 });
    add(l, new THREE.SphereGeometry(0.055, 8, 6), P.roofSnow, 0, 0.93, 0, { ol: 1.1 });
    glow(l, 0xffc870, 0.85, 0, 0.6, 0.05, 0.6);
    return l;
  };
  stoneLantern(-9.35, 1.35);
  stoneLantern(-6.95, 1.0);
  // wooden sign board 「白樺之湯」
  {
    const sg = group(g, -7.2, 0, 1.95, -0.25, 'onsen-sign');
    for (const s of [-1, 1]) cyl(sg, 0.035, 0.045, 1.05, P.woodDark, s * 0.48, 0.525, 0, { ol: 1.2, seg: 8 });
    box(sg, 1.12, 0.34, 0.07, P.woodDark, 0, 0.98, 0, { ol: 1.3 });
    box(sg, 1.16, 0.06, 0.12, P.roofSnow, 0, 1.17, 0, { ol: 1.1 });
    const sm = new THREE.MeshToonMaterial({ map: labelTex('白樺之湯', { bg: '#7d2a22', fg: '#f7ecd2', w: 360, h: 110, font: 'bold 62px "Yu Mincho","Yu Gothic",serif', radius: 8, border: '#d9b46a' }), gradientMap: T(0xffffff).gradientMap });
    plane(sg, 1.04, 0.3, sm, 0, 0.98, 0.04, { ol: false });
  }
  // wooden buckets by the bath
  for (const [tx, tz, tr] of [[-7.35, 0.2, 0.4], [-7.55, 0.42, 0.1]]) {
    const bk = cyl(g, 0.085, 0.07, 0.12, P.woodPale, tx, 0.06, tz, { ol: 1.1, seg: 10 });
    bk.rotation.y = tr;
    cyl(g, 0.07, 0.07, 0.02, T(0xbfe8f8), tx, 0.115, tz, { ol: false, seg: 10 });
  }
  lampPost(g, -6.3, 2.1, 1.5, { ry: 0.5 });

  return { g };
}
