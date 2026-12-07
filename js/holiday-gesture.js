/* ============================================================
   holiday-gesture.js — 首屏可选手势
   只在用户主动点「开启手势」后才申请摄像头；任何一步失败都只回调 onFail，
   主舞台动画不受影响。
   ============================================================ */
import { asset } from './core.js';

let video = null, landmarker = null, running = false;
let cand = null, candCount = 0, lastVideoTime = -1, lastFire = 0;
const STABLE = 6;          // 连续稳定帧数
const COOLDOWN = 1300;     // 同一动作最小间隔（ms）

function classify(lm) {
  const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
  const palm = Math.max(d(0, 9), 1e-6);
  let ext = 0;
  [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip]) => {
    if (d(tip, 0) > d(pip, 0) * 1.19) ext++;
  });
  const thumb = d(4, 0) > d(2, 0) * 1.10;
  const pinch = d(4, 8) / palm;
  return { ext, thumb, pinch };
}

function decide(g) {
  if (g.pinch < 0.30 && g.ext <= 1) return 'pinch';   // 👌 捏合 → 下一张照片
  if (g.ext >= 4 && g.thumb) return 'open';            // 🖐 张手 → 点亮 / 重播
  if (g.ext === 0 && !g.thumb) return 'fist';          // ✊ 握拳 → 关闭卡片
  return null;
}

async function loadModel() {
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
  } catch (gpuErr) {
    landmarker = await MP.HandLandmarker.createFromOptions(vision, opts('CPU'));
  }
}

/* 超时保护：getUserMedia 在没有摄像头 / 权限被拦的设备上可能一直挂起，
   必须自己兜住，否则用户点了「开启手势」永远等不到反馈。 */
function withTimeout(promise, ms, tag) {
  let timer = 0;
  const guard = new Promise((_, rej) => {
    timer = setTimeout(() => rej(new Error(tag + ' timeout')), ms);
  });
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer));
}

/**
 * 启动手势。成功返回 true；失败返回 false 并调用 onFail(reason)。
 * reason: 'unsupported' | 'denied' | 'model'
 */
export async function startGesture({ video: v, onAction, onReady, onFail }) {
  if (running) return true;
  video = v;
  if (!video || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    onFail && onFail('unsupported');
    return false;
  }
  let stream = null;
  try {
    stream = await withTimeout(navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    }), 8000, 'camera');
  } catch (e) {
    onFail && onFail('denied');
    return false;
  }
  try {
    video.srcObject = stream;
    try { await video.play(); } catch (e) { /* 自动播放被拦不影响逐帧检测 */ }
    await withTimeout(loadModel(), 25000, 'model');
  } catch (e) {
    try { stream.getTracks().forEach(t => t.stop()); } catch (e2) { /* ignore */ }
    try { video.srcObject = null; } catch (e3) { /* ignore */ }
    onFail && onFail('model');
    return false;
  }

  running = true;
  onReady && onReady();

  const tick = () => {
    if (!running) return;
    try {
      if (video.readyState >= 2 && landmarker && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const res = landmarker.detectForVideo(video, performance.now());
        const hands = res && res.landmarks;
        if (hands && hands.length) {
          const act = decide(classify(hands[0]));
          if (act === cand) candCount++;
          else { cand = act; candCount = 1; }
          const now = performance.now();
          if (act && candCount >= STABLE && now - lastFire > COOLDOWN) {
            candCount = 0; lastFire = now;
            onAction && onAction(act);
          }
        } else {
          cand = null; candCount = 0;
        }
      }
    } catch (e) { /* 单帧识别失败不影响主流程 */ }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return true;
}

export function isRunning() { return running; }
