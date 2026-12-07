/* ============================================================
   scene.js — Three.js 场景：GPU 粒子四态形变 + 主题 + 场景物件 + 照片
   ============================================================ */
import * as THREE from '../vendor/three/core/three.module.js';
import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import {
  $, U, PARAMS, THEMES, FORMS, QUALITY_COUNT, asset, bus,
  clamp, lerp, rand, TAU, logError, fmt
} from './core.js';

let renderer, scene, camera, composer, bloom, mainGroup;
let points, particleMat, particleGeo;
let starMesh, starGlow, ribbonMesh, ribbonDots = [], baubles, ground, snow, starfield, nebulaGroup;
let photoGroup;
let useComposer = false;
let cur = null;               // 当前平滑后的主题色
let tmpV = new THREE.Vector3();
let tmpQ = new THREE.Quaternion();
const TREE_H = 15.6, TREE_R = 5.7;

/* ------------------------------------------------------------------
   首屏改版扩展钩子（全部默认关闭 / 默认值与原版一致，主舞台行为不变）
   ------------------------------------------------------------------ */
let morphRate = 2.6;          // 形态插值速度
let starGain = 1;             // 顶星亮度
let decorGain = 1;            // 灯带 / 挂饰亮度
let fit = null;               // 取景框：{ halfW, halfH, centerY, band, top }
let fitDist = 27;
let fitCenterY = 0;

export function setMorphRate(r) { morphRate = r; }
export function setStarGain(v) { starGain = v; }
export function setDecorGain(v) { decorGain = v; }
export function setDim(v) { if (particleMat) particleMat.uniforms.uDim.value = v; }
export function setAccent(hex, amount) {
  if (!particleMat) return;
  particleMat.uniforms.uC4.value.set(hex);
  particleMat.uniforms.uAccent.value = amount;
}
export function setBloom(strength, radius, threshold) {
  if (!bloom) return;
  if (strength != null) bloom.strength = strength;
  if (radius != null) bloom.radius = radius;
  if (threshold != null) bloom.threshold = threshold;
}
/** 让指定范围完整入镜。
 *  halfW / halfH：需要容纳的内容半宽 / 半高（世界单位）
 *  centerY：内容竖直中心（世界 Y）
 *  band / top：内容允许占用的高度比例、以及内容顶端距视口顶部的比例（给文案按钮留位置） */
export function setFit(o) { fit = o; applyFit(); }
function applyFit() {
  if (!fit || !camera) return;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const band = fit.band || 1;
  const top = fit.top || 0;
  const V = Math.max((2 * fit.halfH) / band, (2 * fit.halfW) / aspect);
  fitDist = Math.max(V / 2 / tanV, 6);
  fitCenterY = (fit.centerY || 0) - (0.5 - (top + band / 2)) * V;
}
export function getFitDist() { return fitDist; }

/** 取景自检：把世界坐标投影到屏幕，返回 0~1 的位置（y 自顶向下）。
 *  用于实测「树顶 / 顶星 / 树底是否完整入镜」，不参与正常渲染。 */
export function debugFrame() {
  if (!camera) return null;
  camera.updateMatrixWorld();
  const proj = (x, y, z) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  };
  const top = TREE_H / 2, star = TREE_H / 2 + 1.15 + 0.75, bottom = -TREE_H / 2 - 0.85;
  return {
    starTop: proj(0, star, 0),
    treeTop: proj(0, top, 0),
    treeBottom: proj(0, -TREE_H / 2, 0),
    ground: proj(0, bottom, 0),
    leftEdge: proj(-TREE_R, 0, 0),
    rightEdge: proj(TREE_R, 0, 0)
  };
}

/* ------------------------------------------------------------------
   形态生成
   ------------------------------------------------------------------ */
function genTree(i, n) {
  const t = Math.pow(i / n, 0.94);
  const layers = 9;
  const li = Math.min(layers - 1, Math.floor(t * layers));
  const lt = t * layers - li;
  const golden = 2.399963229728653;
  const ang = i * golden + li * 0.86;
  let y = -TREE_H / 2 + t * TREE_H;
  let r = TREE_R * Math.pow(1 - t, 0.88);
  // 九层垂枝：每层末端下垂 + 外扩
  y -= Math.pow(lt, 2.3) * (0.46 + li * 0.052);
  r += Math.sin(lt * Math.PI) * 0.34;
  // 体积填充
  const fill = Math.pow(Math.random(), 0.52);
  r *= 0.30 + fill * 0.70;
  r += rand(-0.13, 0.13);
  return [Math.cos(ang) * r, y, Math.sin(ang) * r];
}

function genGalaxy(i, n) {
  const arm = i % 3;
  const t = Math.pow(i / n, 0.74);
  const r = 0.5 + t * 11.6;
  const ang = arm * TAU / 3 + t * 3.9 + rand(-0.14, 0.14) * (0.4 + t);
  const thick = rand(-0.34, 0.34) * (0.5 + t);
  const x = Math.cos(ang) * r + thick;
  const z0 = Math.sin(ang) * r;
  // 盘面倾斜，让三臂螺旋从正面也能读出来
  const tilt = 0.62;
  const y = z0 * Math.sin(tilt) + (Math.random() - 0.5) * (0.9 + t * 2.3) + Math.sin(ang * 2.0) * 0.32;
  const z = z0 * Math.cos(tilt) * 0.55 + thick * 0.6;
  return [x, y, z];
}

function genHeart(i, n) {
  const t = Math.random() * TAU;
  const s = Math.sin(t);
  let hx = 16 * Math.pow(s, 3);
  let hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  const k = Math.sqrt(Math.random());
  hx *= k; hy *= k;
  const S = 0.47;
  const edge = 1 - k;
  const z = (Math.random() - 0.5) * (1.0 + edge * 3.4);
  return [hx * S, hy * S + 0.2, z];
}

function genScatter() {
  const r = rand(3.2, 17.5);
  const th = Math.random() * TAU;
  const ph = Math.acos(rand(-1, 1));
  return [r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.78, r * Math.sin(ph) * Math.sin(th)];
}

/* ------------------------------------------------------------------
   粒子着色器：四态加权插值 + 心跳 + 音乐律动 + 闪烁
   ------------------------------------------------------------------ */
const VERT = `
uniform float uTime;
uniform float uWTree;
uniform float uWGalaxy;
uniform float uWHeart;
uniform float uWScatter;
uniform float uPixelRatio;
uniform float uPulse;
uniform float uSizeScale;
uniform float uDim;
uniform float uAccent;
uniform vec3 uC4;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
attribute vec3 aTree;
attribute vec3 aGalaxy;
attribute vec3 aHeart;
attribute vec3 aScatter;
attribute vec3 aRand;
attribute float aSize;
attribute float aSeed;
attribute float aPhase;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 pos = aTree * uWTree + aGalaxy * uWGalaxy + aHeart * uWHeart + aScatter * uWScatter;
  float free = uWScatter + uWGalaxy * 0.42;
  pos += aRand * (0.28 + free * 2.0) * vec3(
      sin(uTime * 0.43 + aPhase),
      cos(uTime * 0.36 + aPhase * 1.3),
      sin(uTime * 0.51 + aPhase * 0.7));

  // 3D 心跳：双频脉动
  float beat = sin(uTime * 3.3) * 0.5 + sin(uTime * 6.6) * 0.17;
  pos *= 1.0 + uWHeart * (0.045 + beat * 0.036);
  pos *= 1.0 + uPulse * 0.075;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float tw = 0.72 + 0.28 * sin(uTime * (1.3 + aSeed * 2.1) + aPhase * 6.2831);
  gl_PointSize = clamp(
      aSize * uSizeScale * uPixelRatio * (150.0 / max(-mv.z, 1.0))
      * (0.78 + tw * 0.42) * (1.0 + uPulse * 0.28), 1.0, 26.0);

  float t = clamp(aSeed, 0.0, 1.0);
  vec3 col = t < 0.5 ? mix(uC1, uC2, t * 2.0) : mix(uC2, uC3, (t - 0.5) * 2.0);
  col = mix(col, vec3(1.0), tw * 0.24);
  // 少量点缀色（酒红）：uAccent 默认 0，主舞台不受影响
  col = mix(col, uC4, step(0.9, aSeed) * uAccent);
  vColor = col * 0.86 * uDim;
  vAlpha = (0.46 + 0.40 * tw) * (0.7 + uWTree * 0.3) * 0.58;
}`;

const FRAG = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float glow = pow(core, 2.4);
  float halo = pow(core, 0.8) * 0.13;
  gl_FragColor = vec4(vColor * (glow * 0.85 + halo), vAlpha * (glow * 0.45 + halo * 0.25));
}`;

function buildParticles(count) {
  if (points) {
    mainGroup.remove(points);
    particleGeo.dispose();
  }
  particleGeo = new THREE.BufferGeometry();
  const position = new Float32Array(count * 3);
  const aTree = new Float32Array(count * 3);
  const aGalaxy = new Float32Array(count * 3);
  const aHeart = new Float32Array(count * 3);
  const aScatter = new Float32Array(count * 3);
  const aRand = new Float32Array(count * 3);
  const aSize = new Float32Array(count);
  const aSeed = new Float32Array(count);
  const aPhase = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const j = i * 3;
    const t = genTree(i, count), g = genGalaxy(i, count),
          h = genHeart(i, count), s = genScatter();
    aTree[j] = position[j] = t[0]; aTree[j + 1] = position[j + 1] = t[1]; aTree[j + 2] = position[j + 2] = t[2];
    aGalaxy[j] = g[0]; aGalaxy[j + 1] = g[1]; aGalaxy[j + 2] = g[2];
    aHeart[j] = h[0]; aHeart[j + 1] = h[1]; aHeart[j + 2] = h[2];
    aScatter[j] = s[0]; aScatter[j + 1] = s[1]; aScatter[j + 2] = s[2];
    const rl = rand(0.35, 1.0), th = Math.random() * TAU, pz = rand(-1, 1);
    const xy = Math.sqrt(1 - pz * pz);
    aRand[j] = Math.cos(th) * xy * rl; aRand[j + 1] = pz * rl; aRand[j + 2] = Math.sin(th) * xy * rl;
    const big = Math.random() < 0.055;
    aSize[i] = big ? rand(2.3, 3.7) : rand(0.75, 1.72);
    aSeed[i] = Math.random();
    aPhase[i] = Math.random() * TAU;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  particleGeo.setAttribute('aTree', new THREE.BufferAttribute(aTree, 3));
  particleGeo.setAttribute('aGalaxy', new THREE.BufferAttribute(aGalaxy, 3));
  particleGeo.setAttribute('aHeart', new THREE.BufferAttribute(aHeart, 3));
  particleGeo.setAttribute('aScatter', new THREE.BufferAttribute(aScatter, 3));
  particleGeo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 3));
  particleGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
  particleGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 60);

  if (!particleMat) {
    const th = THEMES[U.theme];
    particleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWTree: { value: U.weights.tree }, uWGalaxy: { value: U.weights.galaxy },
        uWHeart: { value: U.weights.heart }, uWScatter: { value: U.weights.scatter },
        uPixelRatio: { value: 1 }, uPulse: { value: 0 }, uSizeScale: { value: 1 },
        uDim: { value: 1 }, uAccent: { value: 0 }, uC4: { value: new THREE.Color(th.c) },
        uC1: { value: new THREE.Color(th.a) },
        uC2: { value: new THREE.Color(th.b) },
        uC3: { value: new THREE.Color(th.c) }
      },
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
  }
  points = new THREE.Points(particleGeo, particleMat);
  points.frustumCulled = false;
  mainGroup.add(points);
  U.count = count;
  bus.emit('count', count);
}

/* ------------------------------------------------------------------
   纹理工具
   ------------------------------------------------------------------ */
function radialTexture(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function starShape(outer, inner, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (n * 2)) * TAU - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/* ------------------------------------------------------------------
   场景物件
   ------------------------------------------------------------------ */
function createBackdrop() {
  // 远景星空
  const N = 2600, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = rand(46, 96), th = Math.random() * TAU, ph = Math.acos(rand(-1, 1));
    arr[i * 3] = r * Math.sin(ph) * Math.cos(th);
    arr[i * 3 + 1] = r * Math.cos(ph);
    arr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const m = new THREE.PointsMaterial({
    size: 0.42, map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']], 64),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    color: 0xffffff, sizeAttenuation: true, opacity: 0.85
  });
  starfield = new THREE.Points(g, m);
  starfield.frustumCulled = false;
  scene.add(starfield);

  // 星云团
  nebulaGroup = new THREE.Group();
  const nebTex = radialTexture([[0, 'rgba(255,255,255,.55)'], [0.35, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']], 256);
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: nebTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: rand(0.02, 0.06),
      color: new THREE.Color(THEMES[U.theme].b)
    }));
    s.position.set(rand(-26, 26), rand(-12, 16), rand(-38, -16));
    const k = rand(18, 42); s.scale.set(k, k * 0.6, 1);
    nebulaGroup.add(s);
  }
  scene.add(nebulaGroup);
}

function createTopStar() {
  const shape = starShape(0.95, 0.40, 5);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.07, bevelSegments: 2 });
  geo.center();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(THEMES[U.theme].star), transparent: true, opacity: 0.96 });
  starMesh = new THREE.Mesh(geo, mat);
  starMesh.position.set(0, TREE_H / 2 + 1.15, 0);
  mainGroup.add(starMesh);

  starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture([[0, 'rgba(255,255,255,.95)'], [0.2, 'rgba(255,232,170,.6)'], [0.55, 'rgba(255,200,120,.16)'], [1, 'rgba(255,200,120,0)']], 256),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9
  }));
  starGlow.scale.set(6.5, 6.5, 1);
  starGlow.position.copy(starMesh.position);
  mainGroup.add(starGlow);
}

function createRibbon() {
  const pts = [];
  const turns = 11, N = 320;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = t * turns * TAU;
    const r = (TREE_R + 0.30) * Math.pow(1 - t, 0.9) + 0.14;
    pts.push(new THREE.Vector3(Math.cos(a) * r, -TREE_H / 2 + t * TREE_H, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 420, 0.035, 5, false);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(THEMES[U.theme].ribbon), transparent: true,
    opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false
  });
  ribbonMesh = new THREE.Mesh(geo, mat);
  mainGroup.add(ribbonMesh);

  const dotTex = radialTexture([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,240,200,.8)'], [1, 'rgba(255,220,150,0)']], 64);
  for (let k = 0; k < 5; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dotTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: new THREE.Color(THEMES[U.theme].star)
    }));
    s.scale.set(0.85, 0.85, 1);
    s.userData.offset = k / 5;
    mainGroup.add(s);
    ribbonDots.push(s);
  }
  ribbonMesh.userData.curve = curve;
}

function createBaubles() {
  const N = 78;
  let mat;
  try {
    mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(THEMES[U.theme].a), metalness: 0.92, roughness: 0.16,
      emissive: new THREE.Color(THEMES[U.theme].b), emissiveIntensity: 0.22,
      transparent: true, opacity: 1
    });
  } catch (e) {
    mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(THEMES[U.theme].a), transparent: true, opacity: 1 });
  }
  const geo = new THREE.SphereGeometry(0.155, 10, 8);
  baubles = new THREE.InstancedMesh(geo, mat, N);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const t = Math.pow(Math.random(), 0.86);
    const a = Math.random() * TAU;
    const r = (TREE_R + 0.18) * Math.pow(1 - t, 0.9);
    dummy.position.set(Math.cos(a) * r, -TREE_H / 2 + t * TREE_H - 0.18, Math.sin(a) * r);
    const s = rand(0.7, 1.5); dummy.scale.setScalar(s);
    dummy.updateMatrix(); baubles.setMatrixAt(i, dummy.matrix);
  }
  baubles.instanceMatrix.needsUpdate = true;
  mainGroup.add(baubles);
}

function createGround() {
  const tex = radialTexture([
    [0, 'rgba(255,220,160,.16)'], [0.18, 'rgba(255,200,130,.07)'],
    [0.55, 'rgba(180,140,90,.045)'], [1, 'rgba(0,0,0,0)']
  ], 512);
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -TREE_H / 2 - 0.85;
  scene.add(ground);
}

function createSnow() {
  const N = 1500;
  const arr = new Float32Array(N * 3);
  const vel = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    arr[i * 3] = rand(-26, 26);
    arr[i * 3 + 1] = rand(-11, 20);
    arr[i * 3 + 2] = rand(-22, 14);
    vel[i] = rand(0.35, 1.25);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
  const m = new THREE.PointsMaterial({
    size: 0.19, map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']], 64),
    color: new THREE.Color(THEMES[U.theme].snow), transparent: true,
    opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending
  });
  snow = new THREE.Points(g, m);
  snow.frustumCulled = false;
  snow.userData.vel = vel;
  scene.add(snow);
}

/* ------------------------------------------------------------------
   照片相框
   ------------------------------------------------------------------ */
function makeFrameTexture(img) {
  const W = 420, H = 320, pad = 16;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  // 外框
  const grad = x.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#f7dfa8'); grad.addColorStop(0.35, '#c79b58');
  grad.addColorStop(0.65, '#fbe7bb'); grad.addColorStop(1, '#9c7438');
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  x.fillStyle = '#1a1207'; x.fillRect(pad, pad, W - pad * 2, H - pad * 2);
  // 图片 cover
  const ir = img.width / img.height, cr = (W - pad * 2) / (H - pad * 2);
  let sw, sh, sx, sy;
  if (ir > cr) { sh = img.height; sw = sh * cr; sx = (img.width - sw) / 2; sy = 0; }
  else { sw = img.width; sh = sw / cr; sx = 0; sy = (img.height - sh) / 2; }
  try { x.drawImage(img, sx, sy, sw, sh, pad, pad, W - pad * 2, H - pad * 2); } catch (e) { /* ignore */ }
  // 内高光
  x.strokeStyle = 'rgba(255,240,200,.55)'; x.lineWidth = 2;
  x.strokeRect(pad + 1, pad + 1, W - pad * 2 - 2, H - pad * 2 - 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function addPhotoURL(url, label) {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const tex = makeFrameTexture(img);
        const aspect = 420 / 320;
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
        const h = 1.32, w = h * aspect;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        const t = Math.pow(Math.random(), 0.8);
        const a = Math.random() * TAU;
        const r = (TREE_R + 0.85) * Math.pow(1 - t, 0.85);
        const home = new THREE.Vector3(Math.cos(a) * r, -TREE_H / 2 + t * TREE_H + 0.4, Math.sin(a) * r);
        mesh.position.copy(home);
        mesh.userData = { home: home.clone(), baseScale: 1, phase: Math.random() * TAU, label: label || '' };
        photoGroup.add(mesh);
        U.photos.push(mesh);
        bus.emit('photos', U.photos.length);
        resolve(true);
      } catch (e) { logError('照片纹理', e); resolve(false); }
    };
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export function clearPhotos() {
  U.photos.forEach(m => {
    photoGroup.remove(m);
    m.geometry.dispose();
    if (m.material.map) m.material.map.dispose();
    m.material.dispose();
  });
  U.photos = []; U.photoIndex = 0; U.focus = false;
  bus.emit('photos', 0);
}

export function cyclePhoto(dir) {
  if (!U.photos.length) return false;
  U.photoIndex = ((U.photoIndex + dir) % U.photos.length + U.photos.length) % U.photos.length;
  U.focus = true;
  bus.emit('photo', U.photoIndex);
  return true;
}

export function loadSamplePhotos() {
  const list = [1, 2, 3].map(i => asset('images/sample-' + i + '.jpg'));
  return Promise.all(list.map((u, i) => addPhotoURL(u, '示例照片 ' + (i + 1))));
}

function updatePhotos(dt) {
  if (!U.photos.length) return;
  camera.updateMatrixWorld();
  const target = new THREE.Vector3(0, 0.4, -7.2).applyMatrix4(camera.matrixWorld);
  const k = clamp(dt * 4.5, 0, 1);
  U.photos.forEach((m, i) => {
    const focused = U.focus && i === U.photoIndex;
    const dest = focused ? target : m.userData.home;
    m.position.lerp(dest, k);
    const sc = focused ? 3.15 : 1;
    m.scale.lerp(tmpV.set(sc, sc, 1), k);
    tmpQ.copy(camera.quaternion);
    m.quaternion.slerp(tmpQ, clamp(dt * 5, 0, 1));
    m.material.opacity = focused ? 1 : 0.94;
  });
}

/* ------------------------------------------------------------------
   初始化
   ------------------------------------------------------------------ */
export function init() {
  const canvas = $('#gl');
  renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false,
    preserveDrawingBuffer: true, powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(new THREE.Color(THEMES[U.theme].bg), 1);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(THEMES[U.theme].bg);
  scene.fog = new THREE.FogExp2(new THREE.Color(THEMES[U.theme].fog), 0.0125);

  camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 220);
  camera.position.set(0, 1.6, 27);
  camera.lookAt(0, 0, 0);
  applyFit();

  mainGroup = new THREE.Group();
  scene.add(mainGroup);
  photoGroup = new THREE.Group();
  scene.add(photoGroup);

  // 环境反射（失败不影响）
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    pmrem.dispose();
  } catch (e) { logError('环境贴图(已降级)', e); }

  // 后期辉光（失败则直渲）
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.42, 0.45, 0.42);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    composer.setSize(window.innerWidth, window.innerHeight);
    useComposer = true;
  } catch (e) {
    logError('后期辉光(已降级为直渲)', e);
    useComposer = false;
  }

  createBackdrop();
  createTopStar();
  createRibbon();
  createBaubles();
  createGround();
  createSnow();

  // 软件渲染（无独立显卡）自动降档，保证任何机器都能完整打开
  try {
    if (PARAMS.quality === 'auto') {
      const info = getRendererInfo();
      if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(info)) U.quality = 'low';
    }
  } catch (e) { /* ignore */ }
  const count = QUALITY_COUNT[U.quality] || QUALITY_COUNT.medium;
  buildParticles(count);

  cur = {
    a: new THREE.Color(THEMES[U.theme].a), b: new THREE.Color(THEMES[U.theme].b),
    c: new THREE.Color(THEMES[U.theme].c), bg: new THREE.Color(THEMES[U.theme].bg),
    fog: new THREE.Color(THEMES[U.theme].fog), glow: new THREE.Color(THEMES[U.theme].glow),
    snow: new THREE.Color(THEMES[U.theme].snow), star: new THREE.Color(THEMES[U.theme].star),
    ribbon: new THREE.Color(THEMES[U.theme].ribbon)
  };

  window.addEventListener('resize', resize);
  bus.emit('ready');
  return true;
}

export function resize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  applyFit();
  renderer.setSize(w, h);
  if (useComposer && composer) composer.setSize(w, h);
  if (particleMat) particleMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.8);
}

export function rebuild(quality) {
  if (!QUALITY_COUNT[quality]) return;
  U.quality = quality;
  buildParticles(QUALITY_COUNT[quality]);
  if (particleMat) particleMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.8);
}

/* ------------------------------------------------------------------
   每帧更新
   ------------------------------------------------------------------ */
export function update(dt) {
  if (!renderer) return;
  const t = U.time;

  // 形态权重平滑 + 归一化
  let sum = 0;
  for (const k of FORMS) {
    U.weights[k] = lerp(U.weights[k], U.weightsTarget[k], clamp(dt * morphRate, 0, 1));
    sum += U.weights[k];
  }
  if (sum < 1e-5) sum = 1;
  const un = particleMat.uniforms;
  un.uWTree.value = U.weights.tree / sum;
  un.uWGalaxy.value = U.weights.galaxy / sum;
  un.uWHeart.value = U.weights.heart / sum;
  un.uWScatter.value = U.weights.scatter / sum;
  un.uTime.value = t;
  un.uPulse.value = U.pulse * U.rhythm;
  un.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.8);
  un.uSizeScale.value = U.count > 45000 ? 0.92 : 1.0;

  // 主题色平滑过渡
  const th = THEMES[U.theme];
  const k = clamp(dt * 2.2, 0, 1);
  cur.a.lerp(new THREE.Color(th.a), k); cur.b.lerp(new THREE.Color(th.b), k);
  cur.c.lerp(new THREE.Color(th.c), k); cur.bg.lerp(new THREE.Color(th.bg), k);
  cur.fog.lerp(new THREE.Color(th.fog), k); cur.snow.lerp(new THREE.Color(th.snow), k);
  cur.star.lerp(new THREE.Color(th.star), k); cur.ribbon.lerp(new THREE.Color(th.ribbon), k);
  un.uC1.value.copy(cur.a); un.uC2.value.copy(cur.b); un.uC3.value.copy(cur.c);
  scene.background.copy(cur.bg);
  scene.fog.color.copy(cur.fog);
  if (snow) snow.material.color.copy(cur.snow);
  if (starMesh) starMesh.material.color.copy(cur.star);
  if (ribbonMesh) ribbonMesh.material.color.copy(cur.ribbon);
  if (baubles) { baubles.material.color.copy(cur.a); if (baubles.material.emissive) baubles.material.emissive.copy(cur.b); }
  if (nebulaGroup) nebulaGroup.children.forEach(s => s.material.color.copy(cur.b));

  // 旋转（惯性 + 自动自转）
  U.rot.vx *= 0.915; U.rot.vy *= 0.915;
  U.rot.x = clamp(U.rot.x + U.rot.vx * dt * 60, -0.55, 0.55);
  U.rot.y += U.rot.vy * dt * 60;
  mainGroup.rotation.x = U.rot.x;
  mainGroup.rotation.y = U.rot.y + t * U.autoSpin;
  // 照片独立成组、不随树自转，保证相框始终正对镜头（悬浮环绕效果）

  // 缩放
  U.zoom = lerp(U.zoom, U.zoomTarget, clamp(dt * 4, 0, 1));
  const cy = fit ? fitCenterY : 0;
  camera.position.z = fitDist / U.zoom;
  camera.position.y = 1.6 + cy;
  camera.lookAt(0, cy, 0);

  // 树专属装饰（灯带 / 挂饰 / 顶星）随树形权重淡出，让星河与爱心更纯粹
  const ta = un.uWTree.value;
  if (starMesh) {
    starMesh.rotation.y = t * 0.55;
    starMesh.rotation.z = Math.sin(t * 0.8) * 0.12;
    const s = 1 + Math.sin(t * 2.1) * 0.07 + U.pulse * 0.12;
    starMesh.scale.setScalar(s);
    starMesh.material.opacity = 0.96 * ta * starGain;
    starMesh.visible = ta > 0.015 && starGain > 0.01;
    starGlow.material.opacity = (0.48 + Math.sin(t * 2.1) * 0.12 + U.pulse * 0.12) * ta * starGain;
    starGlow.visible = ta > 0.015 && starGain > 0.01;
  }

  // 灯带流动光点
  if (ribbonMesh && ribbonDots.length) {
    const curve = ribbonMesh.userData.curve;
    ribbonDots.forEach((s) => {
      const p = curve.getPointAt((t * 0.065 + s.userData.offset) % 1);
      s.position.copy(p);
      s.material.color.copy(cur.star);
      s.material.opacity = ta * decorGain;
      s.visible = U.ribbon && ta > 0.015 && decorGain > 0.01;
    });
    ribbonMesh.material.opacity = 0.5 * ta * decorGain;
    ribbonMesh.visible = U.ribbon && ta > 0.015 && decorGain > 0.01;
  }

  if (baubles) {
    baubles.visible = U.baubles && ta > 0.015 && decorGain > 0.01;
    baubles.material.opacity = ta * decorGain;
  }
  if (nebulaGroup) nebulaGroup.visible = U.nebula;
  if (starfield) starfield.rotation.y = t * 0.006;

  // 飘雪
  if (snow) {
    snow.visible = U.snow;
    if (U.snow) {
      const p = snow.geometry.attributes.position;
      const vel = snow.userData.vel;
      for (let i = 0; i < vel.length; i++) {
        let y = p.getY(i) - vel[i] * dt * 1.9;
        let x = p.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.28;
        if (y < -11) { y = rand(16, 21); x = rand(-26, 26); }
        p.setY(i, y); p.setX(i, x);
      }
      p.needsUpdate = true;
    }
  }

  updatePhotos(dt);
}

export function render() {
  if (!renderer) return;
  if (useComposer && composer) composer.render();
  else renderer.render(scene, camera);
}

/* ------------------------------------------------------------------
   截图导出（带标题水印）
   ------------------------------------------------------------------ */
export function snapshot() {
  try {
    render(); // 保证 buffer 是最新一帧
    const src = renderer.domElement;
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const W = c.width, H = c.height;
    // 顶部渐变 + 标题
    const g = x.createLinearGradient(0, 0, 0, H * 0.28);
    g.addColorStop(0, 'rgba(4,6,12,.68)'); g.addColorStop(1, 'rgba(4,6,12,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H * 0.28);
    x.textAlign = 'center';
    x.fillStyle = '#ffe9bd';
    x.font = `${Math.round(W * 0.038)}px "Cinzel", "Songti SC", serif`;
    x.shadowColor = 'rgba(255,205,130,.8)'; x.shadowBlur = 26;
    x.fillText(U.wish, W / 2, H * 0.105);
    x.shadowBlur = 0;
    x.fillStyle = 'rgba(226,213,190,.86)';
    x.font = `${Math.round(W * 0.014)}px "Microsoft YaHei", sans-serif`;
    x.fillText(U.sub, W / 2, H * 0.152);
    x.textAlign = 'right';
    x.fillStyle = 'rgba(190,175,150,.6)';
    x.font = `${Math.round(W * 0.0105)}px "Microsoft YaHei", sans-serif`;
    x.fillText('星穹流光 · ' + new Date().toLocaleDateString('zh-CN'), W - W * 0.025, H - H * 0.022);
    return c.toDataURL('image/png');
  } catch (e) {
    logError('截图', e);
    return null;
  }
}

export function getRendererInfo() {
  if (!renderer) return '—';
  const d = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
  return d ? renderer.getContext().getParameter(d.UNMASKED_RENDERER_WEBGL) : 'WebGL';
}
