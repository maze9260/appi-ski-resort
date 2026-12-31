import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, group, outline, glow, onUpdate, canvasTex } from './core.js';
import { tex, facadeTex, houseWallTex, labelTex } from './textures.js';
import { gableRoof, gableHouse, snowTopped, lampPost } from './kit.js';
import { steam } from './atmosphere.js';

function texClone(t, rx, ry) {
  const c = t.clone(); c.needsUpdate = true;
  c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry);
  return c;
}

export function buildHotel(scene) {
  const g = group(scene, 0, 0, 0, 0, 'hotel');
  const TOP = 1.0;

  // ================= terrace platform =================
  const cx = 4.0, cz = -0.7, tw = 13.2, td = 7.8;
  const wallF = new THREE.MeshToonMaterial({ color: 0xffffff, map: texClone(tex.stoneWall, 4.4, 1.15) });
  const wallS = new THREE.MeshToonMaterial({ color: 0xffffff, map: texClone(tex.stoneWall, 2.6, 1.15) });
  const topM = new THREE.MeshToonMaterial({ color: 0xffffff, map: texClone(tex.plaza, 3.2, 2.0) });
  const backM = new THREE.MeshToonMaterial({ color: P.stoneDark });
  const terr = new THREE.Mesh(new THREE.BoxGeometry(tw, TOP, td), [wallS, wallS, topM, backM, wallF, wallS]);
  terr.position.set(cx, TOP / 2, cz);
  terr.castShadow = true; terr.receiveShadow = true;
  terr.name = 'terrace';
  g.add(terr);
  outline(terr, 1.5);
  // snow cornice on the front + side rims
  box(g, tw + 0.06, 0.08, 0.34, P.roofSnow, cx, TOP + 0.03, 3.02, { ol: 1.15 });
  box(g, 0.3, 0.08, td + 0.06, P.roofSnow, -2.44, TOP + 0.03, cz, { ol: 1.15 });
  box(g, 0.3, 0.08, td + 0.06, P.roofSnow, 10.44, TOP + 0.03, cz, { ol: 1.15 });

  // front railing (two runs, leaving the stair opening at x 0.95..2.25)
  const railRun = (x0, x1) => {
    const n = Math.max(2, Math.round((x1 - x0) / 0.52));
    for (let i = 0; i <= n; i++) cyl(g, 0.028, 0.032, 0.4, P.wood, x0 + (x1 - x0) * i / n, TOP + 0.2, 3.03, { ol: 1.1, seg: 6 });
    box(g, x1 - x0, 0.045, 0.05, P.wood, (x0 + x1) / 2, TOP + 0.4, 3.03, { ol: 1.1 });
    box(g, x1 - x0, 0.035, 0.04, P.wood, (x0 + x1) / 2, TOP + 0.24, 3.03, { ol: 1.0 });
    box(g, x1 - x0 + 0.04, 0.05, 0.1, P.roofSnow, (x0 + x1) / 2, TOP + 0.445, 3.03, { ol: 1.0 });
  };
  railRun(-2.35, 0.85); railRun(2.35, 10.3);

  // entrance stairs x 0.95..2.25
  {
    const sx = 1.6, sw = 1.3, steps = 6, rise = TOP / steps, depth = 0.245, z0 = 3.2 + depth * steps; // 4.67
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * rise;
      box(g, sw, h, depth, P.stone, sx, h / 2, z0 - depth * (i + 0.5), { ol: 1.25 });
      box(g, sw + 0.02, 0.035, depth - 0.02, P.roofSnow, sx, h + 0.015, z0 - depth * (i + 0.5), { ol: 1.0 });
    }
    for (const s of [-1, 1]) {
      box(g, 0.16, 0.62, depth * steps, P.stoneDark, sx + s * (sw / 2 + 0.08), 0.31, z0 - depth * steps / 2, { ol: 1.3 });
      box(g, 0.2, 0.08, depth * steps + 0.04, P.roofSnow, sx + s * (sw / 2 + 0.08), 0.66, z0 - depth * steps / 2, { ol: 1.1 });
      box(g, 0.2, 0.08, depth * steps + 0.04, P.roofSnow, sx + s * (sw / 2 + 0.08), 0.36, z0 - depth * steps * 0.35, { ol: 1.1 });
    }
    // lamps flanking the stairs
    lampPost(g, 0.7, 4.72, 1.55, { ry: 0 });
    lampPost(g, 2.5, 4.72, 1.55, { ry: Math.PI });
    lampPost(g, 6.4, 3.35, 1.5, { ry: 0 });
    lampPost(g, 9.9, 3.35, 1.5, { ry: Math.PI });
  }

  // ================= main tower (ANA InterContinental style, 17F) =================
  const towerMat = new THREE.MeshToonMaterial({
    map: facadeTex({ base: P.hotel, floors: 17, cols: 5, lit: 0.13, seed: 901, band: 0.40 }),
    gradientMap: T(0xffffff).gradientMap,
  });
  const towerMatSide = new THREE.MeshToonMaterial({
    map: facadeTex({ base: P.hotelShade, floors: 17, cols: 4, lit: 0.13, seed: 902, band: 0.40 }),
    gradientMap: T(0xffffff).gradientMap,
  });
  const snowTop = T(P.roofSnow);
  const TX = 3.4, TZ = -1.95, TWD = 2.3, TDP = 1.95, TH = 5.6;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(TWD, TH, TDP), [towerMatSide, towerMatSide, snowTop, snowTop, towerMat, towerMatSide]);
  tower.position.set(TX, TOP + TH / 2, TZ);
  tower.castShadow = true; tower.receiveShadow = true;
  tower.name = 'tower';
  g.add(tower);
  outline(tower, 1.6);
  // corner trims
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, 0.11, TH, 0.11, P.hotelTrim, TX + sx * (TWD / 2 - 0.01), TOP + TH / 2, TZ + sz * (TDP / 2 - 0.01), { ol: 1.15 });
  }
  // parapet + snow roof + penthouse + mast
  box(g, TWD + 0.1, 0.2, TDP + 0.1, P.hotelDark, TX, TOP + TH + 0.1, TZ, { ol: 1.4 });
  box(g, TWD + 0.14, 0.11, TDP + 0.14, P.roofSnow, TX, TOP + TH + 0.25, TZ, { ol: 1.3 });
  snowTopped(g, 0.95, 0.3, 0.72, P.greyWall, TX + 0.35, TOP + TH + 0.3, TZ - 0.2, { ol: 1.3, snowT: 0.07 });
  cyl(g, 0.02, 0.03, 0.85, P.steel, TX + 0.35, TOP + TH + 0.3 + 0.30 + 0.42, TZ - 0.2, { ol: 1.0, seg: 6 });
  const beacon = sph(g, 0.055, T(0xff5a4a, { emissive: 0xa02010 }), TX + 0.35, TOP + TH + 0.3 + 0.3 + 0.86, TZ - 0.2, { ol: false, seg: 8 });
  const bGlow = glow(g, 0xff5040, 0.6, TX + 0.35, TOP + TH + 0.3 + 0.3 + 0.86, TZ - 0.2, 0.8);
  onUpdate((t) => {
    const k = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 2);
    bGlow.material.opacity = 0.15 + 0.75 * k;
  });

  // grey stair tower at the front-left corner
  const stx = TX - TWD / 2 + 0.12, stz = TZ + TDP / 2 + 0.05;
  box(g, 0.62, TH + 0.5, 0.62, P.greyLight, stx, TOP + (TH + 0.5) / 2, stz, { ol: 1.55 });
  box(g, 0.72, 0.1, 0.72, P.roofSnow, stx, TOP + TH + 0.55, stz, { ol: 1.3 });
  for (let i = 0; i < 6; i++) {
    box(g, 0.09, 0.34, 0.03, P.hotelWindow, stx, TOP + 0.75 + i * 0.82, stz + 0.325, { ol: false, cast: false });
  }

  // entrance porch in front of the tower
  const pz = TZ + TDP / 2;
  box(g, 1.72, 0.1, 0.9, P.hotelTrim, TX, TOP + 0.98, pz + 0.42, { ol: 1.4 });
  box(g, 1.76, 0.08, 0.94, P.roofSnow, TX, TOP + 1.07, pz + 0.42, { ol: 1.25 });
  for (const s of [-1, 1]) cyl(g, 0.05, 0.055, 0.95, P.hotelTrim, TX + s * 0.74, TOP + 0.47, pz + 0.8, { ol: 1.25, seg: 10 });
  const doorMat = new THREE.MeshToonMaterial({ color: 0xffe3a8, emissive: 0x8a6420, gradientMap: T(0xffffff).gradientMap });
  plane(g, 1.15, 0.58, doorMat, TX, TOP + 0.36, pz + 0.012, { ol: false });
  box(g, 1.26, 0.05, 0.05, P.woodDark, TX, TOP + 0.68, pz + 0.03, { ol: 1.0 });
  glow(g, 0xffd98a, 1.5, TX, TOP + 0.45, pz + 0.25, 0.42);
  plane(g, 0.82, 1.05, T(P.red), TX, TOP + 0.012, pz + 0.78, { rx: -Math.PI / 2, ol: false });

  // ================= yellow 5F wing (Crowne Plaza style) =================
  const WX = 7.4, WZ = -1.5, WW = 4.0, WD = 1.95, WH = 1.72;
  const wingMat = new THREE.MeshToonMaterial({
    map: facadeTex({ base: P.hotelLight, floors: 5, cols: 9, lit: 0.2, seed: 903, band: 0.42 }),
    gradientMap: T(0xffffff).gradientMap,
  });
  const wingMatSide = new THREE.MeshToonMaterial({
    map: facadeTex({ base: P.hotel, floors: 5, cols: 5, lit: 0.2, seed: 904, band: 0.42 }),
    gradientMap: T(0xffffff).gradientMap,
  });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(WW, WH, WD), [wingMatSide, wingMatSide, snowTop, snowTop, wingMat, wingMat]);
  wing.position.set(WX, TOP + WH / 2, WZ);
  wing.castShadow = true; wing.receiveShadow = true;
  wing.name = 'wing';
  g.add(wing);
  outline(wing, 1.55);
  // gable roof (ridge along x)
  const wroof = gableRoof(WW + 0.04, WD, 0.72, { ov: 0.16, thick: 0.1, ol: 1.35 });
  wroof.position.set(WX, TOP + WH, WZ);
  g.add(wroof);
  // gable end triangles (chartreuse)
  const triGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(WD / 2, 0), new THREE.Vector2(-WD / 2, 0), new THREE.Vector2(0, 0.72)]));
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(triGeo, T(P.hotelLight, { side: THREE.DoubleSide }));
    m.position.set(WX + s * (WW / 2 - 0.012), TOP + WH, WZ);
    m.rotation.y = Math.PI / 2;
    m.castShadow = true; g.add(m);
  }
  // dormers on the front slope
  for (const dx of [-1.25, 0, 1.25]) {
    const dz = WZ + 0.58;
    const dg = group(g, WX + dx, TOP + WH + 0.24, dz, 0, 'dormer');
    box(dg, 0.4, 0.34, 0.42, P.hotelLight, 0, 0.17, 0, { ol: 1.2 });
    plane(dg, 0.22, 0.2, T(0x35506e), 0, 0.19, 0.215, { ol: false });
    const dr = gableRoof(0.46, 0.4, 0.17, { ov: 0.06, thick: 0.06, ol: 1.1 });
    dr.position.y = 0.34; dg.add(dr);
  }
  // grey stair towers on the wing
  for (const dx of [-1.6, 1.62]) {
    const zs = WZ + WD / 2 + 0.03;
    box(g, 0.46, WH + 0.12, 0.42, P.greyWall, WX + dx, TOP + (WH + 0.12) / 2, zs, { ol: 1.45 });
    box(g, 0.54, 0.08, 0.5, P.roofSnow, WX + dx, TOP + WH + 0.16, zs, { ol: 1.2 });
    box(g, 0.12, 0.3, 0.03, P.hotelWindow, WX + dx, TOP + 1.25, zs + 0.22, { ol: false, cast: false });
  }

  // ================= brown hotel behind (ANA Holiday Inn style) =================
  {
    const bm = new THREE.MeshToonMaterial({
      map: houseWallTex({ base: P.brownHotel, cols: 6, rows: 4, lit: 0.28, seed: 905, win: [0.46, 0.44], frame: '#d9c9b4' }),
      gradientMap: T(0xffffff).gradientMap,
    });
    const bms = new THREE.MeshToonMaterial({
      map: houseWallTex({ base: P.brownHotelDark, cols: 4, rows: 4, lit: 0.28, seed: 906, win: [0.46, 0.44], frame: '#d9c9b4' }),
      gradientMap: T(0xffffff).gradientMap,
    });
    const bw = 3.6, bd = 1.8, bh = 2.35, bx = 10.75, bz = -3.45;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [bms, bms, snowTop, snowTop, bm, bms]);
    b.position.set(bx, TOP + bh / 2, bz);
    b.castShadow = true; b.receiveShadow = true;
    g.add(b);
    outline(b, 1.55);
    const br = gableRoof(bw + 0.04, bd, 0.6, { ov: 0.16, thick: 0.1, ol: 1.35 });
    br.position.set(bx, TOP + bh, bz); g.add(br);
    const tg = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(bd / 2, 0), new THREE.Vector2(-bd / 2, 0), new THREE.Vector2(0, 0.6)]));
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(tg, T(P.brownHotel, { side: THREE.DoubleSide }));
      m.position.set(bx + s * (bw / 2 - 0.012), TOP + bh, bz); m.rotation.y = Math.PI / 2; g.add(m);
    }
    // chimney + steam
    box(g, 0.28, 0.55, 0.28, P.brownHotelDark, bx - 1.1, TOP + bh + 0.62, bz - 0.2, { ol: 1.25 });
    box(g, 0.34, 0.07, 0.34, P.roofSnow, bx - 1.1, TOP + bh + 0.92, bz - 0.2, { ol: 1.1 });
    steam(g, bx - 1.1, TOP + bh + 1.0, bz - 0.2, { n: 5, rise: 1.5, size: 0.42, period: 5.2, op: 0.4, seed: 51 });
  }

  // ================= terrace props =================
  // shuttle bus + a parked car
  {
    const bus = group(g, 8.9, TOP, 1.55, 0.06, 'bus');
    box(bus, 1.5, 0.46, 0.56, 0xf4f7fb, 0, 0.38, 0, { ol: 1.35 });
    box(bus, 1.52, 0.07, 0.58, P.roofSnow, 0, 0.64, 0, { ol: 1.2 });
    plane(bus, 1.15, 0.2, T(P.hotelWindow), 0, 0.43, 0.285, { ol: false });
    plane(bus, 1.15, 0.2, T(P.hotelWindow), 0, 0.43, -0.285, { ol: false, ry: Math.PI });
    box(bus, 1.52, 0.06, 0.57, T(P.gondola), 0, 0.22, 0, { ol: 1.0 });
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.26, 0.26]) {
      const wh = cyl(bus, 0.105, 0.105, 0.08, 0x2c2f3a, sx, 0.105, sz, { ol: 1.1, seg: 12 });
      wh.rotation.x = Math.PI / 2;
    }
    const car = group(g, 6.4, TOP, 1.3, -0.04, 'car');
    {
      const hull = new THREE.Shape();
      hull.moveTo(-0.36, 0.10); hull.lineTo(-0.36, 0.29); hull.lineTo(-0.20, 0.28);
      hull.lineTo(-0.02, 0.28); hull.lineTo(0.10, 0.27); hull.lineTo(0.30, 0.245);
      hull.lineTo(0.36, 0.22); hull.lineTo(0.36, 0.10); hull.lineTo(0.28, 0.055);
      hull.lineTo(-0.28, 0.055); hull.closePath();
      const hg = new THREE.ExtrudeGeometry(hull, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 2, curveSegments: 3 });
      hg.translate(0, 0, -0.175);
      add(car, hg, T(0x8f3b31), 0, 0.02, 0, { ol: 1.15 });
      const cab = new THREE.Shape();
      cab.moveTo(-0.30, 0.285); cab.lineTo(-0.20, 0.425); cab.lineTo(0.03, 0.435); cab.lineTo(0.16, 0.295); cab.closePath();
      const cg = new THREE.ExtrudeGeometry(cab, { depth: 0.29, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1, curveSegments: 3 });
      cg.translate(0, 0.01, -0.145);
      add(car, cg, T(P.glassDark), 0, 0.02, 0, { ol: 0.9 });
      box(car, 0.21, 0.04, 0.27, P.roofSnow, -0.08, 0.465, 0, { ol: 0.9 });
      for (const s of [-1, 1]) {
        box(car, 0.025, 0.05, 0.09, 0xf0dfae, 0.372, 0.175, s * 0.105, { ol: false });
        box(car, 0.025, 0.045, 0.075, 0xa83a30, -0.372, 0.215, s * 0.105, { ol: false });
      }
      for (const sx of [-0.22, 0.22]) for (const sz of [-1, 1]) {
        const wh = cyl(car, 0.078, 0.078, 0.05, 0x23262e, sx, 0.078, sz * 0.17, { ol: 0.9, seg: 14 });
        wh.rotation.x = Math.PI / 2;
        const hub = cyl(car, 0.036, 0.036, 0.056, P.steel, sx, 0.078, sz * 0.172, { ol: false, seg: 10 });
        hub.rotation.x = Math.PI / 2;
      }
    }
  }
  // benches + planters along the front of the plaza
  for (const bx of [-1.6, 0.1, 6.6, 8.3]) {
    box(g, 0.72, 0.05, 0.22, P.wood, bx, TOP + 0.19, 2.72, { ol: 1.1 });
    box(g, 0.72, 0.22, 0.04, P.wood, bx, TOP + 0.32, 2.84, { ol: 1.1 });
    for (const s of [-1, 1]) box(g, 0.05, 0.18, 0.2, P.steelDark, bx + s * 0.3, TOP + 0.09, 2.72, { ol: 1.0 });
    box(g, 0.74, 0.035, 0.06, P.roofSnow, bx, TOP + 0.445, 2.84, { ol: 0.9 });
  }
  // "HOTEL" entrance totem near the stairs
  {
    const pm = new THREE.MeshToonMaterial({ map: labelTex('APPI GRAND HOTEL', { bg: '#1f4f86', fg: '#ffffff', w: 640, h: 110, font: 'bold 52px Arial,sans-serif', radius: 14, border: '#ffffff' }), gradientMap: T(0xffffff).gradientMap });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.32, 0.08), [T(P.woodDark), T(P.woodDark), T(P.roofSnow), T(P.woodDark), T(P.woodDark), T(P.woodDark)]);
    sign.position.set(-1.3, TOP + 0.78, 2.5);
    sign.castShadow = true; g.add(sign); outline(sign, 1.3);
    plane(g, 1.6, 0.27, pm, -1.3, TOP + 0.78, 2.545, { ol: false });
    for (const s of [-1, 1]) box(g, 0.08, 0.62, 0.08, P.woodDark, -1.3 + s * 0.72, TOP + 0.31, 2.5, { ol: 1.2 });
  }

  return { g, TOP };
}
