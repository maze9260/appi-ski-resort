import * as THREE from 'three';
import { P, T, add, box, cyl, cone, plane, group, canvasTex, rng, hex, onUpdate, outline, glow } from './core.js';
import { tex, labelTex } from './textures.js';
import { gableRoof } from './kit.js';

// ---------------- 前森山 heightfield ----------------
export const MT = { footZ: -3.8, crestZ: -12.5, backZ: -15.0, summit: [-0.6, -12.8] };
export const LIFT = { base: [-4.5, -1.2], top: [-0.55, -12.45] };

export function crestH(x) {
  return 10.9 + 2.1 * Math.exp(-Math.pow((x + 0.6) / 3.4, 2)) + 0.5 * Math.sin(x * 0.52 + 0.7) - 0.010 * x * x;
}
export function terrainH(x, z) {
  if (z >= MT.footZ) return 0;
  const u = (MT.footZ - z) / (MT.footZ - MT.crestZ);
  let f;
  if (u <= 0) f = 0;
  else if (u >= 1) f = 1 - 0.10 * Math.min(u - 1, 1);
  else f = u * u * (3 - 2 * u);
  const env = Math.min(1, Math.max(0, u)) * (u > 1 ? 1 : 1);
  const und = (0.22 * Math.sin(x * 1.35 + z * 0.7) + 0.14 * Math.sin(x * 0.6 - z * 1.9 + 1.0)) * Math.sin(Math.min(1, u) * Math.PI) * env;
  return Math.max(0, crestH(x) * f + und * Math.min(1, u * 3));
}
export function terrainNormal(x, z) {
  const e = 0.15;
  const hx = terrainH(x + e, z) - terrainH(x - e, z);
  const hz = terrainH(x, z + e) - terrainH(x, z - e);
  return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
}

// ski runs: [x, z] from summit down to the foot
export const RUNS = [
  { id: 'shirakaba', name: '白樺コース', w: 0.95, pts: [[-0.6, -12.8], [-0.1, -10.6], [0.7, -8.2], [1.5, -5.9], [1.9, -3.5]] },
  { id: 'chuo', name: '中央コース', w: 0.9, pts: [[-0.7, -12.8], [-1.6, -11.0], [-2.2, -8.8], [-2.0, -6.4], [-1.7, -3.5]] },
  { id: 'champion', name: 'チャンピオンコース', w: 0.85, pts: [[-0.4, -12.7], [2.7, -10.9], [4.5, -8.5], [5.2, -6.0], [5.7, -3.5]] },
  { id: 'downhill', name: 'ダウンヒルコース', w: 0.8, pts: [[-0.2, -12.8], [3.2, -12.0], [6.2, -10.6], [8.6, -8.6], [9.5, -6.2], [9.2, -3.5]] },
  { id: 'rikkan', name: '林間コース', w: 0.85, pts: [[-1.0, -12.8], [-3.7, -11.6], [-5.8, -9.5], [-7.0, -6.8], [-8.0, -3.5]] },
  { id: 'family', name: 'ファミリーコース', w: 0.9, pts: [[-1.6, -12.6], [-6.0, -11.9], [-9.4, -10.0], [-11.2, -7.2], [-11.0, -3.5]] },
];

export function distToRun(x, z, run) {
  let best = 1e9;
  const p = run.pts;
  for (let i = 0; i < p.length - 1; i++) {
    const ax = p[i][0], az = p[i][1], bx = p[i + 1][0], bz = p[i + 1][1];
    const dx = bx - ax, dz = bz - az;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (ax + dx * k), z - (az + dz * k));
    if (d < best) best = d;
  }
  return best;
}
export function pisteDist(x, z) {
  let best = 1e9;
  for (const r of RUNS) best = Math.min(best, distToRun(x, z, r) - r.w * 0.5);
  return best;
}
export function runCurve(run, lift = 0.02) {
  return new THREE.CatmullRomCurve3(run.pts.map(([x, z]) => new THREE.Vector3(x, terrainH(x, z) + lift, z)), false, 'centripetal', 0.5);
}

// ---------------- piste map texture ----------------
function pisteTexture() {
  const W = 2048, H = 768;
  const Z0 = -15, Z1 = -3.8;
  const X = (x) => (x + 15) / 30 * W;
  const Y = (z) => (z - Z0) / (Z1 - Z0) * H;
  return canvasTex(W, H, (ctx) => {
    const r = rng(1201);
    ctx.fillStyle = '#dfeafa'; ctx.fillRect(0, 0, W, H);
    // frosted canopy mottling
    for (let i = 0; i < 520; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(198,220,246,0.5)' : 'rgba(236,244,253,0.6)';
      const x = r() * W, y = r() * H, rad = 14 + r() * 60;
      ctx.beginPath(); ctx.ellipse(x, y, rad, rad * (0.4 + r() * 0.4), r() * 3, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = r() > 0.4 ? 'rgba(120,160,186,0.30)' : 'rgba(90,132,160,0.26)';
      const x = r() * W, y = r() * H;
      ctx.beginPath(); ctx.arc(x, y, 1 + r() * 2.2, 0, 7); ctx.fill();
    }
    // lift corridor
    ctx.strokeStyle = 'rgba(236,244,254,0.9)'; ctx.lineWidth = 0.55 / 30 * W; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X(LIFT.base[0]), Y(LIFT.base[1])); ctx.lineTo(X(LIFT.top[0]), Y(LIFT.top[1])); ctx.stroke();

    const strokeRun = (pts, lw) => {
      ctx.beginPath();
      ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, mz = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(X(pts[i][0]), Y(pts[i][1]), X(mx), Y(mz));
      }
      const l = pts[pts.length - 1];
      ctx.lineTo(X(l[0]), Y(l[1]));
      ctx.lineWidth = lw; ctx.stroke();
    };
    for (const run of RUNS) {
      // soft blue shoulder shadow
      ctx.strokeStyle = 'rgba(150,190,240,0.85)';
      strokeRun(run.pts, (run.w + 0.24) / 30 * W);
      // snow white
      ctx.strokeStyle = '#ffffff';
      strokeRun(run.pts, run.w / 30 * W);
      // faint groomed tracks
      ctx.save();
      ctx.strokeStyle = 'rgba(186,212,244,0.5)'; ctx.lineWidth = 2;
      ctx.setLineDash([14, 10]);
      strokeRun(run.pts.map(([x, z]) => [x + 0.1, z]), run.w * 0.4 / 30 * W);
      ctx.setLineDash([]);
      ctx.restore();
    }
    // summit cap
    const sx = X(MT.summit[0]), sy = Y(MT.summit[1]);
    let g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 0.22 * W);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.62, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 0.22 * W, 0, 7); ctx.fill();
    // foot apron melt into the flat snowfield
    g = ctx.createLinearGradient(0, H - 70, 0, H);
    g.addColorStop(0, 'rgba(240,246,254,0)'); g.addColorStop(1, 'rgba(240,246,254,0.9)');
    ctx.fillStyle = g; ctx.fillRect(0, H - 70, W, 70);

    // blue pill labels (illustrated map style)
    const label = (text, x, z) => {
      ctx.font = 'bold 27px "Yu Gothic","Meiryo","Noto Sans CJK JP","Microsoft JhengHei",sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + 30, ph = 42, px = Math.min(W - pw - 6, Math.max(6, X(x) - pw / 2)), py = Math.min(H - ph - 6, Math.max(6, Y(z) - ph / 2));
      ctx.fillStyle = 'rgba(40,90,170,0.35)';
      ctx.beginPath(); ctx.roundRect(px + 2, py + 3, pw, ph, 21); ctx.fill();
      ctx.fillStyle = '#2f6fd0';
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 21); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 21); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, px + pw / 2, py + ph / 2 + 2);
    };
    label('白樺コース', 3.4, -6.9);
    label('中央コース', -4.3, -8.4);
    label('チャンピオンコース', 6.9, -9.6);
    label('ダウンヒルコース', 10.6, -5.9);
    label('林間コース', -8.6, -6.1);
    label('ファミリーコース', -12.0, -4.9);
    // crest label
    label('前森山 1,304m', -8.4, -13.4);
  });
}

// ---------------- terrain mesh + summit station ----------------
export function buildTerrain(scene) {
  const g = group(scene, 0, 0, 0, 0, 'terrain');
  const W = 30, D = MT.footZ - MT.backZ; // 11.2
  const geo = new THREE.PlaneGeometry(W, D, 156, 58);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, (MT.footZ + MT.backZ) / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainH(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, map: pisteTexture() });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true; m.castShadow = true;
  m.name = 'maemoriyama';
  g.add(m);

  // --- summit station "APPI 1304" ---
  const sy = terrainH(-0.45, -12.8);
  const st = group(g, -0.45, sy, -12.7, 0, 'summit-station');
  // platform base sunk into the ridge
  box(st, 2.3, 1.0, 1.55, 0xb9c0cc, 0, -0.1, -0.1, { ol: 1.4 });
  box(st, 2.34, 0.08, 1.58, P.roofSnow, 0, 0.44, -0.1, { ol: 1.4 });
  // station hut
  const hut = group(st, -0.32, 0.42, -0.25, 0, 'hut');
  box(hut, 1.5, 0.86, 0.92, 0xf2e9d6, 0, 0.43, 0, { ol: 1.4 });
  // warm window + door on the front
  plane(hut, 0.62, 0.32, T(0xffe2a6, { emissive: 0x6a4a10 }), -0.25, 0.5, 0.465, { ol: false });
  plane(hut, 0.24, 0.5, T(0x35506e), 0.42, 0.26, 0.466, { ol: false });
  const rmat = T(0x3f6fb8);
  const roofG = gableRoof(1.72, 0.92, 0.34, { ov: 0.14, thick: 0.09, ol: 1.35 });
  roofG.position.y = 0.86; hut.add(roofG);
  box(hut, 0.9, 0.07, 0.09, rmat, 0, 0.98, 0.0, { ol: 1.2 });
  // sign board "APPI 1304"
  const signTex = labelTex('APPI 1304', { bg: '#1f5fae', fg: '#ffffff', w: 512, h: 128, font: 'bold 84px "Arial Black",Arial,sans-serif', radius: 16, border: '#ffffff' });
  const sg = plane(st, 1.42, 0.36, T(0xffffff, { map: signTex }), -0.32, 1.92, -0.05, { ol: false });
  sg.material = new THREE.MeshToonMaterial({ color: 0xffffff, map: signTex, gradientMap: T(0xffffff).gradientMap });
  box(st, 1.5, 0.42, 0.06, 0x1f5fae, -0.32, 1.92, -0.09, { ol: 1.3 });
  cyl(st, 0.025, 0.03, 0.66, P.steelDark, -0.85, 1.52, -0.1, { ol: 1.0, seg: 6 });
  cyl(st, 0.025, 0.03, 0.66, P.steelDark, 0.21, 1.52, -0.1, { ol: 1.0, seg: 6 });

  // flag pole with pennant (waving)
  cyl(st, 0.03, 0.04, 1.75, P.steel, 1.12, 1.25, 0.5, { ol: 1.1, seg: 8 });
  const flag = plane(st, 0.5, 0.32, T(P.flagOrange, { side: THREE.DoubleSide }), 1.04, 1.92, 0.42, { ol: false });
  flag.geometry.translate(-0.25, 0, 0);
  flag.position.set(1.13, 1.88, 0.5);
  // railing along the front deck edge
  for (let i = 0; i < 6; i++) cyl(st, 0.022, 0.022, 0.34, P.wood, -1.05 + i * 0.38, 0.64, 0.62, { ol: 1.0, seg: 6 });
  box(st, 2.0, 0.035, 0.035, P.wood, -0.12, 0.8, 0.62, { ol: 1.0 });
  box(st, 2.0, 0.03, 0.03, P.wood, -0.12, 0.64, 0.62, { ol: 1.0 });
  // coin binoculars
  const bin = group(st, -1.4, 0.42, 0.5, 0, 'binoculars');
  cyl(bin, 0.03, 0.04, 0.5, P.steelDark, 0, 0.25, 0, { ol: 1.0, seg: 8 });
  box(bin, 0.2, 0.1, 0.12, 0x4c86e0, 0, 0.54, 0, { ol: 1.1, rx: -0.3 });
  // stone summit marker
  box(st, 0.2, 0.34, 0.08, P.stoneLight, 0.72, 0.59, 0.55, { ol: 1.1, ry: 0.2 });
  outline(flag, 1.0, 0x7a3a10);
  onUpdate((t) => {
    flag.rotation.y = Math.sin(t * 3.1) * 0.28 + Math.sin(t * 5.3) * 0.1;
    flag.scale.x = 0.92 + 0.08 * Math.sin(t * 6.1);
  });

  // --- 岩手山 & far range: one continuous heightfield behind the diorama ---
  const h2 = (ix, iz) => { const n = Math.sin(ix * 127.1 + iz * 311.7 + 7.3) * 43758.5453; return n - Math.floor(n); };
  const vn = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi;
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    return (h2(xi, zi) * (1 - su) + h2(xi + 1, zi) * su) * (1 - sv) + (h2(xi, zi + 1) * (1 - su) + h2(xi + 1, zi + 1) * su) * sv;
  };
  // ridged noise: crest lines of value noise squared, 4 octaves
  const ridged = (x, z) => {
    let a = 0, amp = 1, tot = 0, f = 0.075;
    for (let o = 0; o < 4; o++) {
      const r = 1 - Math.abs(2 * vn(x * f + o * 13.7, z * f + o * 7.1) - 1);
      a += amp * r * r; tot += amp; amp *= 0.52; f *= 2.07;
    }
    return a / tot;
  };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // peaks: [x, z, radius, height, profile exponent] — 岩手山 first (with its crater crown)
  const PEAKS = [
    [-11, -53, 28, 27.5, 1.42],
    [-1.5, -46, 13, 13, 1.25],
    [20, -57, 21, 15.5, 1.3],
    [41, -57, 19, 12, 1.25],
    [58, -62, 16, 9, 1.2],
    [4, -69, 30, 6.5, 1.1],
    [34, -71, 28, 6.5, 1.1],
    [-30, -69, 28, 6, 1.1],
  ];
  const rangeH = (x, z) => {
    let h = 0;
    for (let k = 0; k < PEAKS.length; k++) {
      const [px, pz, R, H, pw] = PEAKS[k];
      const dx = x - px, dz = z - pz;
      const d = Math.hypot(dx, dz);
      if (d >= R) continue;
      let v = H * Math.pow(1 - d / R, pw);
      if (k === 0) {
        // ruffled crater rim round the main summit bowl
        const th = Math.atan2(dz, dx);
        v += Math.exp(-Math.pow((d - 4.4) / 1.8, 2)) * (1.9 + 1.4 * Math.cos(th * 7 + 0.6) + 0.8 * Math.cos(th * 13 - 1.1));
        v -= Math.exp(-Math.pow(d / 2.7, 2)) * 3.6;
      }
      if (v > h) h = v;
    }
    if (h > 0.05) {
      h += (ridged(x + 40, z - 12) - 0.44) * (0.32 * h + 1.7);  // buttress crests and gullies, exaggerated with height
      h += (vn(x * 0.85 + 5, z * 0.85 + 9) - 0.5) * 0.7;
    }
    // taper down to the base plane at every border; the mist bank hides where it meets the sky.
    // the front foot wanders in z by a few units with noise so the ramp has no straight edge
    const foot = -33 + (vn(x * 0.085 + 2.3, 1.7) - 0.5) * 8;
    const tz = sm(foot, foot - 12, z);
    // left end sinks over a long distance so no ridge is cut off by a wall; right end is out of frame anyway
    const sideX = x < 0 ? sm(-50, -32, x) : sm(80, 62, x);
    // the apron in front of the foot dips a little under the mist bank and wanders, so its border is no straight line
    return h * tz * sm(-84, -76, z) * sideX - (1 - tz) * (1.4 + 1.4 * vn(x * 0.12 + 5, z * 0.3 + 2));
  };
  const rgeo = new THREE.PlaneGeometry(130, 56, 196, 100);
  rgeo.rotateX(-Math.PI / 2);
  rgeo.translate(16, 0, -56);
  const rpos = rgeo.attributes.position;
  for (let i = 0; i < rpos.count; i++) rpos.setY(i, rangeH(rpos.getX(i), rpos.getZ(i)));
  rgeo.computeVertexNormals();
  // vertex paint: snow with cool drifts, rock ribs where it is steep, high and patchy, haze at the foot
  const rn = rgeo.attributes.normal;
  const rcol = new Float32Array(rpos.count * 3);
  const cSnow = new THREE.Color(0xf6fafe), cDrift = new THREE.Color(0xdbe6f4);
  const cRock = new THREE.Color(0x566174), cRockWarm = new THREE.Color(0x655659), cHaze = new THREE.Color(0xbdd2ec);
  const cc = new THREE.Color();
  for (let i = 0; i < rpos.count; i++) {
    const x = rpos.getX(i), y = rpos.getY(i), z = rpos.getZ(i);
    const slope = 1 - Math.max(0, Math.min(1, rn.getY(i)));
    const drift = vn(x * 0.24 + 11, z * 0.24 - 5);
    cc.copy(cSnow).lerp(cDrift, sm(0.45, 0.85, drift) * 0.7);
    const patch = vn(x * 0.36 + 3.1, z * 0.36 - 1.7) * 0.6 + ridged(x + 40, z - 12) * 0.4;
    const rk = Math.min(1, sm(0.12, 0.36, slope) * sm(9, 15, y) * (0.28 + 0.9 * sm(0.5, 0.78, patch + 0.22 * sm(0.5, 0.9, slope))) * 1.35);
    cc.lerp(vn(x * 0.21 - 7, z * 0.21 + 4) > 0.62 ? cRockWarm : cRock, rk);
    cc.lerp(cHaze, (1 - sm(-1, 8, y)) * 0.5);
    rcol[i * 3] = cc.r; rcol[i * 3 + 1] = cc.g; rcol[i * 3 + 2] = cc.b;
  }
  rgeo.setAttribute('color', new THREE.BufferAttribute(rcol, 3));
  const rangeMat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, fog: false, gradientMap: T(0xffffff).gradientMap });
  const rm = new THREE.Mesh(rgeo, rangeMat);
  rm.position.set(0, -1.5, 0);
  rm.castShadow = false; rm.receiveShadow = false;
  rm.name = 'iwate-range';
  const far = group(g, 0, 0, 0, 0, 'iwate');
  far.add(rm);
  // snow plume off the summit
  glow(far, 0xffffff, 10, -11, 27.6, -53, 0.35);
  // low mist bank pooling round the range's feet, hiding where the backdrop meets the sky
  const mistTex = canvasTex(512, 128, (ctx, w, h) => {
    const r = rng(1313);
    for (let i = 0; i < 110; i++) {
      const x = w * (0.13 + r() * 0.74), y = h * (0.26 + r() * 0.48), rx = 22 + r() * 56, ry = 6 + r() * 15;
      ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(255,255,255,${0.2 + r() * 0.26})`);
      g.addColorStop(0.6, 'rgba(255,255,255,0.09)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore();
    }
    // fade every border to fully transparent so the sheet has no visible edge
    ctx.globalCompositeOperation = 'destination-in';
    const gv = ctx.createLinearGradient(0, 0, 0, h);
    gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.24, 'rgba(0,0,0,1)'); gv.addColorStop(0.76, 'rgba(0,0,0,1)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gv; ctx.fillRect(0, 0, w, h);
    const gh = ctx.createLinearGradient(0, 0, w, 0);
    gh.addColorStop(0, 'rgba(0,0,0,0)'); gh.addColorStop(0.09, 'rgba(0,0,0,1)'); gh.addColorStop(0.91, 'rgba(0,0,0,1)'); gh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gh; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  });
  const mist = new THREE.Mesh(
    new THREE.PlaneGeometry(176, 34),
    new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, fog: false, opacity: 0.95, color: 0xf3f8fe }),
  );
  mist.rotation.x = -Math.PI / 2;
  mist.position.set(0, -1.2, -36);
  mist.renderOrder = 2;
  mist.name = 'range-mist';
  far.add(mist);

  return { g, summitY: sy };
}
