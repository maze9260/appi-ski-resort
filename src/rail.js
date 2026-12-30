import * as THREE from 'three';
import { P, T, add, box, cyl, sph, plane, group, instanced, outline, glow, onUpdate, canvasTex } from './core.js';
import { tex, labelTex } from './textures.js';
import { gableRoof, lampPost } from './kit.js';

const TRACK_Z = 13.75;
const CYCLE = 46, STOP_X = -2.4, DWELL = 13.5, RUN = 11.0, HIDE = 20.4, APPROACH = 11.0, PHASE = 76.5;

export function trainXAt(t) {
  const d = (((t - PHASE) % CYCLE) + CYCLE) % CYCLE;
  if (d <= DWELL) return STOP_X;
  if (d <= DWELL + RUN) {
    const u = (d - DWELL) / RUN;
    return STOP_X + HIDE * Math.pow(u, 2.1);
  }
  const d2 = d - (DWELL + RUN);
  const left = CYCLE - DWELL - RUN;
  if (d2 < left - APPROACH) return STOP_X - HIDE;
  const ua = (d2 - (left - APPROACH)) / APPROACH;
  return STOP_X - HIDE * Math.pow(1 - ua, 2.1);
}

function trainSideTex() {
  return canvasTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d9dee6'; ctx.fillRect(0, 0, w, h);
    // roof shading
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, w, 10);
    // stripes
    ctx.fillStyle = '#2c6eb5'; ctx.fillRect(0, 82, w, 14);
    ctx.fillStyle = '#3f9e6e'; ctx.fillRect(0, 98, w, 5);
    // doors
    for (const dx of [26, 442]) {
      ctx.fillStyle = '#c9cfd9'; ctx.fillRect(dx, 26, 44, 86);
      ctx.strokeStyle = 'rgba(60,70,90,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(dx, 26, 44, 86);
      ctx.beginPath(); ctx.moveTo(dx + 22, 26); ctx.lineTo(dx + 22, 112); ctx.stroke();
      ctx.fillStyle = '#2c3f5c'; ctx.fillRect(dx + 7, 34, 30, 30);
    }
    // windows
    const lit = [1, 4];
    for (let i = 0; i < 6; i++) {
      const x = 86 + i * 57;
      ctx.fillStyle = lit.includes(i) ? '#ffd98a' : '#2c3f5c';
      ctx.fillRect(x, 30, 46, 34);
      if (lit.includes(i)) { ctx.fillStyle = 'rgba(255,248,220,0.6)'; ctx.fillRect(x + 2, 32, 14, 30); }
      else { ctx.fillStyle = 'rgba(190,225,255,0.32)'; ctx.beginPath(); ctx.moveTo(x, 64); ctx.lineTo(x + 26, 30); ctx.lineTo(x + 40, 30); ctx.lineTo(x + 12, 64); ctx.fill(); }
      ctx.strokeStyle = 'rgba(40,50,70,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(x, 30, 46, 34);
    }
  });
}

export function buildRail(scene) {
  const g = group(scene, 0, 0, 0, 0, 'rail');

  // ---------- permanent way ----------
  box(g, 29.7, 0.09, 0.88, 0x8e97aa, 0, 0.045, TRACK_Z, { ol: false });
  const sleepers = [];
  for (let x = -14.7; x <= 14.7; x += 0.3) sleepers.push({ p: [x, 0.11, TRACK_Z], r: [0, 0, 0], s: [1, 1, 1] });
  instanced(g, new THREE.BoxGeometry(0.1, 0.05, 0.64), 0x54463c, sleepers, { ol: false, cast: false });
  for (const s of [-1, 1]) {
    box(g, 29.7, 0.055, 0.05, 0x69728a, 0, 0.17, TRACK_Z + s * 0.21, { ol: false });
    box(g, 29.7, 0.06, 0.1, 0xf4f9ff, 0, 0.04, TRACK_Z + s * 0.46, { ol: false, cast: false });
  }

  // ---------- platform (in front of the track, visible from the viewer side) ----------
  const PY = 0.3;
  const plat = group(g, -1.4, 0, 14.52, 0, 'platform');
  box(plat, 4.1, PY, 0.92, P.stone, 0, PY / 2, 0, { ol: 1.4 });
  box(plat, 4.1, 0.03, 0.92, new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.packedSnow }), 0, PY + 0.015, 0, { ol: false, cast: false });
  box(plat, 4.0, 0.022, 0.07, P.yellow, 0, PY + 0.04, -0.38, { ol: false, cast: false });
  // snow bank along the outer edge (with a gap for the crossing path)
  for (const [sx, sw] of [[-1.05, 2.0], [1.62, 0.86]]) {
    const b = cyl(plat, 0.1, 0.1, sw, P.frosted, sx, PY + 0.03, 0.42, { rx: 0, rz: Math.PI / 2, ol: 1.0, seg: 8, cast: false });
    b.scale.set(0.64, 1, 1);
  }
  // station hut
  const hut = group(plat, -1.18, PY, -0.02, 0, 'station-hut');
  box(hut, 1.2, 0.84, 0.8, 0xf1e7d0, 0, 0.42, 0, { ol: 1.4 });
  box(hut, 1.24, 0.2, 0.84, P.wood, 0, 0.1, 0, { ol: 1.3 });
  const hr = gableRoof(1.28, 0.88, 0.38, { ov: 0.14, thick: 0.09, ol: 1.35 });
  hr.position.y = 0.84; hut.add(hr);
  plane(hut, 0.34, 0.3, T(0xffdf9f, { emissive: 0x906820 }), -0.28, 0.5, 0.41, { ol: false });
  box(hut, 0.26, 0.52, 0.04, P.woodDark, 0.3, 0.26, 0.405, { ol: 1.15 });
  box(hut, 0.42, 0.14, 0.03, P.woodDark, -0.28, 0.28, 0.41, { ol: 1.0 });
  glow(hut, 0xffcf80, 0.85, -0.28, 0.5, 0.52, 0.36);
  // station name board 「安比高原」 (faces the viewer)
  {
    const nb = group(plat, 0.52, PY, 0.16, 0, 'name-board');
    for (const s of [-1, 1]) cyl(nb, 0.028, 0.032, 0.86, P.steelDark, s * 0.5, 0.43, 0, { ol: 1.1, seg: 6 });
    const nm = new THREE.MeshToonMaterial({
      map: labelTex('安比高原', { bg: '#ffffff', fg: '#1c2a48', w: 420, h: 140, font: 'bold 86px "Yu Gothic","Meiryo",sans-serif', radius: 8, border: '#1c2a48' }),
      gradientMap: T(0xffffff).gradientMap,
    });
    box(nb, 1.18, 0.4, 0.06, 0xf4f7fb, 0, 0.92, 0, { ol: 1.35 });
    box(nb, 1.2, 0.065, 0.07, P.trainStripe, 0, 0.745, 0, { ol: 1.1 });
    plane(nb, 1.1, 0.32, nm, 0, 0.95, 0.034, { ol: false });
    box(nb, 1.24, 0.05, 0.1, P.roofSnow, 0, 1.14, 0, { ol: 1.0 });
  }
  // bench
  box(plat, 0.56, 0.045, 0.18, P.wood, 0.55, PY + 0.17, 0.06, { ol: 1.1 });
  box(plat, 0.56, 0.2, 0.04, P.wood, 0.55, PY + 0.3, 0.15, { ol: 1.1 });
  for (const s of [-1, 1]) box(plat, 0.045, 0.16, 0.16, P.steelDark, 0.55 + s * 0.23, PY + 0.08, 0.06, { ol: 1.0 });
  lampPost(plat, -1.95, -0.1, 1.5, { y: PY, ry: -0.4 });
  lampPost(plat, 1.85, -0.1, 1.5, { y: PY, ry: Math.PI + 0.4 });
  // small station sign totem by the forecourt
  {
    const tg = group(g, 2.35, 0, 14.62, -0.06, 'station-totem');
    cyl(tg, 0.035, 0.045, 1.1, P.woodDark, 0, 0.55, 0, { ol: 1.2, seg: 8 });
    const tm = new THREE.MeshToonMaterial({ map: labelTex('安比高原駅', { bg: '#2f6fd0', fg: '#ffffff', w: 340, h: 96, font: 'bold 54px "Yu Gothic","Microsoft JhengHei",sans-serif', radius: 16, border: '#ffffff' }), gradientMap: T(0xffffff).gradientMap });
    box(tg, 0.86, 0.26, 0.05, P.woodDark, 0, 1.08, -0.02, { ol: 1.2 });
    plane(tg, 0.82, 0.22, tm, 0, 1.08, 0.012, { ol: false });
    box(tg, 0.9, 0.05, 0.08, P.roofSnow, 0, 1.23, 0, { ol: 1.0 });
  }

  // ---------- level crossing at x = 1.5 (continues the entrance avenue) ----------
  {
    const rd = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.packedSnow });
    const c1 = plane(g, 1.3, 0.75, rd, 1.5, 0.02, 12.9, { rx: -Math.PI / 2, ol: false });
    const c2 = plane(g, 1.3, 0.95, rd, 1.5, 0.02, 14.5, { rx: -Math.PI / 2, ol: false });
    c1.receiveShadow = true; c2.receiveShadow = true;
    box(g, 1.24, 0.075, 0.6, 0x8f96a6, 1.5, 0.135, TRACK_Z, { ol: 1.1 });
    for (const s of [-1, 1]) box(g, 1.26, 0.09, 0.07, 0x6b7284, 1.5, 0.14, TRACK_Z + s * 0.33, { ol: 1.0 });
    // crossing signal
    const sg = group(g, 2.5, 0, 13.05, -0.25, 'crossing');
    cyl(sg, 0.032, 0.042, 1.2, P.steelDark, 0, 0.6, 0, { ol: 1.2, seg: 8 });
    for (const s of [-1, 1]) {
      const xb = box(sg, 0.56, 0.085, 0.035, P.yellow, 0, 1.06, 0.03, { ol: 1.2 });
      xb.rotation.z = s * 0.72;
    }
    for (const s of [-1, 1]) { const xb2 = box(sg, 0.56, 0.085, 0.02, 0x2b2529, 0, 1.06, 0.045, { ol: false }); xb2.rotation.z = s * 0.72; }
    box(sg, 0.3, 0.11, 0.07, 0x2b303c, 0, 0.72, 0.04, { ol: 1.15 });
    const lights = [];
    for (const s of [-1, 1]) {
      const l = add(sg, new THREE.SphereGeometry(0.045, 10, 8), T(0xff4a3a, { emissive: 0x701008 }), s * 0.08, 0.72, 0.085, { ol: 1.0 });
      const gl = glow(sg, 0xff4530, 0.5, s * 0.08, 0.72, 0.11, 0.0);
      lights.push(gl);
      cyl(sg, 0.06, 0.06, 0.05, 0x2b303c, s * 0.08, 0.755, 0.085, { rx: Math.PI / 2, ol: false, seg: 8 });
    }
    onUpdate((t) => {
      const near = Math.abs(trainXAt(t) - 1.5) < 9.5;
      const k = Math.floor(t * 2.4) % 2;
      lights[0].material.opacity = near && k === 0 ? 0.95 : 0.0;
      lights[1].material.opacity = near && k === 1 ? 0.95 : 0.0;
    });
  }

  // ---------- train (2-car local, silver with blue + green stripes) ----------
  const sideMat = new THREE.MeshToonMaterial({ map: trainSideTex(), gradientMap: T(0xffffff).gradientMap });
  const bodyMat = T(P.trainBody);
  const train = group(g, STOP_X, 0, TRACK_Z, 0, 'train');
  for (const off of [-1.55, 1.55]) {
    const car = group(train, off, 0, 0, 0, 'car');
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.64, 0.6), [bodyMat, bodyMat, T(P.trainRoof), T(0x3a3f4a), sideMat, sideMat]);
    body.position.y = 0.52; body.castShadow = true; body.receiveShadow = true;
    car.add(body);
    outline(body, 1.45);
    box(car, 2.82, 0.08, 0.5, P.trainRoof, 0, 0.88, 0, { ol: 1.2 });
    box(car, 2.88, 0.055, 0.54, P.roofSnow, 0, 0.945, 0, { ol: 1.1 });
    // AC units on the roof
    for (const ax of [-0.55, 0.55]) box(car, 0.5, 0.06, 0.4, P.steelDark, ax, 0.955, 0, { ol: 1.0 });
    // underframe + bogies + wheels
    box(car, 2.72, 0.13, 0.46, 0x3a3f4a, 0, 0.15, 0, { ol: 1.1 });
    for (const bx of [-0.95, 0.95]) {
      box(car, 0.56, 0.14, 0.5, 0x2e3340, bx, 0.11, 0, { ol: 1.1 });
      for (const wx of [-0.17, 0.17]) for (const wz of [-0.24, 0.24]) {
        const wh = cyl(car, 0.1, 0.1, 0.06, 0x252a36, bx + wx, 0.1, wz, { ol: 1.0, seg: 10 });
        wh.rotation.x = Math.PI / 2;
      }
    }
    // end windows / gangway
    for (const s of [-1, 1]) {
      plane(car, 0.34, 0.2, T(P.glassDark), s * 1.503, 0.62, 0, { ol: false, ry: s * Math.PI / 2 });
      box(car, 0.05, 0.5, 0.3, 0x3a3f4a, s * 1.52, 0.5, 0, { ol: 1.0 });
    }
    // headlights + taillights at the outer ends
    const outer = off < 0 ? -1 : 1;
    for (const s of [-1, 1]) {
      add(car, new THREE.SphereGeometry(0.04, 8, 6), T(0xfff2c8, { emissive: 0x9a8a40 }), outer * 1.51, 0.36, s * 0.18, { ol: false });
      glow(car, 0xffe9a8, 0.55, outer * 1.56, 0.36, s * 0.18, 0.75);
      add(car, new THREE.SphereGeometry(0.03, 8, 6), T(0xff5a48, { emissive: 0x801810 }), -outer * 1.51, 0.36, s * 0.18, { ol: false });
    }
  }
  onUpdate((t) => {
    const x = trainXAt(t);
    train.visible = Math.abs(x) < 16.6;
    train.position.x = x;
    train.position.y = 0.004 * Math.sin(t * 11.0) * (Math.abs(x - STOP_X) > 0.05 ? 1 : 0);
  });

  return { g };
}
