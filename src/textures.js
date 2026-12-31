import * as THREE from 'three';
import { canvasTex, hex, rng, P } from './core.js';

// ---- shared procedural textures (Appi Kogen winter) ----
export const tex = {};

tex.snow = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(301);
  ctx.fillStyle = hex(P.snow); ctx.fillRect(0, 0, w, h);
  // soft wind-sculpted mottling: low-contrast radial drifts instead of hard-edged patches
  for (let i = 0; i < 72; i++) {
    const x = r() * w, y = r() * h, rad = 26 + r() * 92;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const shade = r() > 0.45;
    g.addColorStop(0, shade ? 'rgba(184,208,244,0.15)' : 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(x, y); ctx.rotate(r() * 3.14); ctx.scale(1, 0.4 + r() * 0.42); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    ctx.restore();
  }
  // wind ripples
  ctx.lineCap = 'round';
  for (let i = 0; i < 58; i++) {
    ctx.strokeStyle = `rgba(178,206,244,${(0.09 + r() * 0.12).toFixed(3)})`;
    ctx.lineWidth = 1 + r() * 2;
    const x = r() * w, y = r() * h, l = 22 + r() * 58;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 3 - r() * 4, x + l, y + (r() - 0.5) * 6); ctx.stroke();
  }
  // granular sparkle
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = r() > 0.45 ? 'rgba(255,255,255,0.5)' : 'rgba(160,192,236,0.26)';
    ctx.beginPath(); ctx.arc(r() * w, r() * h, 0.5 + r() * 1.1, 0, 7); ctx.fill();
  }
}, { repeat: [4, 4] });

// trampled snow (paths / roads / plaza): faint drifts plus footprints rather than bright blotches
tex.packedSnow = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(307);
  ctx.fillStyle = '#e0ebf8'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 42; i++) {
    const x = r() * w, y = r() * h, rad = 14 + r() * 44;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, r() > 0.5 ? 'rgba(196,214,242,0.20)' : 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(x, y); ctx.rotate(r() * 3.14); ctx.scale(1, 0.5 + r() * 0.4); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 110; i++) {
    ctx.save();
    ctx.translate(r() * w, r() * h); ctx.rotate(r() * 3.14);
    ctx.fillStyle = 'rgba(162,190,232,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 0, 2.2 + r() * 3.6, 1.0 + r() * 1.5, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
}, { repeat: [3, 3] });

// base side wall: cross-section through snow / ice lens / volcanic ash / loam / rock
tex.snowSide = canvasTex(1024, 512, (ctx, w, h) => {
  const r = rng(311);
  const bands = [
    [0.00, 0.13, '#f3f8ff', '#d4e4f8'],
    [0.13, 0.20, '#bfe0f4', '#8ec3e6'],
    [0.20, 0.55, '#5d534f', '#4a423f'],
    [0.55, 0.80, '#8a6f58', '#745a46'],
    [0.80, 1.00, '#7d818e', '#666b7a'],
  ];
  for (const [a, b, c1, c2] of bands) {
    const y0 = a * h, y1 = b * h;
    ctx.fillStyle = c1; ctx.fillRect(0, y0, w, y1 - y0);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = c2; ctx.globalAlpha = 0.32 + r() * 0.3;
      const x = r() * w, y = y0 + r() * (y1 - y0);
      ctx.beginPath(); ctx.ellipse(x, y, 12 + r() * 56, 4 + r() * 12, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // wavy strata boundaries
  for (const by of [0.13, 0.20, 0.55, 0.80]) {
    ctx.strokeStyle = 'rgba(36,30,30,0.42)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = by * h + Math.sin(x * 0.012 + by * 23) * 7 + Math.sin(x * 0.034 + by * 9) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // snow sparkle + ice cracks
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(r() * w, r() * 0.11 * h + 2, 1 + r() * 1.6, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 30; i++) {
    let x = r() * w, y = (0.135 + r() * 0.055) * h;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += 10 + r() * 24; y += (r() - 0.5) * 12; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // ash pumice flecks
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(190,180,165,0.5)' : 'rgba(40,34,32,0.55)';
    ctx.beginPath(); ctx.arc(r() * w, (0.21 + r() * 0.34) * h, 1 + r() * 2.2, 0, 7); ctx.fill();
  }
  // loam pebbles
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = ['#a89478', '#c0aa8a', '#8e7a62', '#b69c7c'][Math.floor(r() * 4)];
    const y = (0.57 + r() * 0.22) * h, rad = 2.5 + r() * 6;
    ctx.beginPath(); ctx.ellipse(r() * w, y, rad, rad * 0.7, r() * 3, 0, 7); ctx.fill();
  }
  // volcanic rock blocks in bottom band
  for (let i = 0; i < 30; i++) {
    const x = r() * w, y = (0.84 + r() * 0.14) * h, rad = 14 + r() * 24;
    ctx.fillStyle = ['#6f7482', '#818594', '#5f6472', '#8d90a0'][Math.floor(r() * 4)];
    ctx.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2, rr = rad * (0.7 + r() * 0.35);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.72;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,32,42,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }
}, { repeat: [1, 1] });

// grey stone wall with snow caught on the ledges
tex.stoneWall = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(317);
  ctx.fillStyle = '#5b6069'; ctx.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  const shades = ['#a9adb6', '#bcc0c8', '#979ba6', '#c8ccd4', '#a3a7b0', '#8e939e'];
  for (let row = 0; row < rows; row++) {
    let x = (row % 2) * -30 + r() * 10;
    const y = row * rh;
    while (x < w + 10) {
      const bw = 42 + r() * 56, pad = 3;
      ctx.fillStyle = shades[Math.floor(r() * shades.length)];
      const x0 = Math.max(0, x), x1 = Math.min(w, x + bw), ww = x1 - x0;
      if (ww > 4) {
        const rr = 6, yy = y + pad, hh = rh - pad * 2;
        ctx.beginPath();
        ctx.moveTo(x0 + rr, yy); ctx.lineTo(x0 + ww - rr, yy); ctx.quadraticCurveTo(x0 + ww, yy, x0 + ww, yy + rr);
        ctx.lineTo(x0 + ww, yy + hh - rr); ctx.quadraticCurveTo(x0 + ww, yy + hh, x0 + ww - rr, yy + hh);
        ctx.lineTo(x0 + rr, yy + hh); ctx.quadraticCurveTo(x0, yy + hh, x0, yy + hh - rr);
        ctx.lineTo(x0, yy + rr); ctx.quadraticCurveTo(x0, yy, x0 + rr, yy);
        ctx.fill();
        // snow dusting on the top of each stone
        ctx.fillStyle = 'rgba(246,251,255,0.85)';
        ctx.fillRect(x0 + 4, yy, Math.max(0, ww - 8), 4 + r() * 4);
        ctx.fillStyle = 'rgba(30,36,50,0.18)';
        ctx.fillRect(x0 + 4, yy + hh - 4, Math.max(0, ww - 8), 3);
      }
      x += bw;
    }
  }
}, { repeat: [1, 1] });

// terrace paving: stone tiles with snow patches
tex.plaza = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(331);
  ctx.fillStyle = '#b9c0cc'; ctx.fillRect(0, 0, w, h);
  const cols = 8, rows = 8, cw = w / cols, rh = h / rows;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const g = 0.86 + r() * 0.24;
      ctx.fillStyle = `rgb(${Math.round(184 * g)},${Math.round(192 * g)},${Math.round(206 * g)})`;
      ctx.fillRect(i * cw + 2, j * rh + 2, cw - 4, rh - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(i * cw + 2, j * rh + 2, cw - 4, 3);
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * w, y = r() * h, rad = 16 + r() * 52;
    const rot = r() * 3, ry = rad * (0.32 + r() * 0.4);
    const core = r() > 0.45 ? [247, 251, 255] : [222, 234, 250];
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${core[0]},${core[1]},${core[2]},${0.5 + r() * 0.32})`);
    g.addColorStop(0.55, `rgba(${core[0]},${core[1]},${core[2]},0.26)`);
    g.addColorStop(1, `rgba(${core[0]},${core[1]},${core[2]},0)`);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, ry / rad); ctx.translate(-x, -y);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    ctx.restore();
  }
  // worn slush along the tile joints
  ctx.strokeStyle = 'rgba(126,140,162,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h;
    ctx.beginPath(); ctx.ellipse(x, y, 18 + r() * 40, 6 + r() * 14, r() * 3, 0, 7); ctx.stroke();
  }
}, { repeat: [3, 2] });

// rink ice with skate scratches + markings
tex.rinkIce = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(337);
  const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.56);
  g.addColorStop(0, '#e8f7ff'); g.addColorStop(0.62, '#bfe4f8'); g.addColorStop(1, '#8fcdf0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.16, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(216,67,42,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.09, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.40, 0, 7); ctx.stroke();
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.3 + r() * 0.5})`; ctx.lineWidth = 1 + r() * 1.6;
    const x = 30 + r() * (w - 60), y = 30 + r() * (h - 60), rad = 20 + r() * 140, a0 = r() * 6.28, span = 0.5 + r() * 1.6;
    ctx.beginPath(); ctx.arc(x, y, rad, a0, a0 + span); ctx.stroke();
  }
  // snow shavings near the rim
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, rad = w * (0.38 + r() * 0.1);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(w / 2 + Math.cos(a) * rad, h / 2 + Math.sin(a) * rad, 10 + r() * 18, 5 + r() * 8, a, 0, 7); ctx.fill();
  }
});

// frozen pond ice
tex.pondIce = canvasTex(512, 512, (ctx, w, h) => {
  const r = rng(347);
  const g = ctx.createRadialGradient(w * 0.45, h * 0.45, 10, w / 2, h / 2, w * 0.55);
  g.addColorStop(0, '#cfecfa'); g.addColorStop(0.6, '#9ed3f2'); g.addColorStop(1, '#dceefb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.lineCap = 'round';
  // cracks
  for (let i = 0; i < 16; i++) {
    let x = r() * w, y = r() * h, a = r() * 6.28;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * (24 + r() * 34); y += Math.sin(a) * (24 + r() * 34); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // air bubbles trapped in ice
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 2.6, 0, 7); ctx.fill();
  }
  // snow patches
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28, rad = w * (0.3 + r() * 0.16);
    ctx.fillStyle = 'rgba(248,252,255,0.92)';
    ctx.beginPath(); ctx.ellipse(w / 2 + Math.cos(a) * rad, h / 2 + Math.sin(a) * rad, 22 + r() * 44, 14 + r() * 30, r() * 3, 0, 7); ctx.fill();
  }
});

// birch bark
tex.birchBark = canvasTex(128, 256, (ctx, w, h) => {
  const r = rng(353);
  ctx.fillStyle = hex(P.birch); ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(200,196,186,0.5)';
    ctx.fillRect(r() * w, r() * h, 10 + r() * 30, 2 + r() * 3);
  }
  for (let i = 0; i < 34; i++) {
    const x = r() * w, y = r() * h, l = 8 + r() * 26;
    ctx.fillStyle = r() > 0.3 ? 'rgba(48,44,52,0.88)' : 'rgba(90,84,86,0.7)';
    ctx.beginPath(); ctx.ellipse(x, y, l / 2, 1.4 + r() * 2.2, 0, 0, 7); ctx.fill();
  }
  // dark base
  const g = ctx.createLinearGradient(0, h * 0.75, 0, h);
  g.addColorStop(0, 'rgba(60,54,58,0)'); g.addColorStop(1, 'rgba(60,54,58,0.85)');
  ctx.fillStyle = g; ctx.fillRect(0, h * 0.75, w, h * 0.25);
}, { repeat: [1, 1] });

export function woodTex(base, dark, planks = 6, vertical = false, repeat = [1, 1]) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const r = rng(77 + planks);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, w, h);
    if (vertical) { ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI / 2); ctx.translate(-h / 2, -w / 2); }
    const size = vertical ? h : w, span = vertical ? w : h;
    const pw = span / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,235,200' : '40,22,10'},${0.03 + r() * 0.07})`;
      ctx.fillRect(0, i * pw, w, pw);
      ctx.strokeStyle = 'rgba(45,25,12,0.22)'; ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        const gy = i * pw + pw * (0.15 + r() * 0.7);
        ctx.beginPath();
        for (let x = 0; x <= size; x += 16) {
          const y = gy + Math.sin(x * 0.04 + r() * 2) * 1.8;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.fillStyle = hex(dark); ctx.globalAlpha = 0.85;
      ctx.fillRect(0, i * pw, size, 1.8);
      ctx.globalAlpha = 1;
    }
  }, { repeat });
}
tex.logWall = woodTex(P.wood, 0x3a2418, 7, false, [1, 1]);
tex.plankWall = woodTex(P.wood, 0x3a2418, 8, true, [1, 1]);
tex.plankDark = woodTex(P.woodDark, 0x2a1a12, 6, false, [1, 1]);
tex.plankLight = woodTex(P.woodLight, 0x8a5e36, 6, false, [1, 1]);

// hotel facade: chartreuse wall + horizontal window bands
export function facadeTex({ base, dark = 0x35506e, lit = 0.16, floors = 17, cols = 5, band = 0.40, seed = 1, trim = '#2d3a24' }) {
  return canvasTex(256, 1024, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, w, h);
    // soft vertical gradient on the wall
    const g0 = ctx.createLinearGradient(0, 0, w, 0);
    g0.addColorStop(0, 'rgba(255,255,255,0.14)'); g0.addColorStop(0.5, 'rgba(255,255,255,0)'); g0.addColorStop(1, 'rgba(40,40,10,0.10)');
    ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
    const fh = h / floors, cw = w / cols;
    const darkC = hex(dark);
    for (let f = 0; f < floors; f++) {
      const y = f * fh;
      const wy = y + fh * (1 - band) * 0.5, wh = fh * band;
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,250' : '24,28,18'},${0.02 + r() * 0.04})`;
      ctx.fillRect(0, y, w, fh);
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const isLit = r() < lit;
        ctx.fillStyle = isLit ? '#ffd98a' : darkC;
        ctx.fillRect(x + cw * 0.09, wy, cw * 0.82, wh);
        if (isLit) {
          ctx.fillStyle = 'rgba(255,246,214,0.65)';
          ctx.fillRect(x + cw * 0.12, wy + 1.5, cw * 0.26, wh - 3);
        } else {
          const g = ctx.createLinearGradient(x + cw * 0.09, wy, x + cw * 0.91, wy + wh);
          g.addColorStop(0, 'rgba(190,225,255,0.42)'); g.addColorStop(0.35, 'rgba(190,225,255,0.06)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(x + cw * 0.09, wy, cw * 0.82, wh);
        }
      }
      // balcony slab + balusters so the tower wall is not one flat sheet
      const by = wy + wh;
      ctx.fillStyle = 'rgba(255,255,250,0.22)'; ctx.fillRect(0, by, w, 2.4);
      ctx.fillStyle = 'rgba(26,30,38,0.34)';
      for (let bx = 4; bx < w - 2; bx += 7) ctx.fillRect(bx, by + 2.4, 1.5, 5.2);
      ctx.fillStyle = 'rgba(236,238,230,0.34)'; ctx.fillRect(0, by + 2.4, w, 1.3);
      ctx.fillStyle = 'rgba(30,34,14,0.30)'; ctx.fillRect(0, y + fh - 1.6, w, 1.6);
      ctx.fillStyle = trim; ctx.globalAlpha = 0.55; ctx.fillRect(0, y + fh - 3.6, w, 1.6); ctx.globalAlpha = 1;
    }
    // vertical pilaster shading at both edges
    ctx.fillStyle = 'rgba(40,40,12,0.16)'; ctx.fillRect(0, 0, 4, h); ctx.fillRect(w - 4, 0, 4, h);
  }, { repeat: [1, 1] });
}

// generic office/house window wall (brown hotel, station hut etc.)
export function houseWallTex({ base, dark = 0x35506e, lit = 0.3, cols = 4, rows = 2, win = [0.42, 0.46], seed = 1, frame = '#f0f3ec' }) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = hex(base); ctx.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const ww = cw * win[0], wh = rh * win[1];
        const x = i * cw + (cw - ww) / 2, y = j * rh + (rh - wh) / 2 - rh * 0.05;
        ctx.fillStyle = frame; ctx.fillRect(x - 2.5, y - 2.5, ww + 5, wh + 5);
        const isLit = r() < lit;
        ctx.fillStyle = isLit ? '#ffd98a' : hex(dark);
        ctx.fillRect(x, y, ww, wh);
        if (isLit) { ctx.fillStyle = 'rgba(255,247,220,0.55)'; ctx.fillRect(x + 1, y + 1, ww * 0.34, wh - 2); }
        else { ctx.fillStyle = 'rgba(190,225,255,0.30)'; ctx.beginPath(); ctx.moveTo(x, y + wh); ctx.lineTo(x + ww * 0.55, y); ctx.lineTo(x + ww * 0.8, y); ctx.lineTo(x + ww * 0.25, y + wh); ctx.fill(); }
        ctx.fillStyle = frame; ctx.fillRect(x + ww / 2 - 1, y, 2, wh); ctx.fillRect(x, y + wh / 2 - 1, ww, 2);
      }
    }
  }, { repeat: [1, 1] });
}

// dome tent / igloo block pattern
tex.iceBlocks = canvasTex(256, 256, (ctx, w, h) => {
  const r = rng(359);
  ctx.fillStyle = '#eef7fe'; ctx.fillRect(0, 0, w, h);
  const rows = 6, rh = h / rows;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * 24;
    for (let x = -24; x < w + 24; x += 48) {
      ctx.fillStyle = `rgba(${170 + Math.round(r() * 30)},${198 + Math.round(r() * 26)},${232 + Math.round(r() * 16)},0.75)`;
      ctx.fillRect(x + off + 2, row * rh + 2, 44, rh - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(x + off + 4, row * rh + 3, 40, 3);
    }
  }
}, { repeat: [2, 1] });

export function labelTex(text, { bg = '#2f6fd0', fg = '#ffffff', w = 512, h = 128, font = 'bold 72px "Noto Sans CJK TC","Microsoft JhengHei",sans-serif', radius = 26, border = null } = {}) {
  return canvasTex(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    if (bg) {
      ctx.fillStyle = bg;
      ctx.beginPath();
      const r = Math.min(radius, h / 2);
      ctx.moveTo(r, 2); ctx.lineTo(w - r, 2); ctx.arcTo(w - 2, 2, w - 2, r, r);
      ctx.lineTo(w - 2, h - r); ctx.arcTo(w - 2, h - 2, w - r, h - 2, r);
      ctx.lineTo(r, h - 2); ctx.arcTo(2, h - 2, 2, h - r, r);
      ctx.lineTo(2, r); ctx.arcTo(2, 2, r, 2, r);
      ctx.closePath(); ctx.fill();
      if (border) { ctx.strokeStyle = border; ctx.lineWidth = 6; ctx.stroke(); }
    }
    ctx.fillStyle = fg;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 3);
  });
}
