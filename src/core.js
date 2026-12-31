import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- world constants ----------
export const BASE = 30;
export const HALF = 15;
export const SOIL_DEPTH = 3.0;   // base side wall depth below y=0

// ---------- palette (winter bluebird day, anime key-visual tones) ----------
export const P = {
  ink: 0x27324f, inkSoft: 0x3b4a6b,
  skyTop: 0x2f7fdc, skyMid: 0x86c1f2, skyHor: 0xe2f1fd,
  sun: 0xfff0d2, sunDeep: 0xffdca0,
  snow: 0xf6faff, snowLit: 0xffffff, snowBlue: 0xd7e6fa, snowShade: 0xb9d1f0, snowDeep: 0x93b4e2,
  ice: 0x9fd6f2, iceLight: 0xd4f0fb, iceDeep: 0x5fa8d8, iceWhite: 0xeefaff,
  water: 0x6fc3e8, waterLight: 0xb8e8f8, waterDeep: 0x3f97c9, steam: 0xffffff,
  rock: 0x8b8f9c, rockDark: 0x62687a, rockLight: 0xb3b8c6,
  soilHumus: 0x4a3a32, soilBrown: 0x7a5a44, soilGravel: 0xa89478, soilAsh: 0x9a948c, soilAshDark: 0x7c7770,
  stone: 0xa9a8a6, stoneLight: 0xc9c8c4, stoneDark: 0x83848a,
  woodDark: 0x5a3d2c, wood: 0x7d5840, woodMid: 0x966a4a, woodLight: 0xc79463, woodPale: 0xdcb98c,
  birch: 0xf0ece2, birchShade: 0xc9c4ba, birchMark: 0x4b4650, bark: 0x6e5648, larch: 0x7a6252,
  fir: 0x2e5e63, firMid: 0x3c7672, firDark: 0x22454f, frosted: 0xdfeef6, snowCap: 0xfbfdff,
  hotel: 0xc8bf6b, hotelLight: 0xdad389, hotelDark: 0xa29a52, hotelShade: 0xb5ad5f,
  hotelWindow: 0x35506e, hotelWindowLit: 0xffd98a, hotelTrim: 0xf0f3ec,
  brownHotel: 0x6f4038, brownHotelDark: 0x53302c, brownHotelTrim: 0xd9c9b4,
  greyWall: 0x9a9da6, greyLight: 0xc2c6ce,
  roofSnow: 0xf7fbff, roofSnowShade: 0xdde9f7,
  glass: 0xa9d3ea, glassDark: 0x46648a,
  gondola: 0x2f5fb8, gondolaLight: 0x4c86e0, gondolaBody: 0xf2f5fa, gondolaRed: 0xd8483a, gondolaYellow: 0xf2c53d,
  steel: 0x8d98aa, steelDark: 0x5d6980, cable: 0x3a4152,
  red: 0xd8432a, redDeep: 0xa92c1e, orange: 0xf08a3c, yellow: 0xf4c63e, pink: 0xf08fa8, mint: 0x7fd0bd,
  pastelYellow: 0xe2d2ae, pastelPink: 0xdcc2b8, pastelBlue: 0xaebfd0, pastelMint: 0xb6c9bc, pastelCream: 0xeae1cd, pastelLilac: 0xc2bbcd,
  trainBody: 0xd9dee6, trainStripe: 0x2c6eb5, trainGreen: 0x3f9e6e, trainRoof: 0x6d7688,
  warmLight: 0xffd27a, warmGlow: 0xffc76a, neon: 0xff7a52,
  skin: 0xf6d6b8, hairDark: 0x3a2f33,
  cowBlack: 0x35302f, cowWhite: 0xf5f1e8, cowPink: 0xf0b8b0,
  fox: 0xe07a3c, foxLight: 0xf7efe0, foxDark: 0x3a2c28,
  flagRed: 0xbb4a3c, flagBlue: 0x4a6f9e, flagYellow: 0xd9b45f, flagGreen: 0x5c8f72, flagOrange: 0xc87a3c, flagWhite: 0xfaf7ef,
  noren: 0xc23a2e, norenText: 0xf7f1e0,
  smoke: 0xf2f4f8,
};

// ---------- seeded rng ----------
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export const rand = rng(20261230);
export function rr(a, b, r = rand) { return a + (b - a) * r(); }
export function pick(arr, r = rand) { return arr[Math.floor(r() * arr.length) % arr.length]; }

// ---------- renderer / scene / camera ----------
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdcecfb, 95, 340);

export const camera = new THREE.PerspectiveCamera(36, 1, 0.08, 620);

export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.65;
controls.zoomSpeed = 0.85;
controls.panSpeed = 0.7;
controls.screenSpacePanning = true;
controls.maxPolarAngle = Math.PI * 0.495;

// ---------- toon materials ----------
function makeGradientMap(levels) {
  const data = new Uint8Array(levels.length * 4);
  for (let i = 0; i < levels.length; i++) {
    const v = Math.round(levels[i] * 255);
    data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, levels.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
export const gradientMap = (() => {
  const ramp = [];
  for (let i = 0; i < 16; i++) { const u = i / 15; ramp.push(0.46 + 0.54 * Math.pow(u, 0.9)); }
  return makeGradientMap(ramp);
})();

const matCache = new Map();
export function T(color, opts) {
  if (color && color.isMaterial) return color;
  const key = color + '|' + (opts ? JSON.stringify(opts, (k, v) => (v && v.isTexture) ? v.uuid : v) : '');
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap }, opts || {}));
    matCache.set(key, m);
  }
  return m;
}
export function basic(color, opts) {
  return new THREE.MeshBasicMaterial(Object.assign({ color }, opts || {}));
}

// ---------- outline (inverted hull, constant screen-space width) ----------
export const outlineUniforms = { uRes: { value: new THREE.Vector2(1024, 768) } };
const hullCache = new Map();
function hullMat(width, color) {
  const key = width + '|' + color;
  let m = hullCache.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uRes: outlineUniforms.uRes,
        uWidth: { value: width },
        uColor: { value: new THREE.Color(color) },
      },
      vertexShader: /* glsl */`
        attribute vec3 onormal;
        uniform float uWidth;
        uniform vec2 uRes;
        void main() {
          vec4 pos = vec4(position, 1.0);
          vec3 n = onormal;
          #ifdef USE_INSTANCING
            pos = instanceMatrix * pos;
            n = mat3(instanceMatrix) * n;
          #endif
          vec4 mvPos = modelViewMatrix * pos;
          vec4 clip = projectionMatrix * mvPos;
          vec3 nv = normalize(normalMatrix * n);
          float w = max(clip.w, 0.001);
          clip.xy += nv.xy * (uWidth * 2.0 / uRes) * w;
          gl_Position = clip;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    hullCache.set(key, m);
  }
  return m;
}

export function ensureSmoothNormals(geo) {
  if (geo.getAttribute('onormal')) return;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const n = pos.count;
  const acc = new Map();
  const keys = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.round(pos.getX(i) * 500) + ',' + Math.round(pos.getY(i) * 500) + ',' + Math.round(pos.getZ(i) * 500);
    keys[i] = k;
    let a = acc.get(k);
    if (!a) { a = [0, 0, 0]; acc.set(k, a); }
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = acc.get(keys[i]);
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  geo.setAttribute('onormal', new THREE.BufferAttribute(out, 3));
}

export const DEFAULT_OUTLINE = 1.6;
export const OUTLINE_SCALE = 0.6;
export function outline(obj, width = DEFAULT_OUTLINE, color = P.ink) {
  if (width === false || width === 0) return obj;
  width *= OUTLINE_SCALE;
  if (Array.isArray(obj)) { obj.forEach((o) => outline(o, width, color)); return obj; }
  if (obj.isInstancedMesh) {
    const hull = new THREE.InstancedMesh(obj.geometry, hullMat(width, color), obj.count);
    hull.instanceMatrix = obj.instanceMatrix;
    hull.castShadow = false; hull.receiveShadow = false;
    obj.parent.add(hull);
    hull.userData.isHull = true;
    return obj;
  }
  ensureSmoothNormals(obj.geometry);
  const hull = new THREE.Mesh(obj.geometry, hullMat(width, color));
  hull.castShadow = false;
  hull.receiveShadow = false;
  hull.renderOrder = -1;
  obj.add(hull);
  return obj;
}

// ---------- mesh helpers ----------
export function add(parent, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const mat = o.mat || (color && color.isMaterial ? color : T(color, o.matOpts));
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) {
    m.scale.set(o.sx === undefined ? 1 : o.sx, o.sy === undefined ? 1 : o.sy, o.sz === undefined ? 1 : o.sz);
  }
  if (o.name) m.name = o.name;
  m.castShadow = o.cast !== undefined ? o.cast : true;
  m.receiveShadow = o.recv !== undefined ? o.recv : true;
  parent.add(m);
  if (o.ol !== undefined && o.ol !== false) outline(m, o.ol === true ? undefined : o.ol, o.olColor);
  return m;
}
export function box(parent, w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  return add(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, o);
}
export function cyl(parent, rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg || 14;
  return add(parent, new THREE.CylinderGeometry(rt, rb, h, seg, 1, o.open || false, o.th0 || 0, o.thLen || Math.PI * 2), color, x, y, z, o);
}
export function sph(parent, r, color, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg || 14;
  return add(parent, new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), color, x, y, z, o);
}
export function cone(parent, r, h, color, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg || 12;
  return add(parent, new THREE.ConeGeometry(r, h, seg, 1, o.open || false, o.th0 || 0, o.thLen || Math.PI * 2), color, x, y, z, o);
}
export function plane(parent, w, h, color, x = 0, y = 0, z = 0, o = {}) {
  return add(parent, new THREE.PlaneGeometry(w, h), color, x, y, z, Object.assign({ cast: false }, o));
}
export function torus(parent, R, r, color, x = 0, y = 0, z = 0, o = {}) {
  return add(parent, new THREE.TorusGeometry(R, r, o.rseg || 8, o.seg || 24, o.arc || Math.PI * 2), color, x, y, z, o);
}
export function lathe(parent, pts, color, x = 0, y = 0, z = 0, o = {}) {
  const geo = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 16);
  return add(parent, geo, color, x, y, z, o);
}

export function group(parent, x = 0, y = 0, z = 0, ry = 0, name) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (name) g.name = name;
  if (parent) parent.add(g);
  return g;
}

// instanced helper: items = [{p:[x,y,z], r:[rx,ry,rz], s:number|[sx,sy,sz]}]
export function instanced(parent, geo, color, items, o = {}) {
  const mat = o.mat || (color && color.isMaterial ? color : T(color, o.matOpts));
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    dummy.position.set(it.p[0], it.p[1], it.p[2]);
    if (it.r) dummy.rotation.set(it.r[0], it.r[1], it.r[2]); else dummy.rotation.set(0, 0, 0);
    if (it.s === undefined) dummy.scale.set(1, 1, 1);
    else if (typeof it.s === 'number') dummy.scale.set(it.s, it.s, it.s);
    else dummy.scale.set(it.s[0], it.s[1], it.s[2]);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = o.cast !== undefined ? o.cast : true;
  im.receiveShadow = o.recv !== undefined ? o.recv : true;
  parent.add(im);
  if (o.ol !== undefined && o.ol !== false) outline(im, o.ol === true ? undefined : o.ol, o.olColor);
  return im;
}

export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (o.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(o.repeat[0], o.repeat[1]);
  }
  if (o.nearest) { tex.magFilter = THREE.NearestFilter; }
  return tex;
}

export function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }

// ---------- animation registry ----------
export const updaters = [];
export function onUpdate(fn) { updaters.push(fn); }

// emissive glow sprite
let glowTex = null;
export function getGlowTex() {
  if (!glowTex) {
    glowTex = canvasTex(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
  }
  return glowTex;
}
export function glow(parent, color, size, x, y, z, opacity = 0.8) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTex(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  parent.add(s);
  return s;
}

// resize
export function resize() {
  const w = window.innerWidth || document.documentElement.clientWidth || 1280;
  const h = window.innerHeight || document.documentElement.clientHeight || 720;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const pr = renderer.getPixelRatio();
  outlineUniforms.uRes.value.set(w * pr, h * pr);
}
