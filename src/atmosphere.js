import * as THREE from 'three';
import { scene, camera, renderer, P, add, plane, group, canvasTex, getGlowTex, rng, onUpdate } from './core.js';
import { terrainH } from './terrain.js';

export const SUN_POS = new THREE.Vector3(-16, 27, -21);

export const atmo = { cloud: 0, sun: null, hemi: null, fill: null, bounce: null, skyMat: null, dust: null, glints: [] };

// 0..1 cloud-shadow amount: a cumulus drifts across the sun once per ~60 s cycle
export function cloudShadowAt(t) {
  const cyc = 60;
  const ph = ((t % cyc) + cyc) % cyc;
  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const pulse = (a, b, c, d) => sm((ph - a) / (b - a)) * (1 - sm((ph - c) / (d - c)));
  return Math.max(0.85 * pulse(14, 18.5, 21.5, 27), 0.45 * pulse(40, 43.5, 45.5, 51));
}

function starTex() {
  return canvasTex(64, 64, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,250,235,0.55)'); g.addColorStop(1, 'rgba(255,246,220,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,250,0.95)';
    ctx.beginPath();
    ctx.moveTo(cx, 2); ctx.quadraticCurveTo(cx + 3.2, cy - 3.2, w - 2, cy); ctx.quadraticCurveTo(cx + 3.2, cy + 3.2, cx, h - 2);
    ctx.quadraticCurveTo(cx - 3.2, cy + 3.2, 2, cy); ctx.quadraticCurveTo(cx - 3.2, cy - 3.2, cx, 2);
    ctx.fill();
  });
}

// fine real-snow speck: small bright dot with a wide soft fade, slightly cool tint at the rim
function snowTex() {
  return canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.86)');
    g.addColorStop(0.55, 'rgba(232,242,255,0.42)');
    g.addColorStop(1, 'rgba(214,232,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// rising steam puffs (onsen / chimneys / pond vents): deterministic loop
export function steam(parent, x, y, z, o = {}) {
  const n = o.n || 5, rise = o.rise || 1.2, size = o.size || 0.5, period = o.period || 4.2, spread = o.spread || 0.22, color = o.color || 0xffffff, op = o.op || 0.5;
  const r = rng(o.seed || Math.round(x * 131 + z * 17 + 7));
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: getGlowTex(), color, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    parent.add(sp);
    const off = i / n + r() * 0.08, ph = r() * 6.28, dx = (r() - 0.5) * spread, dz = (r() - 0.5) * spread, sw = 0.7 + r() * 0.6, sz = 0.8 + r() * 0.5;
    onUpdate((t) => {
      const u = ((t / period + off) % 1 + 1) % 1;
      sp.position.set(x + dx * u * 3 + Math.sin(t * 0.9 * sw + ph) * 0.12 * u, y + u * rise, z + dz * u * 3 + Math.cos(t * 0.7 * sw + ph) * 0.1 * u);
      const k = Math.sin(Math.PI * Math.min(1, u * 1.15));
      const s = size * sz * (0.45 + 1.35 * u);
      sp.scale.set(s, s, 1);
      mat.opacity = op * k * (1 - 0.35 * u);
    });
  }
}

export function buildAtmosphere() {
  const g = group(scene, 0, 0, 0, 0, 'atmosphere');

  // --- winter bluebird sky dome with cel-shaded cumulus ---
  const skyGeo = new THREE.SphereGeometry(240, 40, 22);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      cTop: { value: new THREE.Color(0x2068d4) },
      cMid: { value: new THREE.Color(0x5fa9ef) },
      cHor: { value: new THREE.Color(0xa9d5f9) },
      cSun: { value: new THREE.Color(0xfff6dc) },
      sunDir: { value: SUN_POS.clone().normalize() },
      uTime: { value: 0 },
      uCloud: { value: 0 },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 cTop, cMid, cHor, cSun, sunDir;
      uniform float uTime, uCloud;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }
      float cumulus(vec3 d) {
        vec2 p = d.xz / (max(d.y, 0.0) + 0.18);
        p = p * 0.62 + vec2(uTime * 0.0075, 0.0);
        float base = fbm(p * 1.15 + vec2(0.0, fbm(p * 0.72 + 3.1) * 0.9));
        float puff = fbm(p * 2.7 + vec2(4.0, -uTime * 0.004));
        return base * 0.74 + puff * 0.26;
      }
      float cirrus(vec3 d) {
        vec2 p = d.xz / (d.y + 0.22);
        p = p * vec2(0.36, 0.86) + vec2(uTime * 0.012, 0.0);
        return fbm(vec2(p.x * 0.4, p.y * 2.2) + 5.0 + fbm(p * 0.9) * 0.8);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(cHor, cMid, smoothstep(-0.02, 0.20, h));
        col = mix(col, cTop, smoothstep(0.16, 0.70, h));
        if (h < 0.0) col = mix(col, cHor * 0.94, smoothstep(0.0, -0.3, h));
        // high thin cirrus streaks
        if (h > 0.05) {
          float ci = cirrus(d);
          float cm = smoothstep(0.56, 0.64, ci) * smoothstep(0.05, 0.25, h) * (1.0 - smoothstep(0.55, 0.9, h));
          col = mix(col, vec3(1.0, 0.995, 0.98), cm * 0.42);
        }
        // cel-shaded cumulus with a flat lit top and blue-shadowed belly
        if (h > 0.02) {
          float c = cumulus(d);
          float body = smoothstep(0.515, 0.545, c);
          vec3 d2 = normalize(d + vec3(0.0, 0.16, 0.0));
          float cUp = cumulus(d2);
          float lit = smoothstep(0.50, 0.56, cUp + 0.05);
          vec3 cShade = mix(vec3(0.74, 0.84, 0.97), vec3(0.82, 0.90, 0.99), smoothstep(0.5, 0.9, h));
          vec3 cLit = vec3(1.0, 0.995, 0.98);
          vec3 cc = mix(cShade, cLit, lit);
          float band = smoothstep(0.02, 0.10, h) * (1.0 - smoothstep(0.62, 0.92, h));
          col = mix(col, cc, body * band);
        }
        col = mix(col, col * vec3(0.84, 0.89, 0.99), uCloud * 0.4);
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += cSun * (pow(s, 26.0) * 0.32 + pow(s, 200.0) * 0.8) * (1.0 - 0.75 * uCloud);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  g.add(sky);
  atmo.skyMat = skyMat;

  // --- lights ---
  const hemi = new THREE.HemisphereLight(0xbcd8ff, 0xe4edfb, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d4, 2.3);
  sun.position.copy(SUN_POS);
  sun.target.position.set(0.5, 0, 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -27; sc.right = 27; sc.top = 27; sc.bottom = -27;
  sc.near = 2; sc.far = 100;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0x9fb9ff, 0.62);
  fill.position.set(-18, 13, 24);
  fill.target.position.set(0, 2, 0);
  scene.add(fill); scene.add(fill.target);

  const bounce = new THREE.DirectionalLight(0xd6e6ff, 0.32);
  bounce.position.set(4, -6, 12);
  bounce.target.position.set(0, 3, 0);
  scene.add(bounce); scene.add(bounce.target);
  atmo.sun = sun; atmo.hemi = hemi; atmo.fill = fill; atmo.bounce = bounce;

  // --- snow glitter sparkles on the snowfield and slopes ---
  {
    const st = starTex();
    const defs = [
      [-10.5, 3.2, 0.4, 0.42], [-7.2, 4.1, 0.4, 0.34], [6.7, 10.4, 0.3, 0.36], [12.9, 4.2, 0.42, 0.32],
      [-2.9, 6.3, 0.38, 0.34], [4.3, 2.6, 0.4, 0.3], [-12.9, 4.9, 0.4, 0.3], [8.9, 11.0, 0.36, 0.3],
      [-4.1, -8.9, 0, 0.5], [2.9, -10.3, 0, 0.52], [7.6, -7.2, 0, 0.46], [-9.3, -8.1, 0, 0.46], [-0.1, -5.2, 0, 0.4], [4.6, -5.0, 0, 0.4],
    ];
    defs.forEach(([x, z, y0, size], i) => {
      const y = y0 || terrainH(x, z) + 0.25;
      const mat = new THREE.SpriteMaterial({ map: st, color: 0xffffff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z);
      sp.scale.set(size, size, 1);
      sp.renderOrder = 8;
      g.add(sp);
      atmo.glints.push({ sp, mat, base: size, ph: i * 1.31, spd: 0.8 + (i % 4) * 0.27 });
    });
  }

  // --- snowfall: many fine flakes, depth-scaled to real size, with a small screen-space floor so distant snow still reads ---
  {
    const r = rng(808);
    const N = 2400;
    const base = new Float32Array(N * 3), spd = new Float32Array(N * 2), pos = new Float32Array(N * 3);
    const aS = new Float32Array(N), aPh = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      base[i * 3] = r() * 34; base[i * 3 + 1] = r() * 20; base[i * 3 + 2] = r() * 34;
      spd[i * 2] = 0.7 + r() * 0.95; spd[i * 2 + 1] = r() * 6.28;
      aS[i] = 0.3 + Math.pow(r(), 2.4) * 1.1; aPh[i] = r() * 6.28;
      pos[i * 3] = base[i * 3] - 17; pos[i * 3 + 1] = base[i * 3 + 1]; pos[i * 3 + 2] = base[i * 3 + 2] - 17;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
    geo.setAttribute('aPh', new THREE.BufferAttribute(aPh, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uMap: { value: snowTex() },
        uTime: { value: 0 },
        uScale: { value: 900 },
        uSize: { value: 0.15 },
        uMinPx: { value: 1.3 },
        uMaxPx: { value: 7.5 },
        uOpacity: { value: 0.82 },
      },
      vertexShader: /* glsl */`
        attribute float aS, aPh;
        uniform float uTime, uScale, uSize, uMinPx, uMaxPx;
        varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(0.5, -mv.z);
          gl_PointSize = clamp(uSize * aS * uScale / dist, uMinPx, uMaxPx);
          vA = 0.8 + 0.2 * sin(uTime * 2.2 + aPh);
          vA *= smoothstep(0.9, 3.2, dist);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap;
        uniform float uOpacity;
        varying float vA;
        void main() {
          vec4 c = texture2D(uMap, gl_PointCoord);
          float a = c.a * uOpacity * vA;
          if (a < 0.02) discard;
          gl_FragColor = vec4(c.rgb, a);
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 7;
    g.add(pts);
    atmo.dust = { geo, base, ph: spd, mat, n: N };
  }

  onUpdate((t) => {
    const cloud = cloudShadowAt(t);
    atmo.cloud = cloud;
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uCloud.value = cloud;
    sun.intensity = 2.3 * (1 - 0.46 * cloud);
    hemi.intensity = 0.95 * (1 - 0.14 * cloud);
    fill.intensity = 0.62 * (1 + 0.28 * cloud);
    bounce.intensity = 0.32 * (1 - 0.25 * cloud);
    for (const gl of atmo.glints) {
      const k = Math.pow(0.5 + 0.5 * Math.sin(t * gl.spd + gl.ph), 3);
      const s = gl.base * (0.42 + 0.95 * k);
      gl.sp.scale.set(s, s, 1);
      gl.mat.opacity = (0.18 + 0.74 * k) * (1 - 0.6 * cloud);
    }
    if (atmo.dust) {
      const { geo, base, ph, mat, n } = atmo.dust;
      const p = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const sp = ph[i * 2], ps = ph[i * 2 + 1];
        p[i * 3] = ((base[i * 3] + t * 0.42 + Math.sin(t * 0.6 + ps) * 0.35) % 34) - 17;
        p[i * 3 + 1] = ((base[i * 3 + 1] - t * sp) % 20 + 20) % 20;
        p[i * 3 + 2] = ((base[i * 3 + 2] + t * 0.2 + Math.cos(t * 0.5 + ps) * 0.3) % 34) - 17;
      }
      geo.attributes.position.needsUpdate = true;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
      mat.uniforms.uOpacity.value = 0.82 * (1 - 0.28 * cloud);
    }
  });

  return { g, sky, sun, hemi, fill };
}
