import * as THREE from 'three';
import { P, T, add, box, cyl, plane, torus, group, outline, glow, onUpdate } from './core.js';
import { tex, labelTex } from './textures.js';

export const RINK = { x: 3.78, z: 1.78, r: 1.24, y: 1.02 };

export function buildPlaza(scene) {
  const g = group(scene, 0, 0, 0, 0, 'plaza');
  const Y = RINK.y;

  // circular paving apron
  const apron = add(g, new THREE.RingGeometry(RINK.r - 0.02, RINK.r + 0.5, 44), T(0xc3ccda), RINK.x, Y - 0.006, RINK.z, { rx: -Math.PI / 2, ol: false, cast: false });
  apron.receiveShadow = true;

  // ice sheet
  const iceMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: tex.rinkIce });
  const ice = add(g, new THREE.CircleGeometry(RINK.r, 44), iceMat, RINK.x, Y, RINK.z, { rx: -Math.PI / 2, ol: false, cast: false });
  ice.name = 'rink-ice';

  // snow bank rim
  const rim = torus(g, RINK.r, 0.085, P.roofSnow, RINK.x, Y + 0.035, RINK.z, { rx: Math.PI / 2, seg: 40, rseg: 8, ol: 1.25 });
  rim.scale.z = 1; // torus flat after rx
  // low posts with coloured knobs
  const knobCols = [P.flagRed, P.flagBlue, P.flagYellow, P.flagGreen];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const x = RINK.x + Math.cos(a) * (RINK.r + 0.2), z = RINK.z + Math.sin(a) * (RINK.r + 0.2);
    cyl(g, 0.03, 0.035, 0.26, 0xf3f6fa, x, Y + 0.13, z, { ol: 1.1, seg: 8 });
    add(g, new THREE.SphereGeometry(0.06, 8, 6), knobCols[i % 4], x, Y + 0.3, z, { ol: 1.0 });
  }
  // APPI emblem decal in the middle
  const emb = new THREE.MeshToonMaterial({ map: labelTex('APPI', { bg: '#2f6fd0', fg: '#ffffff', w: 256, h: 110, font: 'bold 66px Arial,sans-serif', radius: 18, border: '#ffffff' }), gradientMap: T(0xffffff).gradientMap });
  plane(g, 0.5, 0.22, emb, RINK.x, Y + 0.012, RINK.z, { rx: -Math.PI / 2, ol: false, cast: false });

  // sparkles on the ice
  const gl = [];
  for (const [ox, oz, s] of [[-0.55, 0.3, 0.34], [0.5, -0.42, 0.3], [0.25, 0.62, 0.26]]) {
    gl.push({ sp: glow(g, 0xdff4ff, s, RINK.x + ox, Y + 0.08, RINK.z + oz, 0.6), s, ph: ox * 5 + oz * 3 });
  }
  onUpdate((t) => {
    for (const x of gl) {
      const k = 0.5 + 0.5 * Math.sin(t * 1.6 + x.ph);
      x.sp.material.opacity = 0.25 + 0.55 * k;
      const s2 = x.s * (0.8 + 0.35 * k);
      x.sp.scale.set(s2, s2, 1);
    }
  });

  // plaza name board
  const nb = group(g, 1.55, 1.0, 2.55, 0.15, 'plaza-sign');
  cyl(nb, 0.03, 0.04, 0.85, P.woodDark, 0, 0.425, 0, { ol: 1.1, seg: 6 });
  const nm = new THREE.MeshToonMaterial({ map: labelTex('安比廣場', { bg: '#2f6fd0', fg: '#ffffff', w: 300, h: 96, font: 'bold 54px "Yu Gothic","Microsoft JhengHei",sans-serif', radius: 18, border: '#ffffff' }), gradientMap: T(0xffffff).gradientMap });
  box(nb, 0.72, 0.26, 0.05, P.woodDark, 0, 0.94, -0.02, { ol: 1.2 });
  plane(nb, 0.68, 0.22, nm, 0, 0.94, 0.012, { ol: false });
  box(nb, 0.74, 0.05, 0.08, P.roofSnow, 0, 1.09, 0, { ol: 1.0 });

  return { g };
}
