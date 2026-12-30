import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, group, outline, glow, onUpdate, canvasTex, rng } from './core.js';
import { tex, houseWallTex, labelTex } from './textures.js';
import { gableRoof, gableHouse, lampPost } from './kit.js';
import { steam } from './atmosphere.js';

const pastel = [P.pastelPink, P.pastelCream, P.pastelBlue, P.pastelMint, P.pastelYellow, P.pastelLilac];

export function buildVillage(scene) {
  const g = group(scene, 0, 0, 0, 0, 'village');

  // ---------- entrance road (packed snow) ----------
  const roadMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.packedSnow });
  const road = plane(g, 1.15, 9.4, roadMat, 1.5, 0.016, 8.95, { rx: -Math.PI / 2, ol: false });
  road.receiveShadow = true;
  // snow banks along the road
  for (const sx of [-1, 1]) {
    const bank = cyl(g, 0.13, 0.13, 9.2, P.frosted, 1.5 + sx * 0.68, 0.03, 8.95, { rx: Math.PI / 2, ol: 1.0, seg: 8 });
    bank.scale.y = 1;
    // vary bank radius via scale.x/z
    bank.scale.set(1, 1, 0.65);
    bank.castShadow = false;
  }
  // village footpaths
  const path1 = plane(g, 1.0, 3.6, roadMat, 0.95, 0.015, 8.6, { rx: -Math.PI / 2, ol: false });
  path1.receiveShadow = true;
  const path2 = plane(g, 6.2, 0.75, roadMat, -3.3, 0.017, 8.62, { rx: -Math.PI / 2, ol: false, ry: -0.03 });
  path2.receiveShadow = true;
  const path3 = plane(g, 0.65, 2.8, roadMat, -9.2, 0.016, 8.6, { rx: -Math.PI / 2, ol: false });
  path3.receiveShadow = true;

  // ---------- APPI KOGEN gate arch + flags ----------
  {
    const gx = 1.5, gz = 12.45;
    const arch = group(g, gx, 0, gz, 0, 'gate');
    for (const s of [-1, 1]) {
      box(arch, 0.3, 0.22, 0.3, P.stone, s * 0.85, 0.11, 0, { ol: 1.3 });
      box(arch, 0.16, 1.9, 0.16, P.woodDark, s * 0.85, 1.1, 0, { ol: 1.45 });
      box(arch, 0.22, 0.1, 0.22, P.roofSnow, s * 0.85, 2.1, 0, { ol: 1.1 });
      box(arch, 0.22, 0.3, 0.22, P.stone, s * 0.85, 0.3, 0, { ol: 1.3 });
    }
    box(arch, 2.5, 0.2, 0.2, P.wood, 0, 2.04, 0, { ol: 1.45 });
    box(arch, 2.56, 0.08, 0.26, P.roofSnow, 0, 2.18, 0, { ol: 1.2 });
    box(arch, 1.95, 0.52, 0.1, P.woodDark, 0, 1.62, 0, { ol: 1.4 });
    const signTex = canvasTex(640, 170, (ctx, w, h) => {
      const gr = ctx.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#1f6a52'); gr.addColorStop(1, '#2f86a8');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f7f3e6'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'italic bold 76px "Arial Black",Arial,sans-serif';
      ctx.fillText('APPI KOGEN', w / 2, 62);
      ctx.font = 'bold 40px "Yu Gothic","Microsoft JhengHei",sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('安 比 高 原', w / 2, 128);
    });
    const sm = new THREE.MeshToonMaterial({ map: signTex, gradientMap: T(0xffffff).gradientMap });
    plane(arch, 1.86, 0.48, sm, 0, 1.62, 0.055, { ol: false });
    const sm2 = new THREE.MeshToonMaterial({ map: signTex, gradientMap: T(0xffffff).gradientMap });
    plane(arch, 1.86, 0.48, sm2, 0, 1.62, -0.055, { ol: false, ry: Math.PI });
    // flags on tall poles beside the gate
    const flags = [];
    for (const [s, col] of [[-1, P.flagOrange], [1, P.flagBlue]]) {
      const px = s * 1.45, pz = 0.15;
      cyl(arch, 0.028, 0.036, 2.5, P.steel, px, 1.25, pz, { ol: 1.15, seg: 8 });
      add(arch, new THREE.SphereGeometry(0.05, 8, 6), P.gold ? 0xd9b25a : 0xd9b25a, px, 2.53, pz, { ol: 1.0 });
      const fg = plane(arch, 0.78, 0.46, T(col, { side: THREE.DoubleSide }), px + s * 0.42, 2.22, pz, { ol: false });
      fg.geometry.translate(-0.39 * s, 0, 0);
      flags.push({ fg, ph: s * 1.3 });
      // snow at pole base
      add(arch, new THREE.SphereGeometry(0.16, 8, 6), P.roofSnow, px, 0.05, pz, { ol: 1.0 }).scale.set(1, 0.45, 1);
    }
    onUpdate((t) => {
      for (const f of flags) {
        f.fg.rotation.y = Math.sin(t * 2.7 + f.ph) * 0.32 + Math.sin(t * 6.1 + f.ph) * 0.1;
        f.fg.scale.x = 0.9 + 0.1 * Math.sin(t * 5.3 + f.ph);
      }
    });
  }
  // lamps along the avenue
  lampPost(g, 0.66, 6.15, 1.5, { ry: 0 });
  lampPost(g, 2.34, 8.25, 1.5, { ry: Math.PI });
  lampPost(g, 0.66, 10.4, 1.5, { ry: 0 });

  // ---------- pension village ----------
  const lodges = [
    [-11.6, 7.15, 0.12, 1.55, 1.15, 0.95, 0.56, 0, 1],
    [-9.55, 7.45, -0.08, 1.5, 1.12, 1.05, 0.62, 1, 2],
    [-7.45, 7.15, 0.1, 1.55, 1.15, 0.92, 0.56, 2, 3],
    [-11.85, 9.5, 0.06, 1.5, 1.12, 1.0, 0.6, 3, 4],
    [-9.8, 9.75, -0.1, 1.55, 1.15, 0.95, 0.58, 4, 5],
    [-7.7, 9.6, 0.1, 1.5, 1.12, 1.02, 0.64, 5, 6],
    [-11.25, 11.5, -0.05, 1.45, 1.1, 0.92, 0.56, 1, 7],
    [-8.95, 11.4, 0.08, 1.5, 1.12, 1.0, 0.6, 0, 8],
    [-6.25, 11.45, -0.1, 1.45, 1.08, 0.95, 0.62, 2, 9],
  ];
  lodges.forEach(([x, z, ry, w, d, h, rise, ci, seed], i) => {
    const col = pastel[ci];
    const wallTex = houseWallTex({ base: col, cols: 3, rows: 1, lit: 0.6, win: [0.3, 0.44], seed: 500 + seed, frame: '#ffffff', dark: 0x3f5b7e });
    const hg = gableHouse(g, { x, z, ry, w, d, h, rise, wall: 0xffffff, wallOpts: { map: wallTex }, ov: 0.16, thick: 0.1, ol: 1.4, name: 'pension' + i });
    // door + step (front is +z in local frame)
    box(hg, 0.24, 0.42, 0.05, P.woodMid, w * 0.28, 0.21, d / 2 + 0.02, { ol: 1.2 });
    box(hg, 0.34, 0.06, 0.16, P.stoneLight, w * 0.28, 0.03, d / 2 + 0.1, { ol: 1.1 });
    // chimney with snow cap (+ steam on some)
    const cx = -w * 0.3, cz = -d * 0.12;
    box(hg, 0.2, 0.55, 0.2, P.brownHotelDark, cx, h + rise * 0.55 + 0.18, cz, { ol: 1.25 });
    box(hg, 0.26, 0.06, 0.26, P.roofSnow, cx, h + rise * 0.55 + 0.48, cz, { ol: 1.0 });
    if (i % 2 === 0) steam(hg, cx, h + rise * 0.55 + 0.54, cz, { n: 4, rise: 1.0, size: 0.3, period: 4.4 + (i % 3) * 0.6, op: 0.34, seed: 300 + i });
    glow(hg, 0xffcf80, 0.75, 0, 0.42, d / 2 + 0.12, 0.3);
  });

  // ---------- HOUSE APPI log restaurant ----------
  {
    const hx = -1.5, hz = 8.3;
    const hg = group(g, hx, 0, hz, 0.05, 'house-appi');
    const w = 2.4, d = 1.72, h = 1.08, rise = 0.78;
    const logMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.logWall, gradientMap: T(0xffffff).gradientMap });
    box(hg, w, h, d, 0xffffff, 0, h / 2, 0, { ol: 1.5, mat: logMat });
    box(hg, w + 0.14, 0.14, d + 0.14, P.stone, 0, 0.07, 0, { ol: 1.4 });
    const triGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(d / 2, 0), new THREE.Vector2(-d / 2, 0), new THREE.Vector2(0, rise)]));
    const gm = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.plankDark, side: THREE.DoubleSide, gradientMap: T(0xffffff).gradientMap });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(triGeo, gm);
      m.position.set(s * (w / 2 - 0.012), h, 0); m.rotation.y = Math.PI / 2; hg.add(m);
    }
    const roof = gableRoof(w + 0.1, d + 0.1, rise, { ov: 0.26, thick: 0.14, ol: 1.5 });
    roof.position.y = h; hg.add(roof);
    // stone chimney on the left gable
    box(hg, 0.42, 1.9, 0.5, P.stone, -w / 2 - 0.12, 0.95, -0.15, { ol: 1.45 });
    box(hg, 0.5, 0.08, 0.58, P.roofSnow, -w / 2 - 0.12, 1.94, -0.15, { ol: 1.2 });
    steam(hg, -w / 2 - 0.12, 2.02, -0.15, { n: 6, rise: 1.6, size: 0.42, period: 5.4, op: 0.4, seed: 77 });
    // windows + door
    const winMat = new THREE.MeshToonMaterial({ color: 0xffdc96, emissive: 0x9a6a1e, gradientMap: T(0xffffff).gradientMap });
    const zf = d / 2 + 0.012;
    for (const wx of [-0.72, -0.1]) {
      plane(hg, 0.48, 0.46, winMat, wx, 0.56, zf, { ol: false });
      box(hg, 0.52, 0.04, 0.06, P.woodDark, wx, 0.24, zf + 0.01, { ol: 1.0 });
      box(hg, 0.04, 0.46, 0.05, P.woodDark, wx, 0.56, zf + 0.01, { ol: false, cast: false });
      glow(hg, 0xffcf80, 0.95, wx, 0.54, zf + 0.14, 0.34);
    }
    box(hg, 0.4, 0.62, 0.06, P.woodDark, 0.72, 0.34, zf, { ol: 1.3 });
    plane(hg, 0.28, 0.24, winMat, 0.72, 0.46, zf + 0.035, { ol: false });
    box(hg, 0.56, 0.06, 0.3, P.stoneLight, 0.72, 0.03, zf + 0.14, { ol: 1.1 });
    // house sign above the door
    const signT = labelTex('HOUSE APPI', { bg: '#f4ead2', fg: '#5a3a22', w: 512, h: 104, font: 'bold 60px "Arial Black",Arial,sans-serif', radius: 10, border: '#5a3a22' });
    const sm = new THREE.MeshToonMaterial({ map: signT, gradientMap: T(0xffffff).gradientMap });
    box(hg, 1.42, 0.28, 0.06, P.woodDark, 0.1, 1.02, zf + 0.04, { ol: 1.25 });
    plane(hg, 1.34, 0.24, sm, 0.1, 1.02, zf + 0.075, { ol: false });
    // outdoor terrace: deck + 2 tables with red blankets
    box(hg, 1.9, 0.06, 0.85, P.woodMid, 0.2, 0.03, zf + 0.48, { ol: 1.3 });
    box(hg, 1.94, 0.05, 0.88, P.roofSnow, 0.2, 0.02, zf + 0.48, { ol: false, cast: false }).visible = false;
    for (const tx of [-0.35, 0.7]) {
      const t = group(hg, tx, 0.06, zf + 0.45, 0, 'table');
      cyl(t, 0.17, 0.17, 0.04, P.woodLight, 0, 0.3, 0, { ol: 1.15, seg: 12 });
      cyl(t, 0.03, 0.05, 0.3, P.woodDark, 0, 0.15, 0, { ol: 1.1, seg: 8 });
      box(t, 0.42, 0.04, 0.2, P.wood, 0, 0.2, 0.34, { ol: 1.1 });
      box(t, 0.42, 0.04, 0.2, P.wood, 0, 0.2, -0.34, { ol: 1.1 });
      box(t, 0.42, 0.02, 0.2, P.red, 0, 0.225, 0.34, { ol: false });
      box(t, 0.42, 0.02, 0.2, P.red, 0, 0.225, -0.34, { ol: false });
      for (const s of [-1, 1]) for (const s2 of [-1, 1]) cyl(t, 0.018, 0.018, 0.19, P.woodDark, s * 0.17, 0.095, s2 * 0.34, { ol: false, seg: 6 });
      add(t, new THREE.CylinderGeometry(0.04, 0.04, 0.07, 8), T(0xffc46a, { emissive: 0x8a5a14 }), 0.06, 0.36, 0.02, { ol: 1.0 });
      glow(t, 0xffc060, 0.45, 0.06, 0.38, 0.02, 0.6);
    }
  }

  return { g };
}
