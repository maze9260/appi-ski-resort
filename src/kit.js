import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, group, outline, glow, onUpdate } from './core.js';

// gable roof built from two snow slabs; ridge runs along local X, origin at ridge-line base (y=0 at eave height)
export function gableRoof(w, d, rise, o = {}) {
  const ov = o.ov ?? 0.12, thick = o.thick ?? 0.09, color = o.roof ?? P.roofSnow, ol = o.ol ?? 1.25;
  const g = new THREE.Group();
  const zE = d / 2 + ov;
  const L = Math.hypot(zE, rise);
  const ang = Math.atan2(rise, zE);
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w + ov * 2, thick, L), T(color));
    m.position.set(0, rise / 2 + thick / 2, s * zE / 2);
    m.rotation.x = s * ang;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    if (ol) outline(m, ol);
  }
  if (o.cap !== false) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(thick * 0.8, thick * 0.8, w + ov * 2, 6), T(color));
    c.rotation.z = Math.PI / 2;
    c.position.y = rise + thick * 0.3;
    c.castShadow = true;
    g.add(c);
  }
  return g;
}

// house with gable roof. Ridge along local X (`w`), span across local Z (`d`).
export function gableHouse(parent, o) {
  const { x = 0, z = 0, y = 0, ry = 0, w, d, h, rise, wall, roof = P.roofSnow, ov = 0.12, thick = 0.09, ol = 1.3, wallOpts = null, cap = true, name } = o;
  const g = group(parent, x, y, z, ry, name);
  const wallO = wallOpts ? { map: wallOpts.map, side: wallOpts.side, color: wallOpts.color } : null;
  box(g, w, h, d, wall, 0, h / 2, 0, { ol, matOpts: wallO && wallO.map ? { map: wallO.map } : undefined });
  const triGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(d / 2, 0), new THREE.Vector2(-d / 2, 0), new THREE.Vector2(0, rise)]));
  const triMat = T(wall, Object.assign({ side: THREE.DoubleSide }, wallOpts || {}));
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(triGeo, triMat);
    m.position.set(s * (w / 2 - 0.012), h, 0);
    m.rotation.y = Math.PI / 2;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  const roofG = gableRoof(w, d, rise, { ov, thick, roof, ol, cap });
  roofG.position.y = h;
  g.add(roofG);
  return g;
}

// flat-roofed block with a snow slab on top
export function snowTopped(parent, w, h, d, color, x, y, z, o = {}) {
  const g = group(parent, x, y, z, o.ry || 0, o.name);
  const matOpts = o.map ? { map: o.map } : undefined;
  if (o.mat) add(g, new THREE.BoxGeometry(w, h, d), o.mat, 0, h / 2, 0, { ol: o.ol ?? 1.4 });
  else box(g, w, h, d, color, 0, h / 2, 0, { ol: o.ol ?? 1.4, matOpts });
  const st = o.snowT ?? 0.08, so = o.ov ?? 0.05;
  box(g, w + so * 2, st, d + so * 2, P.roofSnow, 0, h + st / 2, 0, { ol: o.ol ?? 1.4 });
  return g;
}

// warm street lamp
export function lampPost(parent, x, z, h = 1.5, o = {}) {
  const g = group(parent, x, o.y || 0, z, o.ry || 0, 'lamp');
  cyl(g, 0.035, 0.05, h, P.steelDark, 0, h / 2, 0, { ol: 1.1, seg: 8 });
  box(g, 0.34, 0.05, 0.06, P.steelDark, 0.12, h - 0.02, 0, { ol: 1.0 });
  box(g, 0.16, 0.12, 0.16, P.warmLight, 0.26, h - 0.11, 0, { ol: 1.0, mat: T(0xfff0c8) });
  const gl = glow(g, 0xffd98a, 0.62, 0.26, h - 0.12, 0, 0.55);
  if (o.ol !== false) { /* outlined above */ }
  return { g, gl };
}

// bunting: string of little triangle flags between two points (flutter animated)
const buntingItems = [];
export function bunting(parent, a, b, n = 10, colors = [P.flagRed, P.flagBlue, P.flagYellow, P.flagGreen], sag = 0.12) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const geo = new THREE.BufferGeometry();
  const tri = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.055, 0), new THREE.Vector2(0.055, 0), new THREE.Vector2(0, -0.15)]));
  // rope
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    const p = A.clone().lerp(B, k); p.y -= Math.sin(k * Math.PI) * sag;
    pts.push(p);
  }
  const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a4250 }));
  parent.add(rope);
  geo.dispose();
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const p = A.clone().lerp(B, k); p.y -= Math.sin(k * Math.PI) * sag;
    const m = new THREE.Mesh(tri, T(colors[i % colors.length], { side: THREE.DoubleSide }));
    m.position.copy(p);
    m.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
    m.castShadow = false; m.receiveShadow = false;
    parent.add(m);
    buntingItems.push({ m, ph: i * 1.37 + a[0] * 2.1 + a[2] });
  }
}
export function initBuntingAnimation() {
  if (!buntingItems.length) return;
  onUpdate((t) => {
    for (const it of buntingItems) {
      it.m.rotation.x = Math.sin(t * 2.6 + it.ph) * 0.32 + Math.sin(t * 4.1 + it.ph * 1.7) * 0.12;
    }
  });
}
