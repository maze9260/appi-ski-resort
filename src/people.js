import * as THREE from 'three';
import { P, T, add, box, cyl, sph, cone, plane, torus, group, outline, onUpdate, rng } from './core.js';
import { RUNS, runCurve, terrainH } from './terrain.js';
import { RINK } from './plaza.js';

function makeChibi(jacket, hat, o = {}) {
  const g = new THREE.Group();
  const pants = o.pants ?? 0x35405c, scarf = o.scarf ?? P.flagWhite;
  for (const s of [-1, 1]) box(g, 0.06, 0.14, 0.075, pants, s * 0.048, 0.07, 0, { ol: 1.0 });
  cyl(g, 0.088, 0.12, 0.25, jacket, 0, 0.27, 0, { ol: 1.15, seg: 10 });
  for (const s of [-1, 1]) {
    const arm = cyl(g, 0.034, 0.038, 0.2, jacket, s * 0.14, 0.29, 0, { ol: 1.0, seg: 6 });
    arm.rotation.z = s * (o.armOut ?? 0.45);
    add(g, new THREE.SphereGeometry(0.034, 7, 5), o.mitt ?? P.flagRed, s * (0.14 + Math.sin(o.armOut ?? 0.45) * 0.1), 0.2, 0.02, { ol: 1.0 });
  }
  torus(g, 0.095, 0.03, scarf, 0, 0.39, 0, { rx: Math.PI / 2, seg: 12, rseg: 5, ol: 1.0 });
  sph(g, 0.108, P.skin, 0, 0.48, 0, { ol: 1.15, seg: 12 });
  // goggles / eye band
  box(g, 0.18, 0.05, 0.05, o.goggles ?? 0x2f4568, 0, 0.49, 0.085, { ol: 1.0 });
  box(g, 0.05, 0.02, 0.02, 0xbfe6ff, -0.04, 0.5, 0.112, { ol: false, cast: false });
  // beanie with pom-pom
  cyl(g, 0.106, 0.112, 0.075, hat, 0, 0.57, 0, { ol: 1.15, seg: 12 });
  add(g, new THREE.SphereGeometry(0.036, 7, 5), o.pom ?? 0xffffff, 0, 0.635, 0, { ol: 1.05 });
  return g;
}

export function buildPeople(scene) {
  const g = group(scene, 0, 0, 0, 0, 'people');

  // ================= skiers / snowboarders on the slopes =================
  const skiDefs = [
    // run id, offset, period, color set, type
    ['shirakaba', 0.05, 11.5, [P.flagRed, P.flagYellow, P.flagWhite], 'ski'],
    ['shirakaba', 0.42, 12.5, [0x2f6fd0, P.flagWhite, P.flagOrange], 'snow'],
    ['shirakaba', 0.72, 13.0, [P.flagGreen, P.flagRed, P.flagWhite], 'ski'],
    ['chuo', 0.15, 10.5, [P.flagYellow, 0x2f6fd0, P.flagRed], 'ski'],
    ['chuo', 0.6, 11.8, [P.pink, P.flagWhite, P.flagYellow], 'snow'],
    ['champion', 0.08, 9.5, [P.flagOrange, 0x2f6fd0, P.flagWhite], 'snow'],
    ['champion', 0.5, 10.2, [P.flagRed, P.flagWhite, P.flagYellow], 'ski'],
    ['downhill', 0.3, 11.0, [0x7a5cc4, P.flagYellow, P.flagWhite], 'ski'],
    ['rikkan', 0.2, 12.0, [P.flagGreen, P.flagWhite, P.flagRed], 'ski'],
    ['rikkan', 0.65, 13.2, [P.flagBlue, P.flagYellow, P.flagWhite], 'snow'],
    ['family', 0.3, 14.0, [P.pink, P.flagWhite, P.flagBlue], 'ski'],
    ['family', 0.7, 15.0, [P.flagYellow, P.flagRed, P.mint], 'ski'],
  ];
  const curves = {};
  for (const r of RUNS) curves[r.id] = runCurve(r, 0.03);
  const skiers = [];
  for (const [runId, off, period, cols, type] of skiDefs) {
    const c = new THREE.Group();
    if (type === 'ski') {
      for (const s of [-1, 1]) box(c, 0.05, 0.022, 0.62, cols[1], s * 0.07, 0.012, 0.05, { ol: 1.0 });
      const body = makeChibi(cols[0], cols[2], { scarf: cols[1], armOut: 0.9 });
      body.rotation.x = 0.16;
      c.add(body);
      for (const s of [-1, 1]) {
        const pole = cyl(body, 0.012, 0.012, 0.42, P.steelDark, s * 0.2, 0.12, -0.06, { ol: false, seg: 5 });
        pole.rotation.x = 0.5;
      }
    } else {
      const board = box(c, 0.24, 0.03, 0.66, cols[1], 0, 0.016, 0.02, { ol: 1.15 });
      board.rotation.y = 0.0;
      const body = makeChibi(cols[0], cols[2], { scarf: cols[1], armOut: 1.1 });
      body.rotation.y = 0.55; body.rotation.x = 0.1; body.position.y = 0.025;
      c.add(body);
    }
    g.add(c);
    skiers.push({ c, curve: curves[runId], off, period, ph: off * 9.0, type });
  }
  const _p = new THREE.Vector3(), _t = new THREE.Vector3();
  onUpdate((t) => {
    for (const s of skiers) {
      const u = ((t / s.period + s.off) % 1 + 1) % 1;
      const k = Math.min(1, u / 0.035) * Math.min(1, (1 - u) / 0.035);
      s.c.visible = k > 0.02;
      if (!s.c.visible) continue;
      s.curve.getPointAt(u, _p);
      s.curve.getTangentAt(u, _t);
      s.c.position.set(_p.x, _p.y + 0.01, _p.z);
      s.c.rotation.set(0, Math.atan2(_t.x, _t.z), Math.sin(t * 2.1 + s.ph) * (s.type === 'snow' ? 0.28 : 0.12));
      s.c.scale.setScalar(k);
    }
  });

  // ================= skaters on 安比廣場 rink =================
  const skaters = [
    { r: 0.82, sp: 0.62, ph: 0.3, dir: 1, cols: [P.flagRed, P.flagYellow, P.flagWhite] },
    { r: 0.52, sp: -0.85, ph: 2.1, dir: -1, cols: [0x2f6fd0, P.flagWhite, P.flagOrange] },
    { r: 0.66, sp: 0.5, ph: 4.2, dir: 1, cols: [P.pink, 0x7a5cc4, P.flagWhite] },
    { r: 0.38, sp: -0.4, ph: 5.4, dir: -1, cols: [P.flagGreen, P.flagRed, P.flagWhite] },
  ];
  const skR = [];
  for (const sk of skaters) {
    const c = new THREE.Group();
    const body = makeChibi(sk.cols[0], sk.cols[1], { scarf: sk.cols[2], armOut: 0.95, pants: 0x2f3a55 });
    body.rotation.x = 0.12;
    c.add(body);
    g.add(c);
    skR.push({ c, ...sk });
  }
  onUpdate((t) => {
    for (const s of skR) {
      const a = s.ph + t * s.sp;
      const x = RINK.x + Math.cos(a) * s.r, z = RINK.z + Math.sin(a) * s.r;
      s.c.position.set(x, RINK.y + 0.008, z);
      const vx = -Math.sin(a) * s.sp, vz = Math.cos(a) * s.sp;
      s.c.rotation.set(0, Math.atan2(vx, vz), s.dir * 0.14);
    }
  });

  // ================= sled kids on the snow-play hill =================
  const HILL = { cx: 4.85, cz: 7.15, rx: 2.05, ry: 0.3, rz: 1.35, y0: -0.06 };
  const hillY = (x, z) => {
    const a = (x - HILL.cx) / HILL.rx, b = (z - HILL.cz) / HILL.rz;
    const d = 1 - a * a - b * b;
    return HILL.y0 + HILL.ry * Math.sqrt(Math.max(0, d));
  };
  const sleds = [
    { ox: -0.72, period: 7.0, ph: 0.0, cols: [P.flagRed, P.flagYellow, P.flagWhite], sled: P.flagRed },
    { ox: 0.05, period: 6.2, ph: 2.4, cols: [0x2f6fd0, P.flagWhite, P.flagOrange], sled: P.flagBlue },
    { ox: 0.78, period: 7.6, ph: 4.1, cols: [P.pink, 0x7a5cc4, P.flagWhite], sled: P.yellow },
  ];
  const sledR = [];
  for (const sd of sleds) {
    const c = new THREE.Group();
    box(c, 0.2, 0.035, 0.36, sd.sled, 0, 0.03, 0, { ol: 1.1 });
    box(c, 0.16, 0.02, 0.02, 0x2b2529, 0, 0.012, 0.19, { ol: false });
    const body = makeChibi(sd.cols[0], sd.cols[1], { scarf: sd.cols[2], armOut: 0.7 });
    body.position.y = 0.035; body.rotation.x = -0.15;
    c.add(body);
    g.add(c);
    sledR.push({ c, ...sd });
  }
  onUpdate((t) => {
    for (const s of sledR) {
      const p = ((t / s.period + s.ph / s.period) % 1 + 1) % 1;
      let x = HILL.cx + s.ox, z, ry;
      if (p < 0.5) { // slide down the front face
        const d = p * 2;
        z = HILL.cz - 0.15 + d * 1.25;
        ry = 0;
      } else { // walk back up
        const d = (p - 0.5) * 2;
        z = HILL.cz + 1.1 - d * 1.25;
        ry = Math.PI;
      }
      const y = hillY(x, z) + 0.005;
      s.c.position.set(x, y, z);
      s.c.rotation.set(ry === 0 ? 0 : 0, ry, 0);
      const pitch = ry === 0 ? Math.atan2(hillY(x, z - 0.08) - hillY(x, z + 0.08), 0.16) * 0.6 : 0;
      s.c.rotation.x = -pitch * (ry === 0 ? 1 : -1) * 0.8;
    }
  });

  // ================= ice fishers on Makiba pond =================
  const fishers = [[11.5, 7.35, -0.5, P.flagGreen, P.flagWhite], [12.25, 6.7, 0.9, 0x7a5cc4, P.flagYellow]];
  for (const [fx, fz, ry, jacket, hat] of fishers) {
    const c = group(g, fx, 0.03, fz, ry, 'fisher');
    cyl(c, 0.07, 0.085, 0.14, P.woodMid, 0, 0.07, -0.12, { ol: 1.1, seg: 8 });
    const body = makeChibi(jacket, hat, { scarf: P.flagRed, armOut: 0.8, pants: 0x2f3a55 });
    body.position.set(0, 0.02, -0.12); body.rotation.x = 0.12;
    c.add(body);
    const rod = cyl(c, 0.009, 0.012, 0.52, P.woodDark, 0.09, 0.38, 0.1, { ol: false, seg: 5 });
    rod.rotation.x = 1.12;
    const ph = fx * 3.1;
    onUpdate((t) => { rod.rotation.z = Math.sin(t * 1.4 + ph) * 0.06; });
  }

  // ================= cows in the paddock =================
  const makeCow = (col, patch, ph) => {
    const c = new THREE.Group();
    const body = group(c, 0, 0, 0, 0, 'cowbody');
    box(body, 0.4, 0.28, 0.72, col, 0, 0.34, 0, { ol: 1.3 });
    for (const [px, py, pz, s] of [[0.17, 0.42, 0.1, 0.2], [-0.14, 0.32, -0.14, 0.24], [0.1, 0.3, -0.25, 0.16], [-0.16, 0.44, 0.18, 0.14]]) {
      add(body, new THREE.DodecahedronGeometry(s, 0), patch, px, py, pz, { ol: false, sx: 0.35, sy: 0.9, sz: 0.9 });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(body, 0.04, 0.034, 0.22, col === P.cowWhite ? patch : col, sx * 0.13, 0.11, sz * 0.26, { ol: 1.1, seg: 6 });
    // udder / belly tuft
    add(body, new THREE.SphereGeometry(0.07, 8, 6), P.cowPink, 0, 0.21, 0.12, { ol: false, sy: 0.7 });
    // head (bobs)
    const head = group(c, 0, 0.44, 0.36, 0, 'cowhead');
    box(head, 0.24, 0.24, 0.26, col, 0, 0, 0.1, { ol: 1.3 });
    box(head, 0.17, 0.13, 0.1, P.cowPink, 0, -0.05, 0.26, { ol: 1.2 });
    for (const s of [-1, 1]) {
      add(head, new THREE.SphereGeometry(0.022, 6, 5), 0x2b2529, s * 0.07, 0.06, 0.215, { ol: false });
      const ear = box(head, 0.1, 0.05, 0.06, col, s * 0.15, 0.07, 0.04, { ol: 1.1 });
      ear.rotation.z = s * 0.4;
      cone(head, 0.022, 0.08, 0xf0e6c8, s * 0.07, 0.16, 0.06, { ol: 1.0, seg: 6 });
    }
    add(head, new THREE.DodecahedronGeometry(0.08, 0), patch, 0.09, 0.06, 0.08, { ol: false, sx: 0.3, sy: 0.9, sz: 0.8 });
    // tail
    const tail = box(c, 0.035, 0.3, 0.035, col === P.cowWhite ? patch : col, 0, 0.34, -0.4, { ol: 1.1 });
    tail.rotation.x = -0.25;
    add(c, new THREE.SphereGeometry(0.045, 6, 5), patch, 0, 0.19, -0.44, { ol: 1.0 });
    onUpdate((t) => {
      head.rotation.x = 0.28 + Math.sin(t * 0.9 + ph) * 0.22;
      head.rotation.y = Math.sin(t * 0.5 + ph * 2) * 0.25;
      tail.rotation.z = Math.sin(t * 1.7 + ph) * 0.3;
    });
    return c;
  };
  const cows = [
    [11.55, 1.05, 0.7, P.cowWhite, P.cowBlack],
    [12.65, 1.55, 2.5, P.cowWhite, P.cowBlack],
    [13.5, 0.78, -0.6, 0x9a6a48, 0x6e4630],
    [12.2, 0.5, 1.5, P.cowWhite, P.cowBlack],
  ];
  cows.forEach(([x, z, ry, col, patch], i) => { const c = makeCow(col, patch, i * 1.9); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); });

  // ================= red fox trotting near the birches =================
  {
    const fx = group(g, 0, 0, 0, 0, 'fox');
    box(fx, 0.14, 0.13, 0.32, P.fox, 0, 0.13, 0, { ol: 1.25 });
    box(fx, 0.12, 0.06, 0.2, P.foxLight, 0, 0.075, 0.02, { ol: false });
    const head = group(fx, 0, 0.2, 0.17, 0, 'foxhead');
    box(head, 0.13, 0.12, 0.13, P.fox, 0, 0, 0.03, { ol: 1.25 });
    cone(head, 0.045, 0.12, P.foxLight, 0, -0.01, 0.13, { ol: 1.2, rx: Math.PI / 2, seg: 7 });
    add(head, new THREE.SphereGeometry(0.02, 6, 5), P.foxDark, 0, 0.0, 0.19, { ol: false });
    for (const s of [-1, 1]) {
      cone(head, 0.04, 0.11, P.fox, s * 0.05, 0.1, -0.01, { ol: 1.15, seg: 6 });
      add(head, new THREE.SphereGeometry(0.016, 6, 5), P.foxDark, s * 0.045, 0.03, 0.098, { ol: false });
    }
    const tail = box(fx, 0.085, 0.085, 0.3, P.fox, 0, 0.16, -0.24, { ol: 1.25 });
    tail.geometry.translate(0, 0, -0.15); tail.position.z = -0.14; tail.rotation.x = -0.5;
    add(tail, new THREE.SphereGeometry(0.05, 7, 5), P.foxLight, 0, 0, -0.3, { ol: 1.1 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(fx, 0.024, 0.02, 0.12, P.foxDark, sx * 0.05, 0.06, sz * 0.11, { ol: 1.0, seg: 5 });
    g.add(fx);
    onUpdate((t) => {
      const a = t * 0.42 + 1.2;
      const cx = -4.3, cz = 4.1, rx = 0.95, rz = 0.7;
      const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz;
      fx.position.set(x, 0.02 + Math.abs(Math.sin(t * 9.5)) * 0.045, z);
      const vx = -Math.sin(a) * rx, vz = Math.cos(a) * rz;
      fx.rotation.y = Math.atan2(vx, vz);
      head.rotation.y = Math.sin(t * 1.1) * 0.4;
      tail.rotation.y = Math.sin(t * 6.0) * 0.35;
    });
  }

  // ================= hawks soaring over the mountain =================
  const hawkDefs = [
    { cx: -3.5, cy: 15.8, cz: -9.5, r: 4.2, sp: 0.42, ph: 0.4, s: 1.0 },
    { cx: 4.0, cy: 13.0, cz: -5.5, r: 3.0, sp: -0.5, ph: 2.6, s: 0.85 },
  ];
  for (const hd of hawkDefs) {
    const h = new THREE.Group();
    box(h, 0.11, 0.08, 0.34, 0x6b5a4c, 0, 0, 0, { ol: 1.2 });
    box(h, 0.07, 0.05, 0.1, 0xf0e6d2, 0, 0.01, 0.2, { ol: 1.1 });
    box(h, 0.14, 0.03, 0.16, 0x6b5a4c, 0, 0.0, -0.2, { ol: 1.1 });
    const wings = [];
    for (const s of [-1, 1]) {
      const wg = new THREE.Group();
      const wm = box(wg, 0.52 * hd.s, 0.025, 0.2 * hd.s, 0x7d6a58, 0.26 * hd.s * s, 0, 0, { ol: 1.15 });
      box(wg, 0.2 * hd.s, 0.03, 0.14 * hd.s, 0xf0e6d2, 0.47 * hd.s * s, 0.0, -0.02, { ol: false });
      h.add(wg);
      wings.push({ wg, s });
    }
    h.scale.setScalar(hd.s * 1.25);
    g.add(h);
    onUpdate((t) => {
      const a = hd.ph + t * hd.sp;
      h.position.set(hd.cx + Math.cos(a) * hd.r, hd.cy + Math.sin(t * 0.5 + hd.ph) * 0.5, hd.cz + Math.sin(a) * hd.r);
      const vx = -Math.sin(a), vz = Math.cos(a);
      h.rotation.set(0, Math.atan2(vx, vz), -0.3);
      const fl = Math.sin(t * 4.6 + hd.ph);
      for (const w of wings) w.wg.rotation.z = w.s * (0.12 + 0.42 * fl);
    });
  }

  // ================= standing / strolling people =================
  const standers = [
    // x, z, y, ry, jacket, hat, scarf
    [-1.25, -12.15, 13.6, 0.1, P.flagRed, P.flagYellow, P.flagWhite],     // summit deck
    [0.15, -12.2, 13.6, -0.3, 0x2f6fd0, P.flagWhite, P.flagOrange],
    [0.35, 14.5, 0.31, 0.4, P.flagGreen, P.flagYellow, P.flagWhite],      // platform waiting
    [-0.65, 14.25, 0.3, -0.2, P.pink, 0x7a5cc4, P.flagWhite],
    [2.6, 4.95, 0.02, -0.5, P.flagOrange, P.flagBlue, P.flagWhite],       // by the stairs
    [-0.1, 9.05, 0.02, 1.4, P.flagYellow, P.flagRed, P.flagWhite],        // HOUSE APPI terrace
    [4.75, 3.1, 1.02, 2.6, 0x2f6fd0, P.flagWhite, P.flagRed],             // watching the rink
    [3.2, 2.95, 1.02, 2.2, P.flagRed, P.flagGreen, P.flagWhite],
    [1.15, 7.4, 0.02, 0.1, P.flagBlue, P.flagYellow, P.flagRed],          // avenue stroller
    [-7.6, 1.7, 0.02, -0.6, P.mint, P.flagWhite, P.flagRed],              // onsen guest
  ];
  standers.forEach(([x, z, y, ry, j, h, sc], i) => {
    const c = makeChibi(j, h, { scarf: sc });
    c.position.set(x, y, z); c.rotation.y = ry;
    c.scale.setScalar(i === 8 ? 1.05 : 0.98);
    g.add(c);
    if (i === 8 || i === 9) {
      // gentle idle bob + step sway for strollers
      onUpdate((t) => {
        if (i === 8) {
          const u = (t * 0.045) % 1;
          c.position.set(1.15 + Math.sin(u * 6.283) * 0.18, 0.02 + Math.abs(Math.sin(t * 6.2)) * 0.03, 7.4 - u * 2.2);
          c.rotation.y = Math.atan2(Math.cos(u * 6.283) * 0.18 * 6.283, -2.2);
        } else {
          c.position.y = 0.02 + Math.abs(Math.sin(t * 2.4)) * 0.012;
        }
      });
    }
  });

  // luggage beside the platform bench
  box(g, 0.12, 0.16, 0.09, P.flagOrange, -1.0, 0.39, 14.62, { ol: 1.2 });
  box(g, 0.05, 0.05, 0.03, P.steelDark, -1.0, 0.49, 14.62, { ol: 1.0 });

  return { g };
}
