/* ============================================================
   gesture.js — MediaPipe 21 点手势 + One-Euro 滤波 + 动作状态机
   ============================================================ */
import {
  $, U, THEMES, asset, clamp, bus, logError, setForm, nextTheme
} from './core.js';
import { fireworks } from './effects.js';

let video, preview, pctx, landmarker = null;
let predicting = false, lastVideoTime = -1;
let cand = null, candCount = 0;
const STABLE = 5;
const COOLDOWN = {
  tree: 900, scatter: 900, heart: 1400, galaxy: 1400,
  theme: 1500, snow: 1500, fireworks: 1200, photo: 1400
};
const lastFire = Object.create(null);
const GESTURE_NAMES = {
  tree: '✊ 握拳 → 聚树', scatter: '🖐 张手 → 星尘', heart: '💗 比心 → 爱心',
  galaxy: '🌀 星河', theme: '☝ 1指 → 切主题', snow: '✌ 2指 → 飘雪',
  fireworks: '🤟 3指 → 烟花', photo: '👌 捏合 → 看照片', none: '—'
};

/* ---------------- One-Euro Filter ---------------- */
class Lowpass {
  constructor() { this.s = null; }
  filter(x, a) { this.s = this.s === null ? x : a * x + (1 - a) * this.s; return this.s; }
  reset() { this.s = null; }
}
class OneEuro {
  constructor(freq = 30, mincutoff = 1.0, beta = 0.010, dcutoff = 1.0) {
    this.freq = freq; this.min = mincutoff; this.beta = beta; this.dc = dcutoff;
    this.x = new Lowpass(); this.dx = new Lowpass();
    this.prev = null; this.lastT = null;
  }
  alpha(c) { const tau = 1 / (2 * Math.PI * c), te = 1 / this.freq; return 1 / (1 + tau / te); }
  filter(v, t) {
    if (this.lastT !== null && t > this.lastT) this.freq = clamp(1 / (t - this.lastT), 1, 120);
    this.lastT = t;
    const d = this.prev === null ? 0 : (v - this.prev) * this.freq;
    const ed = this.dx.filter(d, this.alpha(this.dc));
    const cut = this.min + this.beta * Math.abs(ed);
    this.prev = v;
    return this.x.filter(v, this.alpha(cut));
  }
  reset() { this.x.reset(); this.dx.reset(); this.prev = null; this.lastT = null; }
}
const fx = new OneEuro(30, 1.1, 0.012), fy = new OneEuro(30, 1.1, 0.012);
const froll = new OneEuro(30, 0.9, 0.008), fpinch = new OneEuro(30, 1.0, 0.010);
let lastRoll = null;

/* ---------------- 手势分类 ---------------- */
function classify(lm) {
  const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
  const palm = Math.max(d(0, 9), 1e-6);
  let ext = 0;
  [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip]) => {
    if (d(tip, 0) > d(pip, 0) * 1.19) ext++;
  });
  const thumb = d(4, 0) > d(2, 0) * 1.10;
  const pinch = d(4, 8) / palm;
  const ok = pinch < 0.46 && ext >= 3;
  const roll = Math.atan2(lm[17].y - lm[5].y, lm[17].x - lm[5].x);
  return { ext, thumb, pinch, ok, roll, palm };
}

function decide(g) {
  if (g.pinch < 0.31 && g.ext <= 1) return 'photo';
  if (g.ok) return 'heart';
  if (g.ext === 0 && !g.thumb) return 'tree';
  if (g.ext === 1) return 'theme';
  if (g.ext === 2) return 'snow';
  if (g.ext === 3) return 'fireworks';
  if (g.ext === 4 && !g.thumb) return 'heart';
  if (g.ext >= 4 && g.thumb) return 'scatter';
  return null;
}

function apply(act) {
  const now = performance.now();
  if (now - (lastFire[act] || 0) < (COOLDOWN[act] || 1000)) return;
  lastFire[act] = now;
  switch (act) {
    case 'tree': setForm('tree'); break;
    case 'scatter': setForm('scatter'); break;
    case 'heart': setForm('heart'); break;
    case 'galaxy': setForm('galaxy'); break;
    case 'theme':
      nextTheme();
      bus.emit('toast', '🎨 主题：' + THEMES[U.theme].name);
      break;
    case 'snow':
      U.snow = !U.snow;
      bus.emit('toggle', 'snow', U.snow);
      bus.emit('toast', U.snow ? '❄ 飘雪开启' : '❄ 飘雪关闭');
      break;
    case 'fireworks': fireworks(3); break;
    case 'photo': bus.emit('grab-photo'); break;
  }
  U.camera.gesture = GESTURE_NAMES[act] || act;
}

/* ---------------- 摄像头预览 + 骨架 ---------------- */
const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]
];
let lastLM = null;
function drawPreview() {
  if (!pctx || !video || video.readyState < 2) return;
  const W = preview.width, H = preview.height;
  pctx.save();
  pctx.clearRect(0, 0, W, H);
  pctx.translate(W, 0); pctx.scale(-1, 1);
  pctx.drawImage(video, 0, 0, W, H);
  if (lastLM) {
    pctx.strokeStyle = 'rgba(255,214,150,.85)'; pctx.lineWidth = 1.2;
    pctx.beginPath();
    CONNECTIONS.forEach(([a, b]) => {
      pctx.moveTo(lastLM[a].x * W, lastLM[a].y * H);
      pctx.lineTo(lastLM[b].x * W, lastLM[b].y * H);
    });
    pctx.stroke();
    pctx.fillStyle = '#fff0c8';
    for (let i = 0; i < lastLM.length; i++) {
      pctx.beginPath();
      pctx.arc(lastLM[i].x * W, lastLM[i].y * H, i % 4 === 0 ? 2.2 : 1.5, 0, Math.PI * 2);
      pctx.fill();
    }
  }
  pctx.restore();
}

/* ---------------- 模型 ---------------- */
async function initModel() {
  try {
    U.camera.model = '加载中…';
    const url = new URL('../vendor/mediapipe/vision_bundle.mjs', import.meta.url).href;
    const MP = await import(url);
    const vision = await MP.FilesetResolver.forVisionTasks(asset('vendor/mediapipe/wasm'));
    const opts = (delegate) => ({
      baseOptions: { modelAssetPath: asset('vendor/hand_landmarker.task'), delegate },
      runningMode: 'VIDEO', numHands: 1,
      minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5
    });
    try {
      landmarker = await MP.HandLandmarker.createFromOptions(vision, opts('GPU'));
      U.camera.model = 'GPU 就绪';
    } catch (gpuErr) {
      landmarker = await MP.HandLandmarker.createFromOptions(vision, opts('CPU'));
      U.camera.model = 'CPU 就绪';
    }
    return true;
  } catch (e) {
    U.camera.model = '模型加载失败';
    U.camera.err = String((e && e.message) || e);
    logError('手势模型', e);
    return false;
  }
}

/* ---------------- 预测循环 ---------------- */
function loopPredict() {
  if (predicting) return;
  predicting = true;
  const tick = () => {
    if (!U.camera.ready) { predicting = false; return; }
    try {
      if (video && video.readyState >= 2 && landmarker && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const res = landmarker.detectForVideo(video, performance.now());
        const hands = (res && res.landmarks) ? res.landmarks : [];
        U.camera.frames++;
        if (hands.length) {
          const lm = hands[0];
          lastLM = lm;
          const g = classify(lm);
          U.camera.hand = true;
          U.camera.ext = g.ext;
          U.camera.pinch = g.pinch.toFixed(2);

          const t = performance.now() / 1000;
          // 镜像 x，让手往右移动时视角往右转
          const px = fx.filter(1 - lm[9].x, t);
          const py = fy.filter(lm[9].y, t);
          const roll = froll.filter(g.roll, t);
          const pinch = fpinch.filter(g.pinch, t);

          // 掌心位置 → 惯性视角旋转
          const mx = (px - 0.5) * 2, my = (py - 0.5) * 2;
          U.rot.vy += (mx * 0.014 - U.rot.vy) * 0.10;
          U.rot.vx += (-my * 0.006 - U.rot.vx) * 0.10;

          // 握拳 6DOF：手腕滚转增量驱动额外旋转
          if (g.ext === 0 && lastRoll !== null) {
            let dr = roll - lastRoll;
            if (dr > Math.PI) dr -= Math.PI * 2;
            if (dr < -Math.PI) dr += Math.PI * 2;
            U.rot.vy += clamp(dr, -0.5, 0.5) * 0.055;
            U.rot.vx += clamp(dr, -0.5, 0.5) * 0.012;
          }
          lastRoll = roll;

          // 稳定帧去抖
          const act = decide({ ...g, pinch });
          if (act === cand) candCount++;
          else { cand = act; candCount = 1; }
          if (act && candCount >= STABLE) { apply(act); candCount = 0; }
          if (!act) U.camera.gesture = GESTURE_NAMES.none;
        } else {
          U.camera.hand = false;
          U.camera.gesture = GESTURE_NAMES.none;
          lastLM = null;
          lastRoll = null;
        }
      }
    } catch (e) {
      U.camera.err = String((e && e.message) || e);
    }
    drawPreview();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------------- 对外接口 ---------------- */
export function init() {
  video = $('#cam');
  preview = $('#cam-preview');
  pctx = preview ? preview.getContext('2d') : null;
  U.camera.model = '未开启（鼠标/键盘可用）';
  return true;
}

export async function startCamera() {
  if (U.camera.ready) return true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    U.camera.model = '浏览器不支持摄像头';
    U.camera.err = '需要 http:// 或 https:// 环境';
    bus.emit('toast', '⚠ 当前环境不支持摄像头，已降级为鼠标/键盘');
    return false;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    video.srcObject = stream;
    try { await video.play(); } catch (e) { /* 自动播放可能被拦，仍可检测 */ }
    U.camera.ready = true;
    U.camera.err = '';
    await initModel();
    loopPredict();
    bus.emit('camera', true);
    bus.emit('toast', '📷 摄像头已连接 · 手势控制启用');
    return true;
  } catch (e) {
    U.camera.ready = false;
    U.camera.err = String((e && e.message) || e);
    U.camera.model = '未授权（鼠标/键盘可用）';
    bus.emit('toast', '⚠ 摄像头未授权，已自动降级为鼠标/键盘');
    return false;
  }
}

export function state() { return U.camera; }
