import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, group, outline, glow, onUpdate, rng } from './core.js';
import { tex, labelTex } from './textures.js';
import { gableRoof, lampPost, bunting } from './kit.js';
import { steam } from './atmosphere.js';
import { roughen } from './plants.js';

function signBoard(parent, x, z, ry, text, o = {}) {
  const g = group(parent, x, o.y || 0, z, ry, 'sign');
  const w = o.w || 1.05, h = o.h || 0.3;
  for (const s of [-1, 1]) cyl(g, 0.03, 0.04, 0.9, P.woodDark, s * w * 0.38, 0.45, 0, { ol: 1.15, seg: 6 });
  box(g, w, h, 0.06, o.bg || P.woodDark, 0, 0.92, 0, { ol: 1.25 });
  box(g, w + 0.04, 0.05, 0.1, P.roofSnow, 0, 0.92 + h / 2 + 0.02, 0, { ol: 1.0 });
  const m = new THREE.MeshToonMaterial({
    map: labelTex(text, { bg: o.lbg || '#2f6fd0', fg: '#ffffff', w: 420, h: 110, font: 'bold 58px "Yu Gothic","Microsoft JhengHei",sans-serif', radius: 14, border: '#ffffff' }),
    gradientMap: T(0xffffff).gradientMap,
  });
  plane(g, w - 0.08, h - 0.06, m, 0, 0.92, 0.036, { ol: false });
  return g;
}

export function buildSnowPlay(scene) {
  const g = group(scene, 0, 0, 0, 0, 'snowplay');

  // ================= 雪遊びランド (sled hill, igloo, snowmen) =================
  {
    // sled hill mound
    const hill = add(g, new THREE.SphereGeometry(1, 26, 14), new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.snow, gradientMap: T(0xffffff).gradientMap }), 4.85, -0.06, 7.15, { ol: false, cast: true, recv: true });
    hill.scale.set(2.05, 0.3, 1.35);
    hill.name = 'sled-hill';
    // sled track stripes down the front face
    for (const ox of [-0.55, 0, 0.55]) {
      const t = torus(g, 0.5, 0.03, 0xd6e6fa, 4.85 + ox, 0.02, 7.15, { rx: Math.PI / 2, seg: 16, rseg: 5, ol: false, cast: false });
      t.scale.set(0.9, 0.38, 1);
    }
    // perimeter flag sticks around the hill
    const fcols = [P.flagRed, P.flagBlue, P.flagYellow, P.flagGreen, P.flagOrange];
    for (let i = 0; i < 9; i++) {
      const a = -0.25 + (i / 8) * (Math.PI + 0.5);
      const px = 4.85 + Math.cos(a) * 2.15, pz = 7.15 + Math.sin(a) * 1.45;
      if (pz < 5.4) continue;
      cyl(g, 0.018, 0.022, 0.42, P.woodDark, px, 0.21, pz, { ol: 1.0, seg: 5 });
      const f = plane(g, 0.16, 0.11, T(fcols[i % 5], { side: THREE.DoubleSide }), px + 0.09, 0.37, pz, { ol: false });
    }
    signBoard(g, 3.15, 5.3, 0.25, '雪遊びランド', { lbg: '#e0703a' });

    // igloo
    const ig = group(g, 6.15, 0, 6.35, -0.35, 'igloo');
    const igm = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.iceBlocks, gradientMap: T(0xffffff).gradientMap });
    const dome = add(ig, new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), igm, 0, 0, 0, { ol: 1.4 });
    const tun = add(ig, new THREE.CylinderGeometry(0.24, 0.26, 0.36, 12, 1, false, 0, Math.PI), igm, 0, 0, 0.56, { ol: 1.35, rx: Math.PI / 2 });
    tun.scale.set(1, 1, 1);
    plane(ig, 0.3, 0.34, T(0x2c3a5a), 0, 0.17, 0.93, { ol: false });
    for (const s of [-1, 1]) box(ig, 0.1, 0.4, 0.3, igm, s * 0.24, 0.14, 0.62, { ol: 1.2 });

    // snowmen
    const snowman = (x, z, ry, hatCol, scarfCol) => {
      const s = group(g, x, 0, z, ry, 'snowman');
      sph(s, 0.23, P.snowLit, 0, 0.2, 0, { ol: 1.35 });
      sph(s, 0.165, P.snowLit, 0, 0.5, 0, { ol: 1.35 });
      sph(s, 0.115, P.snowLit, 0, 0.74, 0, { ol: 1.35 });
      cone(s, 0.03, 0.13, P.orange, 0, 0.74, 0.16, { ol: 1.0, rx: Math.PI / 2, seg: 8 });
      for (const sx of [-1, 1]) add(s, new THREE.SphereGeometry(0.02, 6, 5), 0x2b2529, sx * 0.045, 0.79, 0.098, { ol: false });
      for (let i = 0; i < 3; i++) add(s, new THREE.SphereGeometry(0.018, 6, 5), 0x2b2529, 0, 0.42 + i * 0.1, 0.158, { ol: false });
      // twig arms
      for (const sx of [-1, 1]) {
        const arm = cyl(s, 0.013, 0.016, 0.32, P.woodDark, sx * 0.26, 0.56, 0, { ol: 1.0, seg: 5 });
        arm.rotation.z = sx * 1.0;
      }
      // hat / bucket
      cyl(s, 0.1, 0.115, 0.13, hatCol, 0, 0.88, 0, { ol: 1.25, seg: 12 });
      cyl(s, 0.125, 0.125, 0.03, hatCol, 0, 0.82, 0, { ol: 1.1, seg: 12 });
      // scarf
      torus(s, 0.125, 0.035, scarfCol, 0, 0.62, 0, { rx: Math.PI / 2, seg: 14, rseg: 6, ol: 1.1 });
      box(s, 0.07, 0.2, 0.04, scarfCol, 0.1, 0.52, 0.1, { ol: 1.0, rz: -0.15 });
      return s;
    };
    snowman(5.75, 5.55, 0.3, 0x9a3f33, 0xe6ddc9);
    snowman(3.55, 8.95, 0.5, 0x2e4059, 0xb8382f);
    snowman(6.55, 9.25, -0.4, 0x5d6347, 0xcf9c3e);
    snowman(6.62, 8.2, -0.9, 0x8a8f99, 0xa85a32);

    // bunting poles + flags over the play land
    for (const [px, pz] of [[3.2, 5.15], [7.0, 5.15], [3.2, 9.4], [7.0, 9.4]]) cyl(g, 0.028, 0.034, 1.15, P.wood, px, 0.575, pz, { ol: 1.15, seg: 6 });
    const bc = [P.flagRed, P.flagYellow, P.flagBlue, P.flagGreen, P.flagOrange, P.flagWhite];
    bunting(g, [3.2, 1.12, 5.15], [7.0, 1.12, 9.4], 14, bc, 0.2);
    bunting(g, [7.0, 1.12, 5.15], [3.2, 1.12, 9.4], 14, bc.slice().reverse(), 0.2);
  }

  // ================= 豪華露營地 (glamping domes) =================
  {
    const gc = new THREE.MeshToonMaterial({ color: P.glass, transparent: true, opacity: 0.42, side: THREE.DoubleSide, gradientMap: T(0xffffff).gradientMap });
    const rc = new THREE.MeshToonMaterial({ color: P.glassDark, transparent: true, opacity: 0.5, side: THREE.DoubleSide, gradientMap: T(0xffffff).gradientMap });
    const domeAt = (x, z, seed) => {
      const d = group(g, x, 0, z, seed * 1.3, 'dome');
      cyl(d, 0.86, 0.9, 0.12, P.woodMid, 0, 0.06, 0, { ol: 1.4, seg: 18 });
      cyl(d, 0.88, 0.88, 0.02, P.roofSnow, 0, 0.13, 0, { ol: false, seg: 18, cast: false });
      add(d, new THREE.SphereGeometry(0.72, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), gc, 0, 0.14, 0, { ol: false, cast: false, recv: false });
      // ribs
      for (let i = 0; i < 4; i++) {
        const rib = add(d, new THREE.TorusGeometry(0.725, 0.012, 5, 20, Math.PI), T(P.hotelTrim), 0, 0.14, 0, { ol: false, cast: false });
        rib.rotation.y = i * Math.PI / 4;
      }
      // snow crown
      add(d, new THREE.SphereGeometry(0.735, 16, 5, 0, Math.PI * 2, 0, Math.PI * 0.17), P.roofSnow, 0, 0.14, 0, { ol: false, cast: false });
      // bed + lantern inside
      box(d, 0.62, 0.14, 0.34, P.hotelTrim, 0, 0.24, -0.12, { ol: false });
      box(d, 0.5, 0.06, 0.3, P.flagRed, 0, 0.33, -0.12, { ol: false });
      cyl(d, 0.05, 0.05, 0.1, T(0xffd890, { emissive: 0xb07620 }), 0.3, 0.3, 0.28, { ol: false, seg: 8 });
      glow(d, 0xffd080, 1.45, 0, 0.55, 0.05, 0.5);
      // door mat
      box(d, 0.34, 0.04, 0.2, P.red, 0, 0.04, 0.98, { ol: 1.0 });
    };
    domeAt(7.55, 6.85, 1);
    domeAt(8.75, 7.95, 2);
    domeAt(7.85, 9.05, 3);
    // campfire
    const fire = group(g, 8.55, 0, 8.85, 0, 'campfire');
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      add(fire, new THREE.DodecahedronGeometry(0.07, 0), P.stone, Math.cos(a) * 0.22, 0.05, Math.sin(a) * 0.22, { ol: 1.1, ry: a });
    }
    for (let i = 0; i < 3; i++) box(fire, 0.06, 0.06, 0.34, P.woodDark, 0, 0.07, 0, { ol: 1.0, ry: i * 1.05 });
    const flame = cone(fire, 0.1, 0.3, T(0xffa040, { emissive: 0xd0600a }), 0, 0.22, 0, { ol: false, seg: 8 });
    const flame2 = cone(fire, 0.055, 0.2, T(0xffe08a, { emissive: 0xe0a020 }), 0, 0.2, 0, { ol: false, seg: 8 });
    const fglow = glow(fire, 0xffa050, 1.5, 0, 0.35, 0, 0.7);
    // log seats
    for (const [ax, az, ar] of [[-0.48, 0.05, 0.1], [0.42, 0.28, -0.5], [0.1, -0.5, 1.2]]) {
      const lg = cyl(fire, 0.08, 0.08, 0.42, P.woodMid, ax, 0.08, az, { ol: 1.2, seg: 10 });
      lg.rotation.z = Math.PI / 2; lg.rotation.y = ar;
    }
    // stepping stones from the road side
    for (let i = 0; i < 4; i++) {
      const st = cyl(g, 0.14, 0.16, 0.05, P.stoneLight, 6.85 - i * 0.14 + i * 0.3, 0.025, 8.35 - i * 0.3 * 0 - (i === 0 ? 0 : 0), { ol: 1.0, seg: 9 });
    }
    signBoard(g, 6.6, 5.65, 0.2, '豪華露營', { lbg: '#7a5cc4' });
    onUpdate((t) => {
      const f = 0.82 + 0.18 * Math.sin(t * 9.3) * Math.sin(t * 5.1 + 0.6);
      flame.scale.set(1 + 0.15 * Math.sin(t * 8.1), 0.85 + 0.3 * f, 1 + 0.15 * Math.cos(t * 7.3));
      flame2.scale.set(1, 0.8 + 0.35 * (1.2 - f), 1);
      flame2.rotation.y = t * 1.7;
      fglow.material.opacity = 0.5 + 0.28 * f;
    });
  }

  // ================= 牧場の池 (Makiba frozen fishing pond) =================
  {
    const px = 11.9, pz = 7.15, rx = 1.85, rz = 1.5;
    const ice = add(g, new THREE.CircleGeometry(1, 40), new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.pondIce, gradientMap: T(0xffffff).gradientMap }), px, 0.03, pz, { rx: -Math.PI / 2, ol: false, cast: false });
    ice.scale.set(rx, rz, 1);
    ice.receiveShadow = true;
    const rim = torus(g, 1, 0.055, P.roofSnow, px, 0.045, pz, { rx: Math.PI / 2, seg: 44, rseg: 6, ol: 1.15 });
    rim.scale.set(rx, rz, 1);
    // ice-fishing tents
    const tent = (x, z, col, ry) => {
      const t = group(g, x, 0.03, z, ry, 'tent');
      add(t, new THREE.ConeGeometry(0.27, 0.36, 4, 1), T(col), 0, 0.18, 0, { ol: 1.3, ry: Math.PI / 4 });
      cyl(t, 0.012, 0.012, 0.1, P.steelDark, 0, 0.4, 0, { ol: false, seg: 5 });
      box(t, 0.18, 0.12, 0.02, 0x2c3a5a, 0, 0.1, 0.19, { ol: false });
      return t;
    };
    tent(11.15, 6.55, P.flagRed, 0.3);
    tent(12.55, 7.6, P.flagOrange, -0.5);
    tent(11.85, 8.12, P.flagYellow, 0.1);
    // fishing holes
    for (const [hx, hz] of [[11.5, 7.35], [12.25, 6.7], [12.1, 7.85]]) {
      const h = add(g, new THREE.CircleGeometry(0.085, 12), T(0x2c4a6a), hx, 0.04, hz, { rx: -Math.PI / 2, ol: false, cast: false });
    }
    // rim rocks
    const r = rng(211);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3;
      add(g, new THREE.DodecahedronGeometry(0.1 + r() * 0.07, 0), P.rock, px + Math.cos(a) * (rx + 0.08), 0.05, pz + Math.sin(a) * (rz + 0.08), { ol: 1.15, ry: r() * 3, sx: 1.2, sy: 0.7, sz: 1 });
    }
    signBoard(g, 13.45, 8.85, -0.35, '牧場の池', { lbg: '#2f8fb8' });
    add(g, new THREE.SphereGeometry(0.2, 8, 6), P.rockDark, 13.6, 0.04, 6.2, { ol: 1.15, sx: 1.3, sy: 0.7 }).name = 'pond-rock';
  }

  // ================= 安比之森 (treehouses + rope bridge) =================
  {
    const treeAt = (x, z, ph, hut, ry) => {
      const t = group(g, x, 0, z, ry, 'forest-tree');
      // big trunk
      cyl(t, 0.1, 0.17, 2.05, P.bark, 0, 1.02, 0, { ol: 1.4, seg: 10 });
      // frosted conifer crown above the deck: one scalloped lathe silhouette instead of stacked cones
      const prof = [
        [0.07, 0.0], [0.78, 0.14], [0.55, 0.44],
        [0.66, 0.62], [0.46, 0.90],
        [0.54, 1.04], [0.34, 1.30],
        [0.40, 1.42], [0.22, 1.64],
        [0.26, 1.74], [0.11, 1.96], [0.0, 2.12],
      ];
      add(t, roughen(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 12), 0.05), P.fir, 0, 2.0, 0, { ol: 1.3 });
      // snow skirts: pad base just above each profile shoulder, radius clearing it
      for (const [pr, py] of [[0.83, 0.27], [0.71, 0.745], [0.59, 1.16], [0.45, 1.535], [0.30, 1.85]]) {
        cone(t, pr, 0.13, P.roofSnow, 0, 2.0 + py, 0, { ol: false, seg: 14, cast: false });
      }
      // deck platform + railing
      cyl(t, 0.56, 0.56, 0.07, P.woodMid, 0, ph, 0, { ol: 1.35, seg: 14 });
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        cyl(t, 0.02, 0.02, 0.26, P.wood, Math.cos(a) * 0.5, ph + 0.16, Math.sin(a) * 0.5, { ol: 1.0, seg: 5 });
      }
      const rail = torus(t, 0.5, 0.02, P.wood, 0, ph + 0.29, 0, { rx: Math.PI / 2, seg: 16, rseg: 5, ol: 1.0 });
      // ladder
      for (const s of [-1, 1]) box(t, 0.025, ph, 0.025, P.woodDark, s * 0.1, ph / 2, 0.62, { ol: 1.0, rz: s * 0.1 });
      for (let i = 0; i < 4; i++) box(t, 0.2, 0.025, 0.025, P.woodDark, 0, 0.22 + i * 0.25, 0.63, { ol: 1.0 });
      if (hut) {
        const h = group(t, 0.12, ph + 0.035, -0.06, 0.4, 'tree-hut');
        box(h, 0.56, 0.42, 0.5, P.pastelCream, 0, 0.21, 0, { ol: 1.3 });
        add(h, new THREE.ConeGeometry(0.52, 0.38, 4, 1), T(P.roofSnow), 0, 0.61, 0, { ol: 1.3, ry: Math.PI / 4 });
        box(h, 0.16, 0.2, 0.03, T(0xffd890, { emissive: 0xb07620 }), 0, 0.22, 0.255, { ol: false });
        glow(t, 0xffc870, 0.8, 0.2, ph + 0.35, 0.3, 0.55);
      }
      return t;
    };
    treeAt(8.45, 4.05, 1.05, true, 0.3);
    treeAt(11.75, 3.75, 1.18, true, -0.4);
    treeAt(10.2, 4.65, 0.9, false, 0.9);
    treeAt(7.9, 3.0, 0.85, false, 1.2);
    // rope bridge between the two platforms
    {
      const A = new THREE.Vector3(8.45, 1.12, 4.05), B = new THREE.Vector3(11.75, 1.25, 3.75);
      const dir = B.clone().sub(A); const len = dir.length();
      const bridge = group(g, 0, 0, 0, 0, 'rope-bridge');
      const n = 13;
      for (let i = 1; i < n; i++) {
        const k = i / n;
        const p = A.clone().lerp(B, k);
        p.y -= Math.sin(Math.PI * k) * 0.2;
        const pl = box(bridge, 0.17, 0.03, 0.34, P.woodLight, p.x, p.y, p.z, { ol: 1.05 });
        pl.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2;
      }
      for (const s of [-0.19, 0.19]) {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const k = i / 8;
          const p = A.clone().lerp(B, k);
          p.y -= Math.sin(Math.PI * k) * 0.2;
          p.x += Math.cos(Math.atan2(dir.x, dir.z)) * 0 + s * (-dir.z / len);
          p.z += s * (dir.x / len);
          p.y += 0.3;
          pts.push(p);
        }
        const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.015, 5), T(P.rope || 0x8a6a4a));
        bridge.add(rope);
        // vertical hangers at both ends
        for (const k of [0, 1]) {
          const p0 = A.clone().lerp(B, k); p0.x += s * (-dir.z / len) * 0.98; p0.z += s * (dir.x / len);
          cyl(bridge, 0.016, 0.016, 0.32, P.wood, p0.x, p0.y + 0.14, p0.z, { ol: 1.0, seg: 5 });
        }
      }
      // fairy lights strung along the bridge
      for (let i = 0; i < 6; i++) {
        const k = (i + 0.5) / 6;
        const p = A.clone().lerp(B, k); p.y += 0.34 - Math.sin(Math.PI * k) * 0.08;
        glow(g, 0xffd27a, 0.34, p.x, p.y, p.z, 0.85);
      }
    }
    signBoard(g, 7.35, 2.65, 0.35, '安比之森', { lbg: '#2f8f6a' });
    lampPost(g, 9.9, 2.55, 1.45, { ry: -0.4 });
  }

  // ================= 安比高原牧場 (ranch: barn, silo, paddock, hay) =================
  {
    const rx = 12.55, rz = -1.55;
    const barn = group(g, rx, 0, rz, -0.04, 'barn');
    const w = 2.2, d = 1.8, h = 1.12, rise = 0.72;
    box(barn, w, h, d, P.redDeep, 0, h / 2, 0, { ol: 1.55 });
    // white trims
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(barn, 0.09, h, 0.09, P.hotelTrim, sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02), { ol: 1.15 });
    // gable triangles (red)
    const triGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(d / 2, 0), new THREE.Vector2(-d / 2, 0), new THREE.Vector2(0, rise)]));
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(triGeo, T(P.redDeep, { side: THREE.DoubleSide }));
      m.position.set(s * (w / 2 - 0.012), h, 0); m.rotation.y = Math.PI / 2; barn.add(m);
      box(barn, 0.07, rise - 0.04, 0.08, P.hotelTrim, s * (w / 2 + 0.01), h + rise * 0.45, 0, { ol: 1.0 });
    }
    const roof = gableRoof(w + 0.05, d, rise, { ov: 0.2, thick: 0.13, ol: 1.5 });
    roof.position.y = h; barn.add(roof);
    // big double door with X braces on the front
    const zf = d / 2 + 0.02;
    box(barn, 0.86, 0.8, 0.05, P.red, 0, 0.42, zf, { ol: 1.35 });
    box(barn, 0.94, 0.08, 0.07, P.hotelTrim, 0, 0.84, zf + 0.01, { ol: 1.1 });
    for (const s of [-1, 1]) box(barn, 0.07, 0.82, 0.07, P.hotelTrim, s * 0.44, 0.42, zf + 0.01, { ol: 1.1 });
    for (const s of [-1, 1]) {
      const xb = box(barn, 0.06, 0.94, 0.03, P.hotelTrim, 0, 0.42, zf + 0.035, { ol: 1.0 });
      xb.rotation.z = s * 0.72;
    }
    box(barn, 0.06, 0.82, 0.05, P.hotelTrim, 0, 0.42, zf + 0.02, { ol: 1.0 });
    // hayloft door + small window
    box(barn, 0.34, 0.3, 0.05, P.hotelTrim, 0, h + rise * 0.34, zf - 0.02, { ol: 1.15 });
    box(barn, 0.24, 0.2, 0.06, P.woodDark, 0, h + rise * 0.34, zf, { ol: 1.0 });
    // side windows
    for (const s of [-1, 1]) {
      plane(barn, 0.3, 0.28, T(0xffd890, { emissive: 0x8a6420 }), s * (w / 2 + 0.012), 0.58, -0.3, { ol: false, ry: s * Math.PI / 2 });
    }
    // silo
    const silo = group(g, 14.1, 0, -2.35, 0, 'silo');
    cyl(silo, 0.27, 0.29, 1.5, 0xcdd3dc, 0, 0.75, 0, { ol: 1.45, seg: 14 });
    add(silo, new THREE.SphereGeometry(0.29, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), P.roofSnow, 0, 1.5, 0, { ol: 1.4 });
    for (const yy of [0.45, 0.95, 1.4]) torus(silo, 0.285, 0.02, P.steelDark, 0, yy, 0, { rx: Math.PI / 2, seg: 16, rseg: 5, ol: 1.0 });
    // paddock fence
    const fence = group(g, 0, 0, 0, 0, 'paddock');
    const x0 = 11.15, x1 = 14.45, z0 = 0.05, z1 = 2.25;
    const posts = [];
    for (let i = 0; i <= 6; i++) posts.push([x0 + (x1 - x0) * i / 6, z0]);
    for (let i = 0; i <= 4; i++) posts.push([x0, z0 + (z1 - z0) * i / 4]);
    for (let i = 0; i <= 4; i++) posts.push([x1, z0 + (z1 - z0) * i / 4]);
    posts.forEach(([px, pz]) => {
      box(fence, 0.06, 0.46, 0.06, P.wood, px, 0.23, pz, { ol: 1.15 });
      box(fence, 0.1, 0.04, 0.1, P.roofSnow, px, 0.48, pz, { ol: 1.0 });
    });
    for (const yy of [0.2, 0.38]) {
      box(fence, x1 - x0, 0.045, 0.04, P.wood, (x0 + x1) / 2, yy, z0, { ol: 1.05 });
      box(fence, 0.04, 0.045, z1 - z0, P.wood, x0, yy, (z0 + z1) / 2, { ol: 1.05 });
      box(fence, 0.04, 0.045, z1 - z0, P.wood, x1, yy, (z0 + z1) / 2, { ol: 1.05 });
    }
    // hay bales with snow caps
    const bales = [[13.3, 0.35, 0.3, 0], [13.65, 0.35, 0.62, 0.5], [13.95, 0.35, 0.28, 0.2], [13.55, 0.35, 0.18, 0.25]];
    bales.forEach(([bx, by, bz, ry], i) => {
      const b = cyl(g, 0.19, 0.19, 0.26, 0xeccb74, bx, by, bz, { ol: 1.3, seg: 14 });
      b.rotation.z = Math.PI / 2; b.rotation.y = ry;
      const s = add(g, new THREE.SphereGeometry(0.2, 10, 6), P.roofSnow, bx, 0.52 + (i > 2 ? 0.24 : 0), bz, { ol: 1.0, cast: false });
      s.scale.set(1.05, 0.28, 0.72);
    });
    // water trough (iced over)
    box(g, 0.62, 0.16, 0.26, P.woodDark, 12.2, 0.08, 1.85, { ol: 1.25 });
    box(g, 0.54, 0.03, 0.18, T(0xcdeafa), 12.2, 0.165, 1.85, { ol: false, cast: false });
    // milk cans by the barn door
    for (const [mx, mz] of [[11.75, 0.0], [11.95, 0.08], [11.82, 0.22]]) {
      cyl(g, 0.06, 0.065, 0.2, 0xd5dae2, mx, 0.1, mz, { ol: 1.15, seg: 10 });
      cyl(g, 0.035, 0.06, 0.05, 0xb8bec8, mx, 0.225, mz, { ol: 1.0, seg: 10 });
    }
    signBoard(g, 10.85, 2.75, 0.3, '安比高原牧場', { lbg: '#b0452e' });
  }

  return { g };
}
