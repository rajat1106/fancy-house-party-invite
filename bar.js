/* =====================================================================================
   The bar, in real 3D (Three.js). Bottles and glasses are lathe-turned models with glassy
   materials, studio reflections, warm light that follows the chosen bottle, a smoky haze
   behind everything and a mirror-polished bar top.

   The choreography works in screen pixels (x right, y down), the same as the page layout.
   The camera is set up so the z = 0 plane maps 1:1 onto CSS pixels, so a pose in pixels is
   a position in the 3D world (with y flipped).
   ===================================================================================== */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Reflector } from "three/addons/objects/Reflector.js";

const BAR = window.BAR, root = document.documentElement;
const reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const colEl = document.getElementById("col"), spaceEl = document.querySelector(".stage-space");
const canvas = document.getElementById("scene");
const SPIRITS = ["whiskey", "rum", "gin", "vodka"];
const MIXER_KEYS = ["cola", "lime", "orange", "mango", "grape", "tonic", "soda", "ginger"];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (err) { root.classList.add("no-3d"); throw err; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
canvas.addEventListener("webglcontextlost", () => root.classList.add("no-3d"));

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const camera = new THREE.PerspectiveCamera(30, 1, 10, 10000);

/* ---------- colours ---------- */
const LIQ = {
  whiskey: [205, 118, 36, .86], rum: [112, 44, 12, .92], gin: [226, 242, 244, .2], vodka: [238, 242, 246, .16],
  cola: [48, 16, 6, .95], lime: [214, 236, 168, .38], orange: [242, 122, 22, .9], mango: [246, 176, 32, .93], grape: [98, 30, 132, .88],
  tonic: [226, 236, 246, .24], soda: [236, 241, 246, .18], ginger: [218, 160, 72, .62]
};
const MIXER_HEX = { cola: "#3a1608", lime: "#9fc36a", orange: "#ef7413", mango: "#f2ae1c", grape: "#5d2a86", tonic: "#dfeaf2", soda: "#eef1f3", ginger: "#d39a3e" };
const FIZZY = { cola: 1, lime: 1, orange: 1, grape: 1, tonic: 1, soda: 1, ginger: 1 };
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
const col3 = (c) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);

/* ---------- the haze: drawn at a third of the resolution (it's soft anyway), then shown behind everything ---------- */
const hazeRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
const hazeScene = new THREE.Scene();
const hazeGen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uG0: { value: new THREE.Vector4(0, 0, 100, 100) }, uG0s: { value: 0 },
    uG1: { value: new THREE.Vector4(0, 0, 100, 100) }, uG1s: { value: 0 },
    uSpook: { value: 0 }, uMoon: { value: new THREE.Vector3(0, 0, 40) }, uFlash: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }",
  fragmentShader: `
    uniform vec2 uRes; uniform float uTime; uniform vec4 uG0; uniform float uG0s; uniform vec4 uG1; uniform float uG1s; varying vec2 vUv;
    uniform float uSpook; uniform vec3 uMoon; uniform float uFlash;
    float hash(vec2 p){ p = fract(p * vec2(127.13, 311.71)); p += dot(p, p + 23.17); return fract(p.x * p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.07 + vec2(3.1, 7.7); a *= 0.5; } return v; }
    void main(){
      vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
      vec2 uv = px / uRes; vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y) * 2.4; float t = uTime;
      vec2 q = vec2(fbm(p + vec2(0.0, 0.05 * t)), fbm(p + vec2(4.3, 2.1) + vec2(-0.03 * t, 0.04 * t)));
      float n = fbm(p + 1.7 * q + vec2(0.015 * t, 0.05 * t));
      float smoke = smoothstep(0.4, 0.95, n);
      float b = clamp((fbm(p * 0.35 + q * 0.6) - 0.5) * 3.0 + 0.5 + (uv.x - uv.y) * 0.5, 0.0, 1.0);
      vec3 tint = mix(vec3(0.16, 0.5, 0.95), vec3(0.12, 0.9, 0.62), smoothstep(0.0, 1.0, b));
      vec3 base = vec3(0.002, 0.006 + 0.005 * (1.0 - uv.y), 0.007 + 0.006 * (1.0 - uv.y));
      float g0 = exp(-pow((px.x - uG0.x) / uG0.z, 2.0) - pow((px.y - uG0.y) / uG0.w, 2.0));
      float g1 = exp(-pow((px.x - uG1.x) / uG1.z, 2.0) - pow((px.y - uG1.y) / uG1.w, 2.0));
      float hz = exp(-pow((uv.y - 0.42) / 0.6, 2.0));
      // spooky: purple and graveyard-green smoke, pumpkin-orange light
      tint = mix(tint, mix(vec3(0.42, 0.12, 0.7), vec3(0.3, 0.85, 0.25), smoothstep(0.2, 1.0, b)), uSpook);
      base = mix(base, vec3(0.006 + 0.005 * (1.0 - uv.y), 0.002, 0.01 + 0.008 * (1.0 - uv.y)), uSpook);
      vec3 glow = mix(vec3(1.0, 0.8, 0.55), vec3(1.0, 0.42, 0.08), uSpook);
      vec3 c = base + tint * (0.022 * hz + 0.04 * smoke * hz + 0.07 * smoke * (g0 + g1)) + glow * (g0 * uG0s + g1 * uG1s) * 0.55;
      // a moon, half hidden by the smoke, with a little texture and a halo
      float md = length(px - uMoon.xy);
      float moon = smoothstep(uMoon.z, uMoon.z - 2.0, md) * (0.9 - 0.55 * smoke) * (0.82 + 0.18 * noise(px / uMoon.z * 2.5));
      float halo = exp(-pow(md / (uMoon.z * 3.2), 2.0));
      c += uSpook * (vec3(0.95, 0.9, 0.78) * moon * 0.85 + vec3(0.45, 0.4, 0.7) * halo * 0.1);
      c += uFlash * vec3(0.5, 0.48, 0.72) * (0.25 + smoke);
      gl_FragColor = vec4(c, 1.0);
    }`
}));
hazeGen.frustumCulled = false; hazeScene.add(hazeGen);
const haze = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { tHaze: { value: hazeRT.texture } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }",
  fragmentShader: `uniform sampler2D tHaze; varying vec2 vUv;
    void main(){ gl_FragColor = vec4(texture2D(tHaze, vUv).rgb, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));
haze.frustumCulled = false; haze.renderOrder = -1000;
scene.add(haze);

/* ---------- light ---------- */
const hemi = new THREE.HemisphereLight(0x9fd8d0, 0x0a0806, 0.35); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff2e0, 1.6); key.position.set(-0.8, 1.2, 1.6); scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0x8fe0d4, 1.1); rim.position.set(1.4, 0.6, -1.2); scene.add(rim); scene.add(rim.target);
const warm = new THREE.PointLight(0xffc98a, 0, 0, 0); scene.add(warm);       // sits behind the chosen bottle
const pool = new THREE.PointLight(0xffd9a8, 0, 0, 0); scene.add(pool);       // and a pool behind the glass

/* ---------- the bar top: a dark mirror ---------- */
const barGroup = new THREE.Group(); scene.add(barGroup);
let mirror = null;
const barDim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x020606, transparent: true, opacity: 0.6, depthWrite: false }));
barDim.rotation.x = -Math.PI / 2; barDim.renderOrder = -10; barGroup.add(barDim);
const barFront = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x030809, roughness: 0.55, metalness: 0.2 }));
barGroup.add(barFront);
const barEdge = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x9fbdb8, roughness: 0.25, metalness: 0.8, emissive: 0x0d1a18 }));
barGroup.add(barEdge);
function buildMirror(w, h, depth) {
  if (mirror) { barGroup.remove(mirror); mirror.getRenderTarget().dispose(); mirror.geometry.dispose(); }
  const pr = renderer.getPixelRatio();
  mirror = new Reflector(new THREE.PlaneGeometry(w, depth), { textureWidth: Math.round(window.innerWidth * pr * 0.5), textureHeight: Math.round(window.innerHeight * pr * 0.5), color: 0x5a6a68, clipBias: 0.003, multisample: 0 });
  mirror.rotation.x = -Math.PI / 2; mirror.renderOrder = -20;
  const before = mirror.onBeforeRender;
  mirror.onBeforeRender = function (...a) { barDim.visible = false; before.apply(this, a); barDim.visible = true; };
  barGroup.add(mirror);
}

/* ---------- the bottles, as models ---------- */
// Units: a featured bottle is about 1 tall. Origin at the middle of the base, y up.
const BOTTLES = {
  whiskey: { h: 1.0, w: .34, sy: .6, ny: .76, nw: .1, k1: .3, k2: .05, r: .03, segs: 4, cap: .11, capC: "#1b1410", capMetal: .1, band: "#c9a063", glass: [150, 110, 60], glassA: .28, rough: .04, liq: LIQ.whiskey, fill: .8,
    label: { y0: .14, y1: .44, bg: "#0e0b08", fg: "#e3c48a", edge: "#c9a063", top: "RESERVE", big: "23", sub: "YEARS IN THE MAKING" } },
  rum: { h: .92, w: .39, sy: .46, ny: .68, nw: .11, k1: .7, k2: .45, r: .06, segs: 48, cap: .09, capC: "#6a1d12", capMetal: 0, band: "#3b0f09", glass: [70, 40, 20], glassA: .38, rough: .05, liq: LIQ.rum, fill: .82,
    label: { y0: .12, y1: .38, bg: "#eadcbc", fg: "#3a1a0c", edge: "#8a5a2a", top: "RAJAT BAY", big: "Dark", sub: "RUM · AGED BADLY" } },
  gin: { h: 1.02, w: .32, sy: .66, ny: .78, nw: .12, k1: .2, k2: .02, r: .015, segs: 6, cap: .09, capC: "#b87745", capMetal: .9, band: "#7a4a26", glass: [150, 215, 210], glassA: .2, rough: .03, liq: LIQ.gin, fill: .78,
    label: { y0: .2, y1: .5, bg: "#123c3d", fg: "#e8f1ee", edge: "#5ea9a2", top: "LEIDEN", big: "Dry Gin", sub: "DISTILLED AT 22" } },
  vodka: { h: 1.1, w: .27, sy: .55, ny: .86, nw: .09, k1: .85, k2: .55, r: .02, segs: 48, cap: .1, capC: "#cfd6da", capMetal: 1, band: "#8f9aa0", glass: [225, 232, 236], glassA: .34, rough: .32, liq: LIQ.vodka, fill: .82,
    label: { y0: .16, y1: .4, bg: "#f2f5f7", fg: "#16202a", edge: "#9fb0bc", top: "VODKA", big: "No. 23", sub: "NO REGRETS (YET)" } },
  soft: { h: .78, w: .38, sy: .44, ny: .64, nw: .2, k1: .75, k2: .5, r: .08, segs: 48, cap: 0, glass: [200, 225, 230], glassA: .2, rough: .03, liq: [205, 232, 240, .3], fill: .62, open: true, lemon: true },
  mixer: { h: .62, w: .17, sy: .3, ny: .5, nw: .07, k1: .6, k2: .25, r: .02, segs: 32, cap: .035, capC: "#b8b8b8", capMetal: .9, glass: [200, 225, 210], glassA: .24, rough: .03, liq: LIQ.cola, fill: .85, crown: true }
};

// The bottle's silhouette as (radius, height) pairs for a lathe; `inset` shrinks it for the liquid inside.
function profile(B, inset = 0) {
  const R = B.w / 2 - inset, n = Math.max(.012, B.nw / 2 - inset), r = Math.max(.006, B.r - inset * .5), d = B.ny - B.sy, y0 = inset ? inset * 1.6 : 0;
  const pts = [new THREE.Vector2(0, y0)];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(R - r + Math.cos(a) * r, y0 + r + Math.sin(a) * r)); }
  pts.push(new THREE.Vector2(R, B.sy));
  const bz = (p0, p1, p2, p3, t) => { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; };
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector2(bz(R, R, n + (R - n) * B.k2, n, t), bz(B.sy, B.sy + d * B.k1, B.ny - d * .02, B.ny, t)));
  }
  if (inset) { pts.push(new THREE.Vector2(n, B.h - .05)); pts.push(new THREE.Vector2(0, B.h - .05)); }
  else if (B.open) { pts.push(new THREE.Vector2(n, B.h)); pts.push(new THREE.Vector2(n + .015, B.h + .006)); pts.push(new THREE.Vector2(n - .004, B.h + .006)); }
  else { pts.push(new THREE.Vector2(n, B.h - .04)); pts.push(new THREE.Vector2(n + .012, B.h - .035)); pts.push(new THREE.Vector2(n + .012, B.h)); pts.push(new THREE.Vector2(0, B.h)); }
  // faceted bottles: push the corners out so the flat faces sit where a round bottle's sides would
  const f = B.segs <= 8 ? 1 / Math.cos(Math.PI / B.segs) : 1;
  pts.forEach((p) => { p.x *= f; });
  return pts;
}
function lathe(points, segs) {
  const g = new THREE.LatheGeometry(points, segs, segs <= 8 ? Math.PI / segs : 0);
  g.computeVertexNormals();
  return g;
}
function glassMaterial(tint, opacity, rough, faceted) {
  return new THREE.MeshPhysicalMaterial({
    color: col3(tint), roughness: rough, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
    clearcoat: 1, clearcoatRoughness: .04, specularIntensity: 1, envMapIntensity: 2.6, flatShading: !!faceted
  });
}
function liquidMaterial(c, plane) {
  const m = new THREE.MeshPhysicalMaterial({
    color: col3(c), roughness: .3, metalness: 0, transparent: true, opacity: c[3], depthWrite: false, side: THREE.DoubleSide,
    clippingPlanes: [plane], envMapIntensity: .12, specularIntensity: .25, emissive: col3(c), emissiveIntensity: .22
  });
  return m;
}
function paintLabel(cv, L) {
  const g = cv.getContext("2d"), w = cv.width, h = cv.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = L.bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = L.edge; g.lineWidth = w * .012; g.strokeRect(w * .035, w * .035, w - w * .07, h - w * .07);
  g.fillStyle = L.fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `500 ${Math.round(h * .12)}px Jost, sans-serif`; g.fillText(L.top, w / 2, h * .2, w * .82);
  g.font = `italic 500 ${Math.round(h * .32)}px 'Bodoni Moda', Georgia, serif`; g.fillText(L.big, w / 2, h * .52, w * .86);
  g.font = `400 ${Math.round(h * .075)}px Jost, sans-serif`; g.fillText(L.sub, w / 2, h * .82, w * .88);
}
const labelTextures = [];

// one actor = one group in the scene, plus the materials it fades
function makeBottle(def) {
  const B = BOTTLES[def], group = new THREE.Group(), mats = [], faceted = B.segs <= 8;
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const glassM = glassMaterial(B.glass, B.glassA, B.rough, faceted);
  const body = new THREE.Mesh(lathe(profile(B), B.segs), glassM); body.renderOrder = 4; group.add(body); mats.push([glassM, B.glassA]);
  const liqM = liquidMaterial(B.liq, plane);
  const liquid = new THREE.Mesh(lathe(profile(B, .014), B.segs), liqM); liquid.renderOrder = 1; group.add(liquid); mats.push([liqM, B.liq[3]]);
  const parts = { def, group, mats, plane, liqM, glassM, body, liquid };
  if (B.label) {
    const L = B.label, hh = L.y1 - L.y0, cv = document.createElement("canvas");
    let geo, lw;
    if (faceted) {
      lw = B.w * Math.tan(Math.PI / B.segs) * (B.segs === 4 ? .9 : 1.15);
      geo = new THREE.PlaneGeometry(lw, hh); geo.translate(0, (L.y0 + L.y1) / 2, B.w / 2 + .003);
    } else {
      const arc = 1.7; lw = B.w / 2 * arc;
      geo = new THREE.CylinderGeometry(B.w / 2 + .004, B.w / 2 + .004, hh, 32, 1, true, -arc / 2, arc); geo.translate(0, (L.y0 + L.y1) / 2, 0);
    }
    cv.width = 512; cv.height = Math.round(512 * hh / lw);
    paintLabel(cv, L);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    labelTextures.push({ cv, L, tex });
    const lm = new THREE.MeshStandardMaterial({ map: tex, roughness: .5, metalness: 0, transparent: true, opacity: 1, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: .6 });
    const label = new THREE.Mesh(geo, lm); label.renderOrder = 5; group.add(label); mats.push([lm, 1]);
  }
  if (B.cap) {
    const cr = B.nw / 2 + (B.crown ? .012 : .018);
    const cm = new THREE.MeshStandardMaterial({ color: B.capC, roughness: B.capMetal > .5 ? .28 : .5, metalness: B.capMetal, transparent: true, opacity: 1 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(cr * (B.crown ? 1 : .96), cr, B.cap, 36), cm);
    cap.position.y = B.h - B.cap / 2 + .006; cap.renderOrder = 5; group.add(cap); mats.push([cm, 1]);
    parts.capM = cm;
    if (!B.crown) {
      const bm = new THREE.MeshStandardMaterial({ color: B.band, roughness: .35, metalness: .6, transparent: true, opacity: 1 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(cr + .003, cr + .003, .014, 36), bm);
      band.position.y = B.h - B.cap + .02; band.renderOrder = 5; group.add(band); mats.push([bm, 1]);
    }
  }
  if (def === "mixer") {
    const bm = new THREE.MeshStandardMaterial({ color: "#cccccc", roughness: .5, transparent: true, opacity: 1 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(B.w / 2 + .004, B.w / 2 + .004, .09, 32, 1, true), bm);
    band.position.y = .175; band.renderOrder = 5; group.add(band); mats.push([bm, 1]); parts.bandM = bm;
  }
  if (B.lemon) {
    const lm = new THREE.MeshStandardMaterial({ color: "#f0d850", roughness: .5, emissive: "#3a2a00", transparent: true, opacity: .95 });
    const lemon = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .012, 24), lm);
    lemon.rotation.x = Math.PI / 2 - .3; lemon.position.set(.03, B.sy * B.fill - .06, .02); lemon.renderOrder = 2; group.add(lemon); mats.push([lm, .95]);
  }
  scene.add(group);
  return parts;
}

/* ---------- the glasses, as models ---------- */
const GLASSES = {
  hb: { H: .56, wb: .22, wt: .25, base: .04, wall: .008, spiritLevel: .3, full: .88 },
  rk: { H: .3, wb: .31, wt: .34, base: .055, wall: .01, spiritLevel: .42, full: .42, rocksLevel: .5 }
};
const innerHalf = (G, y) => { const t = (y - G.base) / (G.H - G.base); return (G.wb + (G.wt - G.wb) * t) / 2 - G.wall; };
const iceGeo = new RoundedBoxGeometry(1, 1, 1, 3, .18);
const bubbleGeo = new THREE.SphereGeometry(1, 8, 6);
function makeGlassVariant(type) {
  const G = GLASSES[type], group = new THREE.Group(), mats = [];
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const V = (x, y) => new THREE.Vector2(x, y);
  const outer = [V(0, 0), V(G.wb / 2 - .012, 0), V(G.wb / 2, .012), V(G.wt / 2, G.H - .003), V(G.wt / 2 - G.wall / 2, G.H + .002), V(G.wt / 2 - G.wall, G.H - .003),
    V(innerHalf(G, G.base) + .004, G.base + .006), V(innerHalf(G, G.base) - .01, G.base), V(0, G.base)];
  const gm = glassMaterial([205, 232, 228], .07, .0, false); gm.envMapIntensity = 1.0; gm.clearcoat = .4;
  const glass = new THREE.Mesh(lathe(outer, 56), gm); glass.renderOrder = 4; group.add(glass); mats.push([gm, .09]);
  const inner = [V(0, G.base + .002), V(innerHalf(G, G.base) - .003, G.base + .002), V(innerHalf(G, G.H) - .004, G.H - .008), V(0, G.H - .008)];
  const lm = liquidMaterial([200, 120, 40, .9], plane);
  const liquid = new THREE.Mesh(lathe(inner, 48), lm); liquid.renderOrder = 1; group.add(liquid); mats.push([lm, .9]);
  const im = new THREE.MeshPhysicalMaterial({ color: 0xe8f6fa, roughness: .08, transparent: true, opacity: .32, depthWrite: false, clearcoat: 1, envMapIntensity: 1.6 });
  const ice = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(iceGeo, im); m.renderOrder = 3; m.visible = false; group.add(m); ice.push(m); }
  mats.push([im, .32]);
  const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false, clippingPlanes: [plane] });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bm, 18); bubbles.renderOrder = 2; bubbles.visible = false; group.add(bubbles); mats.push([bm, .55]);
  group.visible = false; scene.add(group);
  return { type, group, mats, plane, liqM: lm, liquid, ice, bubbles };
}

/* ---------- the pour stream, splashes, the clink glint, soft shadows ---------- */
const streamMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .1, transparent: true, opacity: .8, depthWrite: false, envMapIntensity: 1.5, emissiveIntensity: .25 });
const streamMesh = new THREE.Mesh(new THREE.BufferGeometry(), streamMat); streamMesh.renderOrder = 6; streamMesh.frustumCulled = false; scene.add(streamMesh);
const dropMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false });
const drops = new THREE.InstancedMesh(bubbleGeo, dropMat, 40); drops.renderOrder = 6; drops.frustumCulled = false; drops.count = 0; scene.add(drops);
function starTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, "rgba(255,250,235,1)"); rg.addColorStop(.12, "rgba(255,235,190,.6)"); rg.addColorStop(.4, "rgba(255,220,160,.12)"); rg.addColorStop(1, "rgba(255,220,160,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  const line = (x0, y0, x1, y1, w) => { const lg = g.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, "rgba(255,250,235,0)"); lg.addColorStop(.5, "rgba(255,250,235,1)"); lg.addColorStop(1, "rgba(255,250,235,0)"); g.strokeStyle = lg; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  line(0, 128, 256, 128, 3); line(128, 40, 128, 216, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glintSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), blending: THREE.AdditiveBlending, transparent: true, depthTest: false, opacity: 0 }));
glintSprite.renderOrder = 50; scene.add(glintSprite);
function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, "rgba(0,0,0,.85)"); rg.addColorStop(.5, "rgba(0,0,0,.35)"); rg.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
const shadowTex = shadowTexture();
function makeShadow() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -5; scene.add(m); return m;
}

/* ---------- the cast ---------- */
function actor(kind, def) { return { kind, def, x: 0, y: 0, rot: 0, s: 1, alpha: 0, visible: false, fill: 0, anchor: null, moving: false, shadow: makeShadow() }; }
const bottles = {};
SPIRITS.concat(["soft"]).forEach((k) => { const b = actor("bottle", k); b.fill = BOTTLES[k].fill; b.m = makeBottle(k); bottles[k] = b; });
const mixerB = actor("bottle", "mixer"); mixerB.m = makeBottle("mixer");
const glass = actor("glass"), glass2 = actor("glass");
[glass, glass2].forEach((gl) => { gl.type = "hb"; gl.ice = []; gl.color = null; gl.fizz = false; gl.v = { hb: makeGlassVariant("hb"), rk: makeGlassVariant("rk") }; });
const stream = { on: 0, from: null, color: [255, 255, 255, .3], drops: [] };
const glint = { on: false, x: 0, y: 0, i: 0 };

/* ---------- layout ---------- */
let W = 1, H = 1, R = { x0: 0, x1: 1, y0: 0, y1: 1, w: 1, h: 1, cx: .5 }, K = 300, BASE = 0, wide = false;
function layout() {
  W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
  renderer.setSize(W, H, false);
  hazeGen.material.uniforms.uRes.value.set(W, H);
  hazeRT.setSize(Math.max(64, Math.round(W / 3)), Math.max(64, Math.round(H / 3)));
  wide = W >= 900 || (W >= 700 && W > H);
  const cr = colEl.getBoundingClientRect();
  if (wide) R = { x0: Math.max(cr.right + 40, W * .4), x1: W - 30, y0: 36, y1: H - 24 };
  else { const sh = spaceEl ? spaceEl.getBoundingClientRect().height : H * .6; R = { x0: 14, x1: W - 14, y0: 14, y1: sh }; }
  R.w = R.x1 - R.x0; R.h = R.y1 - R.y0; R.cx = (R.x0 + R.x1) / 2;
  BASE = R.y0 + R.h * (wide ? .8 : .84);
  K = Math.min((BASE - R.y0) * .74, R.w / (wide ? 2.45 : 2.6));

  // a camera whose z = 0 plane lines up with CSS pixels, looking from a little above the bottles
  const ex = R.cx, ey = R.y0 + R.h * (wide ? .1 : .02);
  const D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.aspect = W / H; camera.position.set(ex, -ey, D); camera.lookAt(ex, -ey, 0);
  camera.near = D * .2; camera.far = D * 4;
  camera.setViewOffset(W, H, W / 2 - ex, H / 2 - ey, W, H);
  camera.updateProjectionMatrix();

  // the bar: a mirror top running back into the room, a dark front, a bright edge
  const bw = W * 4, depth = 1.5 * K, front = .55 * K;
  buildMirror(bw, depth, depth);
  mirror.position.set(R.cx, -BASE - .5, front - depth / 2);
  barDim.scale.set(bw, depth, 1); barDim.position.set(R.cx, -BASE - .2, front - depth / 2);
  barFront.scale.set(bw, 4000, 20); barFront.position.set(R.cx, -BASE - 2000 - 1, front + 10);
  barEdge.scale.set(bw, 1.6, 3); barEdge.position.set(R.cx, -BASE - .8, front + 1);
  key.target.position.set(R.cx, -BASE, 0); key.position.set(R.cx - 600, -BASE + 900, 1200);
  rim.target.position.set(R.cx, -BASE, 0); rim.position.set(R.cx + 900, -BASE + 400, -900);
  lantern.distance = 1.4 * K;
}
const lineupX = (i) => R.x0 + R.w * (.14 + .24 * i);
const lineupS = () => wide ? .74 : .72;
const glassX = () => R.x0 + R.w * (wide ? .33 : .3);
const asideX = () => R.x0 + R.w * (wide ? .76 : .79);
const stand = (x, s) => ({ x, y: BASE, rot: 0, s: s || 1 });
const rimY = (gl) => gl.y - GLASSES[gl.type].H * K * gl.s;
function surfaceY(gl) { const G = GLASSES[gl.type]; return gl.y - (G.base + (G.H - G.base) * gl.fill) * K * gl.s; }
// where a bottle's base must be so its mouth sits just above the glass at the given tilt
function pourPose(def, rot) {
  const B = BOTTLES[def], tx = glass.x + .035 * K, ty = rimY(glass) - .2 * K;
  return { x: tx - B.h * Math.sin(rot) * K, y: ty + B.h * Math.cos(rot) * K, rot, s: 1 };
}
function mouthOf(b) { const h = BOTTLES[b.def].h * K * b.s; return [b.x + h * Math.sin(b.rot), b.y - h * Math.cos(b.rot)]; }

/* ---------- tweens: cancelled together whenever the order changes ---------- */
let gen = 0; const tweens = [];
const ease = { lin: (p) => p, io: (p) => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, out: (p) => 1 - Math.pow(1 - p, 3),
  in: (p) => p * p * p, sine: (p) => -(Math.cos(Math.PI * p) - 1) / 2 };
function tween(ms, fn, e = ease.io) {
  const my = gen;
  return new Promise((res) => { if (reduce || ms <= 0) { fn(1); res(true); return; } tweens.push({ t0: -1, ms, fn, e, res, gen: my }); });
}
const wait = (ms) => tween(ms, () => {}, ease.lin);
function stepTweens(now) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    if (tw.gen !== gen) { tweens.splice(i, 1); tw.res(false); continue; }
    if (tw.t0 < 0) tw.t0 = now;
    const p = Math.min(1, (now - tw.t0) / tw.ms); tw.fn(tw.e(p));
    if (p >= 1) { tweens.splice(i, 1); tw.res(true); }
  }
}
function moveTo(a, poseFn, ms, e = ease.io, extra) {
  const from = { x: a.x, y: a.y, rot: a.rot, s: a.s }; a.anchor = poseFn; a.moving = true;
  return tween(ms, (p) => { const to = poseFn(); a.x = from.x + (to.x - from.x) * p; a.y = from.y + (to.y - from.y) * p; a.rot = from.rot + ((to.rot || 0) - from.rot) * p; a.s = from.s + ((to.s || 1) - from.s) * p; if (extra) extra(p); }, e)
    .then((ok) => { a.moving = false; return ok; });
}
function fade(a, to, ms) { const a0 = a.alpha; return tween(ms, (p) => { a.alpha = a0 + (to - a0) * p; }); }
function place(a, poseFn) { a.anchor = poseFn; const p = poseFn(); a.x = p.x; a.y = p.y; a.rot = p.rot || 0; a.s = p.s || 1; }

/* ---------- what the order looks like ---------- */
function desired() {
  const st = BAR.state, s = st.spirit, v = st.serve;
  const spirit = SPIRITS.includes(s) ? s : null, mixer = MIXER_KEYS.includes(v) ? v : null;
  const ready = BAR.entered && BAR.step >= 2 && !!((spirit && v) || (s === "none" && mixer));
  const featured = BAR.entered ? (spirit || (s === "none" ? "soft" : null)) : null;
  if (!ready) return { featured, ready: false, key: "none" };
  const type = mixer || s === "none" ? "hb" : "rk";
  return { featured, ready: true, type, spirit, mixer, ice: !!mixer || v === "rocks", rocks: v === "rocks", key: [type, spirit, mixer, v].join("|") };
}
function finalColor(D) {
  if (D.spirit && D.mixer) return mixC(LIQ[D.spirit], LIQ[D.mixer], .72);
  return LIQ[D.mixer || D.spirit];
}

const G = { key: "none", done: Promise.resolve(), finale: null };
let lastSig = "", shown = null;
function direct() {
  const D = desired();
  const sig = (D.featured || "idle") + "|" + D.key + "|" + BAR.entered;
  if (sig === lastSig) return;
  lastSig = sig;
  const my = ++gen;
  stream.on = 0; stream.from = null; glint.on = false; G.finale = null;
  const tasks = [];

  if (mixerB.visible) tasks.push(moveTo(mixerB, () => ({ x: R.x1 + .5 * K, y: R.y0 - .2 * K, rot: mixerB.rot, s: 1 }), 500, ease.in).then((ok) => { if (ok) mixerB.visible = false; }));
  if (glass2.visible) tasks.push(fade(glass2, 0, 300).then((ok) => { if (ok) glass2.visible = false; }));
  const stale = glass.visible && (!D.ready || G.key !== D.key);
  if (stale) tasks.push(Promise.all([fade(glass, 0, 450), moveTo(glass, () => ({ x: glassX(), y: BASE + 6, rot: 0, s: 1 }), 450)]).then((r) => { if (r[0]) { glass.visible = false; G.key = "none"; } }));

  if (!D.featured) {
    // the back bar: four bottles in a row, rising in one after another
    SPIRITS.forEach((k, i) => {
      const b = bottles[k];
      b.fill = BOTTLES[k].fill;
      if (!b.visible) { b.visible = true; b.alpha = 0; place(b, () => { const p = stand(lineupX(i), lineupS()); p.y += 14; return p; }); }
      tasks.push(wait(i * 110).then((ok) => ok && Promise.all([fade(b, 1, 700), moveTo(b, () => stand(lineupX(i), lineupS()), 900, ease.out)])));
    });
    if (bottles.soft.visible) tasks.push(fade(bottles.soft, 0, 400).then((ok) => { if (ok) bottles.soft.visible = false; }));
    shown = null;
  } else {
    const F = bottles[D.featured];
    Object.keys(bottles).forEach((k) => {
      const b = bottles[k];
      if (k === D.featured || !b.visible) return;
      tasks.push(Promise.all([fade(b, 0, 450), moveTo(b, () => ({ x: b.x, y: b.y + 10, rot: 0, s: b.s * .96 }), 450)]).then((r) => { if (r[0]) b.visible = false; }));
    });
    const target = D.ready ? () => stand(asideX()) : () => stand(R.cx);
    const enter = () => { F.visible = true; F.rot = 0; place(F, () => { const p = target(); p.y += 12; p.s = .97; return p; }); };
    if (F.visible && Math.abs(F.rot) > .01) {
      // caught mid-pour: slip away and come back standing rather than snap upright in mid-air
      tasks.push(fade(F, 0, 250).then((ok) => ok && (enter(), Promise.all([fade(F, 1, 500), moveTo(F, target, 600, ease.out)]))));
    } else {
      if (!F.visible) { enter(); F.alpha = 0; }
      tasks.push(Promise.all([fade(F, 1, 600), moveTo(F, target, shown === D.featured ? 700 : 900, ease.out)]));
    }
    F.fill = BOTTLES[D.featured].fill;
    shown = D.featured;
  }

  Promise.all(tasks).then(() => {
    if (my !== gen || !D.ready || G.key === D.key) return;
    pour(D, my);
  });
}

/* ---------- the pour ---------- */
function pour(D, my) {
  let resolveDone; G.done = new Promise((r) => { resolveDone = r; });
  const F = bottles[D.featured], GL = GLASSES[D.type];
  if (!wide && window.scrollY > 8) window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });   // phones: bring the bar back into view
  glass.type = D.type; glass.fill = 0; glass.color = null; glass.fizz = false; glass.ice = []; glass.visible = true; glass.alpha = 0; glass.rot = 0;
  place(glass, () => { const p = stand(glassX()); p.y += 10; return p; });
  const spiritTo = D.type === "hb" ? GL.spiritLevel : (D.rocks ? GL.rocksLevel : GL.spiritLevel);
  let chain = Promise.all([fade(glass, 1, 500), moveTo(glass, () => stand(glassX()), 500, ease.out)]);
  if (D.ice) chain = chain.then(() => my === gen && dropIce(D.type === "hb" ? 4 : 2, my));
  if (D.spirit) chain = chain.then((ok) => ok !== false && my === gen && tipAndPour(F, LIQ[D.spirit], 0, spiritTo, LIQ[D.spirit], 1300, true, my));
  if (D.mixer) chain = chain.then((ok) => {
    if (ok === false || my !== gen) return false;
    const m = mixerB.m;
    m.liqM.color.copy(col3(LIQ[D.mixer])); m.liqM.emissive.copy(col3(LIQ[D.mixer])); m.mats.find((x) => x[0] === m.liqM)[1] = LIQ[D.mixer][3];
    m.capM.color.set(D.mixer === "cola" ? "#b3241c" : D.mixer === "tonic" || D.mixer === "soda" ? "#c9ced2" : MIXER_HEX[D.mixer]);
    m.bandM.color.set(MIXER_HEX[D.mixer]);
    mixerB.fill = BOTTLES.mixer.fill; mixerB.visible = true; mixerB.alpha = 1;
    place(mixerB, () => { const p = pourPose("mixer", -1.2); p.x = R.x1 + .6 * K; p.y = R.y0 - .1 * K; return p; });
    const from = D.spirit ? spiritTo : 0, col0 = D.spirit ? LIQ[D.spirit] : LIQ[D.mixer];
    return tipAndPour(mixerB, LIQ[D.mixer], from, GL.full, finalColor(D), 1500, false, my, col0).then((ok) => {
      if (!ok) return false;
      glass.fizz = !!FIZZY[D.mixer];
      return moveTo(mixerB, () => ({ x: R.x1 + .7 * K, y: R.y0 - .4 * K, rot: -.9, s: 1 }), 650, ease.in).then((gone) => { if (gone) mixerB.visible = false; return gone; });
    });
  });
  chain.then(() => {
    if (my !== gen) return;
    G.key = D.key; resolveDone();
    if (BAR.state.rsvp && BAR.step === 3) finale(BAR.state.rsvp);
  });
}

// cubes fall in one after another and clatter to the bottom (glass units, y down negative like the poses)
function dropIce(n, my) {
  const GL = GLASSES[glass.type], inner = innerHalf(GL, GL.base), s = glass.type === "hb" ? .1 : .12;
  const all = [];
  for (let i = 0; i < n; i++) {
    const per = glass.type === "hb" ? 1 : 2, row = Math.floor(i / per), col = i % per;
    const x = per === 1 ? (i % 2 ? .02 : -.025) * (inner / .1) : (col ? 1 : -1) * inner * .45;
    const rest = -(GL.base + s / 2 + row * s * .82);
    const cube = { x, y: -(GL.H + .45 + i * .08), r: (i * 1.7) % 1 - .5, s, landed: false, off: row * s * .7, z: (i % 2 ? -1 : 1) * .02, tilt: [i * .7 + .2, i * 1.3 + .4] };
    glass.ice.push(cube);
    all.push(wait(i * 140).then((ok) => {
      if (!ok) return false;
      const y0 = cube.y, r0 = cube.r;
      return tween(360, (p) => { cube.y = y0 + (rest - y0) * p; cube.r = r0 + p * .5; }, ease.in).then((ok) => {
        if (!ok) return false;
        cube.landed = true;
        return tween(180, (p) => { cube.y = rest - Math.sin(p * Math.PI) * .025; }, ease.out);
      });
    }));
  }
  return Promise.all(all).then(() => {
    if (my !== gen) return false;
    return moveTo(glass, () => { const p = stand(glassX()); p.y += 2; return p; }, 70, ease.out).then(() => moveTo(glass, () => stand(glassX()), 120, ease.out));
  });
}

// lift, tip over the glass, pour while the glass fills, then put the bottle back
function tipAndPour(b, streamCol, fromFill, toFill, toColor, ms, standing, my, fromColor) {
  const rot = -2.15;   // about 123 degrees, mouth down over the glass
  const lift = (x) => ({ x, y: BASE - .18 * K, rot: 0, s: 1 });
  const home = b.x;
  const first = standing ? moveTo(b, () => lift(home), 380, ease.io) : Promise.resolve(true);
  return first.then((ok) => {
    if (!ok || my !== gen) return false;
    return moveTo(b, () => pourPose(b.def, rot), 950, ease.io);
  }).then((ok) => {
    if (!ok || my !== gen) return false;
    b.anchor = () => pourPose(b.def, rot);
    const c0 = fromColor || (glass.color || streamCol);
    stream.from = b; stream.color = streamCol; stream.drops = [];
    const fill0 = b.fill;
    return tween(ms, (p) => {
      stream.on = Math.min(1, p * 8, (1 - p) * 10 + .1);
      glass.fill = fromFill + (toFill - fromFill) * p;
      glass.color = fromFill > 0 ? mixC(c0, toColor, Math.min(1, p * 1.2)) : toColor;
      b.fill = fill0 - .12 * p;
      b.rot = rot + Math.sin(p * Math.PI * 5) * .012;
    }, ease.sine);
  }).then((ok) => {
    stream.on = 0; stream.from = null;
    if (!ok || my !== gen) return false;
    if (!standing) return true;
    return moveTo(b, () => lift(asideX()), 900, ease.io)
      .then((ok) => ok && moveTo(b, () => stand(asideX()), 320, ease.out))
      .then((ok) => { if (ok && my === gen) b.anchor = () => stand(asideX()); return my === gen; });
  });
}

/* ---------- the finale: a clink for yes, an emptied glass for no ---------- */
function finale(r) {
  const D = desired();
  if (!D.ready) return Promise.resolve();
  const my = gen, token = {}; G.finale = token;
  return G.done.then(() => {
    if (my !== gen || G.finale !== token || G.key !== D.key) return;
    const F = bottles[D.featured], GL = GLASSES[D.type], full = D.type === "hb" ? GL.full : (D.rocks ? GL.rocksLevel : GL.spiritLevel);
    glass.fill = full; glass.color = finalColor(D);
    glass.ice.forEach((c) => { c.landed = true; });
    const back = [moveTo(glass, () => stand(glassX()), 450)];
    if (glass2.visible) back.push(fade(glass2, 0, 250).then((ok) => { if (ok) glass2.visible = false; }));
    return Promise.all(back).then(() => {
      if (G.finale !== token) return;
      return r === "yes" ? clink(D, F, token) : drain(D, F, token);
    });
  });
}
function clink(D, F, token) {
  const gap = GLASSES[D.type].wt * K * 1.04;
  const x1 = () => R.cx - gap / 2, x2 = () => R.cx + gap / 2;
  return fade(F, 0, 450).then(() => {
    if (G.finale !== token) return;
    glass2.type = glass.type; glass2.fill = glass.fill; glass2.color = glass.color; glass2.fizz = glass.fizz;
    glass2.ice = glass.ice.map((c) => ({ ...c, x: -c.x, r: -c.r + .3, landed: true }));
    glass2.visible = true; glass2.alpha = 1;
    place(glass2, () => stand(R.x1 + gap));
    return Promise.all([moveTo(glass, () => stand(x1()), 900), moveTo(glass2, () => stand(x2()), 900, ease.out)]);
  }).then(() => G.finale === token && wait(250)).then((ok) => {
    if (!ok || G.finale !== token) return;
    const up = .1 * K, tilt = .16, nudge = .025 * K;
    return Promise.all([
      moveTo(glass, () => ({ x: x1() + nudge, y: BASE - up, rot: tilt, s: 1 }), 330),
      moveTo(glass2, () => ({ x: x2() - nudge, y: BASE - up, rot: -tilt, s: 1 }), 330)]);
  }).then(() => {
    if (G.finale !== token) return;
    glint.on = true; glint.x = (glass.x + glass2.x) / 2; glint.y = rimY(glass) + 4;
    tween(560, (p) => { glint.i = Math.sin(Math.PI * Math.min(1, p * 1.6)) * (1 - p * .4); }, ease.lin).then(() => { glint.on = false; });
    return Promise.all([moveTo(glass, () => ({ x: x1(), y: BASE, rot: .05, s: 1 }), 140, ease.out), moveTo(glass2, () => ({ x: x2(), y: BASE, rot: -.05, s: 1 }), 140, ease.out)]);
  }).then(() => {
    if (G.finale !== token) return;
    return Promise.all([moveTo(glass, () => stand(x1()), 600), moveTo(glass2, () => stand(x2()), 600)]);
  });
}
function drain(D, F, token) {
  const ready = !F.visible || F.alpha < 1 ? (F.visible = true, fade(F, 1, 400)) : Promise.resolve(true);
  return ready.then(() => wait(300)).then(() => {
    if (G.finale !== token) return;
    const f0 = glass.fill;
    return Promise.all([
      tween(2400, (p) => { glass.fill = f0 * (1 - p); }, ease.io),
      moveTo(glass, () => ({ x: glassX(), y: BASE - .05 * K, rot: -.12, s: 1 }), 900)]);
  }).then(() => {
    if (G.finale !== token) return;
    glass.fill = 0; glass.fizz = false;
    return moveTo(glass, () => stand(glassX()), 700);
  });
}
BAR.onRsvp = (r) => desired().ready ? finale(r) : Promise.resolve();

/* ---------- each frame: copy the poses onto the models ---------- */
const tmpM = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
function placeGroup(group, a) {
  group.position.set(a.x, -a.y, 0);
  group.rotation.set(0, 0, -a.rot);
  group.scale.setScalar(K * a.s);
}
function setFade(mats, alpha) { mats.forEach(([m, base]) => { m.opacity = base * alpha; }); }
function syncShadow(a, width) {
  const lifted = Math.max(0, 1 - (BASE - a.y) / (.35 * K)), upright = Math.max(0, 1 - Math.abs(a.rot) * 2);
  const o = a.visible ? a.alpha * lifted * upright * .55 : 0;
  a.shadow.visible = o > .01; a.shadow.material.opacity = o;
  a.shadow.position.set(a.x, -BASE + .6, 0); a.shadow.scale.set(width * K * a.s * 1.9, width * K * a.s * .9, 1);
}
function syncBottle(a) {
  const m = a.m, B = BOTTLES[a.def];
  m.group.visible = a.visible && a.alpha > .003;
  syncShadow(a, B.w);
  if (!m.group.visible) return;
  placeGroup(m.group, a); setFade(m.mats, Math.min(1, a.alpha));
  // the liquid surface stays level with the bar however the bottle tips
  let tip = Math.min(1, Math.max(0, (Math.abs(a.rot) - .7) / 1.2)); tip = tip * tip * (3 - 2 * tip);
  const lvl = B.sy * a.fill + ((B.ny + .06) - B.sy * a.fill) * tip;
  m.plane.constant = -a.y + lvl * Math.cos(a.rot) * K * a.s;
}
function syncGlass(a, t) {
  ["hb", "rk"].forEach((type) => { const v = a.v[type]; v.group.visible = a.visible && a.alpha > .003 && a.type === type; });
  const v = a.v[a.type], Gd = GLASSES[a.type];
  syncShadow(a, Gd.wt);
  if (!v.group.visible) return;
  placeGroup(v.group, a); setFade(v.mats, Math.min(1, a.alpha));
  const sy = Gd.base + (Gd.H - Gd.base) * Math.max(0, a.fill);
  v.liquid.visible = a.fill > .004 && !!a.color;
  if (a.color) {
    // darker than the raw colour: the warm light behind the glass shines through and lifts it
    const dk = 0.35 + 0.65 * (1 - a.color[3]);
    v.liqM.color.copy(col3(a.color)).multiplyScalar(dk); v.liqM.emissive.copy(col3(a.color)).multiplyScalar(dk * .5);
    v.liqM.opacity = Math.min(1, a.color[3] + .06) * a.alpha;
  }
  v.plane.constant = -a.y + sy * K * a.s;
  // ice: settles on the bottom, floats once there's enough to float in
  v.ice.forEach((mesh, j) => {
    const c = a.ice[j];
    mesh.visible = !!c;
    if (!c) return;
    let cy = c.y;
    if (a.fill > .02 && c.landed) { const fl = -sy + c.s * .35 + c.off; cy = Math.min(c.y, fl + Math.sin(t * 1.3 + j) * .003); }
    mesh.position.set(c.x, -cy, c.z || 0);
    mesh.rotation.set(c.tilt ? c.tilt[0] : 0, c.tilt ? c.tilt[1] : 0, -(c.r + (c.landed ? Math.sin(t * .9 + j) * .03 : 0)));
    mesh.scale.setScalar(c.s);
  });
  // bubbles
  v.bubbles.visible = a.fizz && a.fill > .05;
  if (v.bubbles.visible) {
    const ir = innerHalf(Gd, Gd.base) * .8, span = sy - Gd.base;
    for (let i = 0; i < 18; i++) {
      const seed = i * 12.9898, ang = seed * 3.7;
      const by = Gd.base + ((t * (.06 + (i % 5) * .015) + (Math.sin(seed * 3.1) + 1) * .5) % 1) * span;
      const rr = ir * (.3 + .7 * Math.abs(Math.sin(seed)));
      tmpV.set(Math.cos(ang) * rr + Math.sin(t * 3 + i) * .004, by, Math.sin(ang) * rr);
      tmpS.setScalar(.004 + (i % 3) * .0018);
      tmpM.compose(tmpV, tmpQ, tmpS); v.bubbles.setMatrixAt(i, tmpM);
    }
    v.bubbles.instanceMatrix.needsUpdate = true;
  }
}
function syncStream(t) {
  const on = stream.from && stream.on > 0 && glass.visible;
  streamMesh.visible = !!on;
  if (!on) { drops.count = 0; stream.drops.length = 0; return; }
  const m = mouthOf(stream.from), sx = glass.x + (m[0] - glass.x) * .25, sy = surfaceY(glass);
  const wob = Math.sin(t * 22) * .004 * K;
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(m[0], -m[1], 0), new THREE.Vector3(m[0] - .02 * K, -(m[1] + .05 * K), 0),
    new THREE.Vector3(sx + wob, -((m[1] + sy) / 2), 0), new THREE.Vector3(sx, -sy, 0));
  streamMesh.geometry.dispose();
  streamMesh.geometry = new THREE.TubeGeometry(curve, 24, Math.max(1.2, .011 * K) * stream.on, 10, false);
  const c = stream.color;
  streamMat.color.copy(col3(c)); streamMat.emissive.copy(col3(c)); streamMat.opacity = Math.max(.45, Math.min(.95, c[3] + .1));
  // splashes where it lands
  if (Math.random() < .7 && stream.drops.length < 40) stream.drops.push({ x: sx, y: sy, z: (Math.random() - .5) * .05 * K, vx: (Math.random() - .5) * .5 * K, vy: -(.3 + Math.random() * .5) * K, life: 1 });
  let n = 0;
  for (let i = stream.drops.length - 1; i >= 0; i--) {
    const d = stream.drops[i]; d.life -= .08; d.x += d.vx * .016; d.vy += 3 * K * .016; d.y += d.vy * .016;
    if (d.life <= 0 || d.y > sy + 4) { stream.drops.splice(i, 1); continue; }
    tmpV.set(d.x, -d.y, d.z); tmpS.setScalar(Math.max(.8, .006 * K) * d.life);
    tmpM.compose(tmpV, tmpQ, tmpS); drops.setMatrixAt(n++, tmpM);
  }
  drops.count = n; drops.instanceMatrix.needsUpdate = true;
  dropMat.color.copy(col3(c)); dropMat.opacity = Math.min(1, c[3] + .3);
}

/* ---------- spooky mode: follows <html data-theme>, fades in and out ---------- */
let spook = root.dataset.theme === "spooky" ? 1 : 0;
const PAIRS = [   // [light, classic colour, spooky colour]
  [hemi, 0x9fd8d0, 0x8a5cc0], [key, 0xfff2e0, 0xa8b8ff], [rim, 0x8fe0d4, 0xb04cff], [warm, 0xffc98a, 0xff6a10], [pool, 0xffd9a8, 0x9cff6a]
].map(([light, a, b]) => [light, new THREE.Color(a), new THREE.Color(b)]);
const edgeGlow = [new THREE.Color(0x0d1a18), new THREE.Color(0x5a1e00)];

// bats: two wing poses drawn once, swapped to flap
function batTexture(up) {
  const c = document.createElement("canvas"); c.width = 128; c.height = 64; const g = c.getContext("2d");
  g.translate(64, 32); g.fillStyle = "#0b0410";
  for (const sd of [-1, 1]) {
    const tipY = up ? -24 : 8;
    g.beginPath(); g.moveTo(sd * 4, -3);
    g.quadraticCurveTo(sd * 26, up ? -30 : -12, sd * 60, tipY);
    g.quadraticCurveTo(sd * 52, tipY + 8, sd * 46, tipY + 10);
    g.quadraticCurveTo(sd * 40, tipY + 4, sd * 32, tipY + 12);
    g.quadraticCurveTo(sd * 26, tipY + 6, sd * 18, tipY + 12);
    g.quadraticCurveTo(sd * 12, 8, sd * 4, 8);
    g.closePath(); g.fill();
    g.beginPath(); g.moveTo(sd * 2, -12); g.lineTo(sd * 5, -21); g.lineTo(sd * 6, -10); g.fill();   // ear
  }
  g.beginPath(); g.ellipse(0, 2, 6, 11, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(0, -9, 5.5, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const batMats = [batTexture(true), batTexture(false)].map((map) => new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
const bats = Array.from({ length: 7 }, (_, i) => {
  const sp = new THREE.Sprite(batMats[0]); sp.renderOrder = -2; scene.add(sp);
  return { sp, speed: .025 + (i % 3) * .012, phase: i * .37, band: (i * .53) % 1, dir: i % 2 ? 1 : -1 };
});

// a jack-o'-lantern at the back of the bar: ribbed sphere, carved face glowing from inside
function pumpkinMaps() {
  const make = () => { const c = document.createElement("canvas"); c.width = 512; c.height = 256; return c; };
  const col = make(), glow = make(), a = col.getContext("2d"), b = glow.getContext("2d");
  a.fillStyle = "#e8670f"; a.fillRect(0, 0, 512, 256);
  a.fillStyle = "rgba(110,35,0,.22)"; for (let i = 0; i < 16; i++) a.fillRect(i * 32 - 2, 0, 4, 256);
  b.fillStyle = "#000"; b.fillRect(0, 0, 512, 256);
  const face = (g, fill) => {   // centred on the front of the sphere: u = .25, the equator
    g.fillStyle = fill; const x = 128;
    g.beginPath(); g.moveTo(x - 44, 112); g.lineTo(x - 12, 112); g.lineTo(x - 28, 82); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x + 44, 112); g.lineTo(x + 12, 112); g.lineTo(x + 28, 82); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - 8, 138); g.lineTo(x + 8, 138); g.lineTo(x, 124); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - 56, 150);
    [-40, -24, -8, 8, 24, 40].forEach((dx, i) => g.lineTo(x + dx, 150 + (i % 2 ? 0 : 12)));
    g.lineTo(x + 56, 150); g.quadraticCurveTo(x, 214, x - 56, 150); g.fill();
  };
  face(a, "#2a0e00"); face(b, "#ffb02e");
  return [col, glow].map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
}
const pumpkin = new THREE.Group(); scene.add(pumpkin);
{
  const geo = new THREE.SphereGeometry(1, 64, 32), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ribs = 1 - .07 * (1 - Math.cos(10 * Math.atan2(v.z, v.x))) / 2;
    v.x *= ribs; v.z *= ribs; v.y *= .78 - .06 * Math.abs(v.y);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const [map, emissiveMap] = pumpkinMaps();
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: .55 }));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, .3, 8), new THREE.MeshStandardMaterial({ color: 0x4a3a1a, roughness: .8 }));
  stem.position.y = .82; stem.rotation.z = .2;
  pumpkin.add(body, stem); pumpkin.userData.body = body;
}
const lantern = new THREE.PointLight(0xff7a20, 0, 300, 1); scene.add(lantern);
let nextFlash = 6, flashAt = -99;

function haunt(t) {
  spook += ((root.dataset.theme === "spooky" ? 1 : 0) - spook) * (reduce ? 1 : .05);
  const u = hazeGen.material.uniforms, on = spook > .01;
  // candle flicker for the pumpkin and the warm light; lightning every so often
  const flicker = .82 + .12 * Math.sin(t * 13.1) * Math.sin(t * 7.3) + .06 * Math.sin(t * 29.7);
  if (on && !reduce && t > nextFlash) { flashAt = t; nextFlash = t + 7 + Math.random() * 9; }
  const dt = t - flashAt, flash = spook * (Math.exp(-dt * 10) + (dt > .18 ? .7 * Math.exp(-(dt - .18) * 12) : 0));
  u.uSpook.value = spook; u.uFlash.value = flash;
  u.uMoon.value.set(R.x0 + R.w * .8, R.y0 + R.h * (wide ? .16 : .14), .1 * K);
  PAIRS.forEach(([light, a, b]) => light.color.lerpColors(a, b, spook));
  warm.intensity *= 1 - spook + spook * flicker * 1.25;
  key.intensity = 1.6 - .6 * spook + flash * 5;
  barEdge.material.emissive.lerpColors(edgeGlow[0], edgeGlow[1], spook);

  bats.forEach((b) => {
    b.sp.visible = on;
    if (!on) return;
    const span = R.w + .8 * K, p = ((reduce ? b.phase : t * b.speed + b.phase) % 1);
    const x = b.dir > 0 ? R.x0 - .4 * K + p * span : R.x1 + .4 * K - p * span;
    b.sp.position.set(x, -(R.y0 + R.h * (.06 + .32 * b.band) + Math.sin(t * 1.7 + b.phase * 9) * .05 * K), -(.4 + b.band) * K);
    b.sp.material = batMats[reduce ? 0 : Math.floor(t * 8 + b.phase * 5) % 2];
    b.sp.scale.set(.2 * K * b.dir, .1 * K, 1);
  });
  batMats.forEach((m) => { m.opacity = spook; });

  pumpkin.visible = on;
  if (on) {
    const r = .2 * K * (.6 + .4 * spook), z = -.85 * K;
    pumpkin.position.set(R.x0 + R.w * .975, -BASE + .74 * r, z); pumpkin.scale.setScalar(r); pumpkin.rotation.y = .3;   // the empty end of the bar, past the vodka
    pumpkin.userData.body.material.emissiveIntensity = 1.4 * flicker;
    lantern.position.set(pumpkin.position.x, pumpkin.position.y, z + 1.2 * r); lantern.intensity = 1.6 * spook * flicker;
  } else lantern.intensity = 0;
}

const cast = [bottles.whiskey, bottles.rum, bottles.gin, bottles.vodka, bottles.soft, mixerB, glass, glass2];
const g0 = { x: 0, y: 0, z: 200, w: 300 }, g1 = { x: 0, y: 0, z: 200, w: 150 };
let g0s = 0, g1s = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const t = now / 1000;
  stepTweens(now);
  cast.forEach((a) => { if (a.visible && !a.moving && a.anchor && a !== stream.from) { const p = a.anchor(); a.x = p.x; a.y = p.y; a.rot = p.rot || 0; a.s = p.s || 1; } });

  // warm light: drifts along the back bar, sits behind a chosen bottle, pools behind the glass
  const f = shown && bottles[shown].visible && bottles[shown].alpha > .4 ? bottles[shown] : null;
  let tx = R.cx + (reduce ? 0 : Math.sin(t * .21) * R.w * .33), ty = BASE - .7 * K;
  if (!f && glass.visible) { tx = glass2.visible ? (glass.x + glass2.x) / 2 : glass.x; ty = BASE - .45 * K; }
  if (f) { const hb = BOTTLES[f.def].h * K * .42; tx = f.x + hb * Math.sin(f.rot); ty = f.y - hb * Math.cos(f.rot); }
  const k = .08;
  g0.x += (tx - g0.x) * k; g0.y += (ty - g0.y) * k; g0.z += ((f ? .55 : .75) * K - g0.z) * k; g0.w = .9 * K;
  g0s += ((!f ? .3 : (shown === "whiskey" || shown === "rum") ? .4 : .26) - g0s) * k;
  if (glass.visible) { g1.x = glass.x; g1.y = glass.y - .3 * K; g1.z = .5 * K; g1.w = .32 * K; g1s += (.28 * glass.alpha - g1s) * .1; } else g1s *= .92;
  const u = hazeGen.material.uniforms;
  u.uTime.value = reduce ? 0 : t; u.uG0.value.set(g0.x, g0.y, g0.z, g0.w); u.uG0s.value = g0s; u.uG1.value.set(g1.x, g1.y, g1.z, g1.w); u.uG1s.value = g1s;
  warm.position.set(g0.x, -g0.y, -.6 * K); warm.intensity = g0s * 5;
  pool.position.set(g1.x, -g1.y, -.4 * K); pool.intensity = g1s * 4;
  haunt(t);

  cast.forEach((a) => { if (a.kind === "glass") syncGlass(a, t); else syncBottle(a); });
  syncStream(t);
  glintSprite.visible = glint.on && glint.i > 0;
  if (glintSprite.visible) { glintSprite.position.set(glint.x, -glint.y, .2 * K); glintSprite.scale.setScalar(.7 * K); glintSprite.material.opacity = Math.min(1, glint.i * 1.2); }

  renderer.setRenderTarget(hazeRT); renderer.render(hazeScene, camera); renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  if (!root.classList.contains("ready")) root.classList.add("ready");
}

let scheduled = false;
function schedule() { if (scheduled) return; scheduled = true; requestAnimationFrame(() => { scheduled = false; direct(); }); }
let resizeQueued = false;
const queueLayout = () => { if (resizeQueued) return; resizeQueued = true; requestAnimationFrame(() => { resizeQueued = false; layout(); }); };
if ("ResizeObserver" in window) { new ResizeObserver(queueLayout).observe(colEl); if (spaceEl) new ResizeObserver(queueLayout).observe(spaceEl); }
window.addEventListener("resize", queueLayout);
layout();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => labelTextures.forEach((l) => { paintLabel(l.cv, l.L); l.tex.needsUpdate = true; }));
BAR.onChange = schedule; BAR.onEnter = schedule;
BAR.debug = () => ({ key: G.key, shown, glass: glass.visible && { type: glass.type, fill: glass.fill, ice: glass.ice.length }, mixer: mixerB.visible, glass2: glass2.visible, desired: desired(), K });
schedule();
requestAnimationFrame(frame);
