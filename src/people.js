import * as THREE from 'three';
import { P, add, box, cyl, sph, cone, torus, group, onUpdate } from './core.js';
import { RUNS, runCurve, terrainH } from './terrain.js';
import { RINK } from './plaza.js';

// muted, realistic winter-sport clothing palette
const CL = {
  navy: 0x2e4059, charcoal: 0x353a44, slate: 0x4c6076, olive: 0x5d6347, brick: 0x9a3f33,
  mustard: 0xcf9c3e, rust: 0xa85a32, teal: 0x2f6a68, plum: 0x6b3f5e, cream: 0xe6ddc9,
  sky: 0x6f95bd, red: 0xb8382f, green: 0x3e6b50, white: 0xeeeae1, grey: 0x9aa0a8,
  black: 0x2b2e35, denim: 0x3c4d68, tan: 0xb59466, brown: 0x5e4633, wine: 0x7a2f38, pink: 0xc4788a,
  stone: 0xb7ad9a, rose: 0xb08476, cobalt: 0x44648c,
  hairBrown: 0x4a3223, hairBlack: 0x2a2422, hairAsh: 0x6d5c4b,
};

// anime-styled winter figure: boots, tapered trousers, lathe parka with optional chest/sleeve stripes,
// bent arms, scarf with hanging ends, beanie + pushed-up goggles, hair locks and a simple face
function makePerson(jacket, hat, o = {}) {
  const g = new THREE.Group();
  const pants = o.pants ?? CL.charcoal, scarf = o.scarf ?? CL.cream, boots = o.boots ?? 0x24272e;
  const hair = o.hair ?? 0x4a3223, mitt = o.mitt ?? 0x2b2e36, skin = o.skin ?? P.skin;
  const armOut = o.armOut ?? 0.2, elbow = o.elbow ?? 0.3;
  const stripe = o.stripe ?? null;
  const gog = o.goggles === true ? 'up' : (o.goggles || null);

  for (const s of [-1, 1]) {
    const boot = add(g, new THREE.CapsuleGeometry(0.03, 0.075, 3, 8), boots, s * 0.045, 0.055, 0.012, { ol: 0.85 });
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(1, 1, 0.72);
    cyl(g, 0.032, 0.036, 0.05, boots, s * 0.045, 0.095, 0, { ol: 0.85, seg: 8 });
  }

  for (const s of [-1, 1]) {
    const leg = add(g, new THREE.CapsuleGeometry(0.042, 0.23, 4, 8), pants, s * 0.046, 0.195, 0, { ol: 0.95 });
    leg.scale.set(0.95, 1, 0.95);
  }

  // parka: lathe silhouette hem → hip → waist → chest → shoulder, flattened front-to-back
  const tp = [[0.0, 0.0], [0.076, 0.0], [0.082, 0.03], [0.074, 0.09], [0.07, 0.14], [0.077, 0.19], [0.073, 0.225], [0.055, 0.25], [0.032, 0.26], [0.0, 0.262]];
  const torso = add(g, new THREE.LatheGeometry(tp.map(([r, y]) => new THREE.Vector2(r, y)), 14), jacket, 0, 0.30, 0, { ol: 1.0 });
  torso.scale.set(1, 1, 0.72);
  if (stripe) {
    for (const [sy, sr] of [[0.505, 0.0755], [0.492, 0.0775]]) {
      const ring = torus(g, sr, 0.0034, stripe, 0, sy, 0, { rx: Math.PI / 2, seg: 16, rseg: 4, ol: false });
      ring.scale.set(1, 0.72, 1);
    }
  }

  // hood bunched behind the neck
  const hood = sph(g, 0.06, jacket, 0, 0.525, -0.036, { ol: 0.95, seg: 10 });
  hood.scale.set(1.15, 0.72, 0.82);

  // arms: shoulder → upper arm → elbow → forearm → mitt
  let elR = null;
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * 0.08, 0.505, 0);
    sh.rotation.z = s * armOut;
    g.add(sh);
    add(sh, new THREE.CapsuleGeometry(0.031, 0.075, 4, 8), jacket, 0, -0.055, 0, { ol: 0.95 });
    if (stripe) {
      for (const sy of [-0.045, -0.072]) torus(sh, 0.0315, 0.0034, stripe, 0, sy, 0, { rx: Math.PI / 2, seg: 10, rseg: 4, ol: false });
    }
    const el = new THREE.Group();
    el.position.set(0, -0.108, 0);
    el.rotation.x = -elbow;
    sh.add(el);
    add(el, new THREE.CapsuleGeometry(0.028, 0.07, 4, 8), jacket, 0, -0.05, 0, { ol: 0.95 });
    add(el, new THREE.SphereGeometry(0.029, 8, 6), mitt, 0, -0.1, 0, { ol: 0.9 });
    if (s === 1) elR = el;
  }
  if (o.bottle && elR) {
    cyl(elR, 0.016, 0.019, 0.09, 0x2a2e37, 0.008, -0.16, 0.016, { ol: 0.85, seg: 8 });
    cyl(elR, 0.012, 0.015, 0.022, 0x59606d, 0.008, -0.112, 0.016, { ol: 0.8, seg: 8 });
  }

  // neck + chunky wrapped scarf with two hanging ends
  cyl(g, 0.022, 0.026, 0.05, skin, 0, 0.568, 0, { ol: 0.9, seg: 8 });
  torus(g, 0.038, 0.018, scarf, 0, 0.560, 0.002, { rx: Math.PI / 2, seg: 14, rseg: 7, ol: 0.9 });
  torus(g, 0.035, 0.013, scarf, 0, 0.578, 0.0, { rx: Math.PI / 2, seg: 14, rseg: 6, ol: 0.85 });
  box(g, 0.042, 0.088, 0.018, scarf, 0.03, 0.505, 0.05, { ol: 0.8, rz: -0.1 });
  box(g, 0.034, 0.06, 0.016, scarf, -0.022, 0.522, 0.048, { ol: 0.8, rz: 0.12 });

  // head + hair
  const head = sph(g, 0.059, skin, 0, 0.648, 0.004, { ol: 1.0, seg: 12 });
  head.scale.set(0.94, 1.07, 0.98);
  const back = sph(g, 0.058, hair, 0, 0.636, -0.02, { ol: 0.9, seg: 12 });
  back.scale.set(0.98, 1.12, 0.82);
  for (const s of [-1, 1]) {
    const lock = add(g, new THREE.CapsuleGeometry(0.011, 0.055, 3, 6), hair, s * 0.052, 0.618, 0.018, { ol: 0.85 });
    lock.scale.set(0.85, 1, 1.25);
    lock.rotation.z = s * 0.07;
  }
  // fringe under the beanie cuff: a soft bang mass with three loose strands
  const bang = sph(g, 0.05, hair, 0, 0.656, 0.032, { ol: 0.85, seg: 12 });
  bang.scale.set(1.0, 0.42, 0.72);
  for (const [bx, by, br] of [[-0.026, 0.642, 0.011], [0.004, 0.638, 0.012], [0.03, 0.644, 0.01]]) {
    cone(g, br, 0.03, hair, bx, by, 0.053, { ol: 0.8, seg: 6, rx: Math.PI });
  }

  // face: large anime eyes with a highlight + small smile
  if (o.face !== false && gog !== 'down') {
    for (const s of [-1, 1]) {
      const eye = sph(g, 0.0105, 0x2a2530, s * 0.0205, 0.622, 0.0505, { ol: false, seg: 8 });
      eye.scale.set(0.86, 1.3, 0.42);
      sph(g, 0.0032, 0xffffff, s * 0.0205 + 0.0025, 0.6275, 0.0535, { ol: false, seg: 6 });
    }
    torus(g, 0.0085, 0.0019, 0x96534d, 0, 0.606, 0.048, { arc: Math.PI * 0.85, rz: Math.PI, ol: false, seg: 10, rseg: 4 });
  }

  // beanie: dome + folded cuff
  const cap = add(g, new THREE.SphereGeometry(0.063, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hat, 0, 0.662, 0, { ol: 1.0 });
  cap.scale.set(1.02, 1.08, 1.05);
  torus(g, 0.058, 0.013, hat, 0, 0.668, 0, { rx: Math.PI / 2, seg: 14, rseg: 6, ol: 0.9 });
  if (o.pom) add(g, new THREE.SphereGeometry(0.021, 8, 6), o.pom, 0, 0.748, 0, { ol: 0.9 });

  // ski goggles pushed up on the beanie (default) or pulled down over the eyes
  if (gog === 'up') {
    torus(g, 0.0605, 0.007, 0x2f3542, 0, 0.696, 0, { rx: Math.PI / 2, seg: 14, rseg: 5, ol: false });
    const frame = sph(g, 0.031, 0x3b414d, 0, 0.700, 0.046, { ol: 0.85, seg: 10 });
    frame.scale.set(1.75, 0.72, 0.5);
    const lens = sph(g, 0.029, o.lens ?? 0xc9a19c, 0, 0.700, 0.053, { ol: false, seg: 10 });
    lens.scale.set(1.62, 0.58, 0.42);
  } else if (gog === 'down') {
    torus(g, 0.059, 0.009, 0x2a2f3b, 0, 0.626, 0, { rx: Math.PI / 2, seg: 14, rseg: 5, ol: false });
    const lens = sph(g, 0.03, o.lens ?? 0xb9d8ea, 0, 0.624, 0.047, { ol: 0.9, seg: 10 });
    lens.scale.set(1.45, 0.68, 0.42);
  }
  if (o.scale) g.scale.setScalar(o.scale);
  return g;
}

export function buildPeople(scene) {
  const g = group(scene, 0, 0, 0, 0, 'people');

  // ================= skiers / snowboarders on the slopes =================
  const skiDefs = [
    // run id, offset, period, {j jacket, p pants, h hat, s scarf, k skis/board, sc scale}, type
    ['shirakaba', 0.05, 11.5, { j: CL.navy, p: CL.charcoal, h: CL.mustard, s: CL.cream, k: CL.red }, 'ski'],
    ['shirakaba', 0.42, 12.5, { j: CL.brick, p: CL.charcoal, h: CL.navy, s: CL.grey, k: CL.charcoal }, 'snow'],
    ['shirakaba', 0.72, 13.0, { j: CL.teal, p: CL.black, h: CL.white, s: CL.mustard, k: CL.white }, 'ski'],
    ['chuo', 0.15, 10.5, { j: CL.mustard, p: CL.navy, h: CL.charcoal, s: CL.white, k: CL.charcoal }, 'ski'],
    ['chuo', 0.6, 11.8, { j: CL.wine, p: CL.charcoal, h: CL.cream, s: CL.olive, k: CL.olive }, 'snow'],
    ['champion', 0.08, 9.5, { j: CL.rust, p: CL.charcoal, h: CL.navy, s: CL.cream, k: CL.navy }, 'snow'],
    ['champion', 0.5, 10.2, { j: CL.red, p: CL.black, h: CL.white, s: CL.charcoal, k: CL.charcoal }, 'ski'],
    ['downhill', 0.3, 11.0, { j: CL.plum, p: CL.charcoal, h: CL.mustard, s: CL.cream, k: CL.white }, 'ski'],
    ['rikkan', 0.2, 12.0, { j: CL.green, p: CL.black, h: CL.cream, s: CL.mustard, k: CL.charcoal }, 'ski'],
    ['rikkan', 0.65, 13.2, { j: CL.slate, p: CL.charcoal, h: CL.rust, s: CL.cream, k: CL.white }, 'snow'],
    ['family', 0.3, 14.0, { j: CL.pink, p: CL.charcoal, h: CL.white, s: CL.wine, k: CL.white, sc: 0.78 }, 'ski'],
    ['family', 0.7, 15.0, { j: CL.sky, p: CL.navy, h: CL.cream, s: CL.red, k: CL.mustard, sc: 0.86 }, 'ski'],
  ];
  const curves = {};
  for (const r of RUNS) curves[r.id] = runCurve(r, 0.03);
  const skiers = [];
  for (const [runId, off, period, col, type] of skiDefs) {
    const c = new THREE.Group();
    if (type === 'ski') {
      for (const s of [-1, 1]) box(c, 0.05, 0.02, 0.7, col.k, s * 0.07, 0.012, 0.05, { ol: 0.85 });
      const body = makePerson(col.j, col.h, { scarf: col.s, pants: col.p, armOut: 0.42, elbow: 0.95, goggles: true, mitt: CL.black, stripe: CL.white, scale: col.sc });
      body.rotation.x = 0.2;
      c.add(body);
      for (const s of [-1, 1]) {
        const pole = cyl(c, 0.01, 0.012, 0.5, P.steelDark, s * 0.17, 0.22, 0.03, { ol: false, seg: 5 });
        pole.rotation.x = 0.55;
      }
    } else {
      box(c, 0.25, 0.028, 0.72, col.k, 0, 0.016, 0.02, { ol: 1.0 });
      const body = makePerson(col.j, col.h, { scarf: col.s, pants: col.p, armOut: 0.75, elbow: 0.5, goggles: true, mitt: CL.black, stripe: CL.white });
      body.rotation.y = 0.55; body.rotation.x = 0.12; body.position.y = 0.02;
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
    { r: 0.82, sp: 0.62, ph: 0.3, dir: 1, cols: [CL.brick, CL.mustard, CL.cream], pants: CL.stone },
    { r: 0.52, sp: -0.85, ph: 2.1, dir: -1, cols: [CL.navy, CL.white, CL.rust], pants: CL.stone, stripe: CL.white },
    { r: 0.66, sp: 0.5, ph: 4.2, dir: 1, cols: [CL.pink, CL.plum, CL.cream], pants: CL.charcoal, stripe: CL.cream },
    { r: 0.38, sp: -0.4, ph: 5.4, dir: -1, cols: [CL.green, CL.red, CL.white], pants: CL.charcoal },
  ];
  const skR = [];
  for (const sk of skaters) {
    const c = new THREE.Group();
    const body = makePerson(sk.cols[0], sk.cols[1], { scarf: sk.cols[2], armOut: 0.85, elbow: 0.45, pants: sk.pants, stripe: sk.stripe });
    body.rotation.x = 0.1;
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
    { ox: -0.72, period: 7.0, ph: 0.0, cols: [CL.red, CL.mustard, CL.cream], sled: CL.red },
    { ox: 0.05, period: 6.2, ph: 2.4, cols: [CL.navy, CL.cream, CL.rust], sled: CL.navy },
    { ox: 0.78, period: 7.6, ph: 4.1, cols: [CL.pink, CL.plum, CL.cream], sled: CL.mustard },
  ];
  const sledR = [];
  for (const sd of sleds) {
    const c = new THREE.Group();
    box(c, 0.2, 0.035, 0.36, sd.sled, 0, 0.03, 0, { ol: 1.0 });
    box(c, 0.16, 0.02, 0.02, 0x2b2529, 0, 0.012, 0.19, { ol: false });
    const body = makePerson(sd.cols[0], sd.cols[1], { scarf: sd.cols[2], armOut: 0.6, elbow: 0.6, scale: 0.82, pom: CL.cream });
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
  const fishers = [[11.5, 7.35, -0.5, CL.green, CL.cream], [12.25, 6.7, 0.9, CL.plum, CL.mustard]];
  for (const [fx, fz, ry, jacket, hat] of fishers) {
    const c = group(g, fx, 0.03, fz, ry, 'fisher');
    cyl(c, 0.07, 0.085, 0.14, P.woodMid, 0, 0.07, -0.12, { ol: 1.0, seg: 8 });
    const body = makePerson(jacket, hat, { scarf: CL.red, armOut: 0.55, elbow: 0.9, pants: CL.charcoal, mitt: CL.charcoal });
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
      box(wg, 0.52 * hd.s, 0.025, 0.2 * hd.s, 0x7d6a58, 0.26 * hd.s * s, 0, 0, { ol: 1.15 });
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
    // x, z, y, ry, jacket, hat, scarf, extras
    [-1.25, -12.15, 13.6, 0.1, CL.red, CL.mustard, CL.white, { stripe: CL.cream, hair: CL.hairBlack, pants: CL.charcoal }],     // summit deck
    [0.15, -12.2, 13.6, -0.3, CL.navy, CL.cream, CL.rust, { stripe: CL.white, goggles: true, pants: CL.stone }],
    [0.35, 14.5, 0.31, 0.4, CL.green, CL.cream, CL.mustard, { stripe: CL.cream, pants: CL.charcoal }],      // platform waiting
    [-0.65, 14.25, 0.3, -0.2, CL.pink, CL.plum, CL.cream, { hair: CL.hairAsh, pants: CL.denim }],
    [2.6, 4.95, 0.02, -0.5, CL.navy, CL.rose, CL.cobalt, { stripe: CL.white, goggles: true, bottle: true, pants: CL.stone, hair: CL.hairBrown }],          // by the stairs
    [-0.1, 9.05, 0.02, 1.4, CL.mustard, CL.charcoal, CL.white, { stripe: CL.brown, pants: CL.charcoal }],   // HOUSE APPI terrace
    [4.75, 3.1, 1.02, 2.6, CL.navy, CL.cream, CL.cobalt, { stripe: CL.white, goggles: true, pants: CL.stone, hair: CL.hairBrown }],           // watching the rink
    [3.2, 2.95, 1.02, 2.2, CL.brick, CL.olive, CL.cream, { stripe: CL.cream, hair: CL.hairBlack, pants: CL.charcoal }],
    [1.15, 7.4, 0.02, 0.1, CL.teal, CL.cream, CL.wine, { stripe: CL.white, hair: CL.hairAsh, pants: CL.stone }],           // avenue stroller
    [-7.6, 1.7, 0.02, -0.6, CL.cream, CL.grey, CL.brick, { hair: CL.hairBrown, pants: CL.charcoal }],         // onsen guest
  ];
  standers.forEach(([x, z, y, ry, j, h, sc, opt = {}], i) => {
    const c = makePerson(j, h, Object.assign({
      scarf: sc, pants: CL.charcoal,
      armOut: 0.26, elbow: 0.5,
      pom: i % 3 === 0 ? CL.cream : null,
      goggles: i === 0 || i === 6,
    }, opt));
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
  box(g, 0.12, 0.16, 0.09, CL.rust, -1.0, 0.39, 14.62, { ol: 1.0 });
  box(g, 0.05, 0.05, 0.03, P.steelDark, -1.0, 0.49, 14.62, { ol: 0.9 });

  return { g };
}
