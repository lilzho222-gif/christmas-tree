/* ============================================================
   holiday.js — 首屏互动圣诞树
   进页面就看见树（未点亮）→ 点「点亮圣诞树」→ 星尘从四周收拢 →
   树顶星星亮起 → 浮出一张照片或一句祝福（约 3 秒，可重播）
   摄像头不是前置条件：只有点「开启手势」才申请权限。
   ============================================================ */
import {
  $, U, PARAMS, THEMES, clamp, lerp, logError, setForm
} from './core.js';
import * as scene from './scene.js';
import { startGesture, isRunning } from './holiday-gesture.js';

/* ---------------- 固定风格：深午夜蓝 / 暖香槟金 / 少量酒红 ---------------- */
const HOLIDAY_THEME = {
  id: 'holiday', name: '午夜·香槟', short: '午夜',
  a: '#f8dca6', b: '#e6b76c', c: '#fff4dc',
  bg: '#070b1c', fog: '#080d22', glow: '#f2cd8c',
  snow: '#e9eefb', star: '#fff2cc', ribbon: '#e9c27c'
};
const WINE = '#9c2a3f';
THEMES.push(HOLIDAY_THEME);
U.theme = THEMES.length - 1;

/* 未点亮时的亮度（树仍然看得见，只是暗着） */
const DIM_IDLE = 0.34;
const BLOOM_IDLE = 0.20, BLOOM_LIT = 0.34;

/* 取景：树冠 + 顶星 + 树底完整入镜，下方给文案与按钮留位置 */
const FIT = { halfW: 6.7, halfH: 10.0, centerY: 0.6, band: 0.74, top: 0.06 };

/* ---------------- 状态 ---------------- */
const S = {
  phase: 'idle',            // idle 未点亮 | lighting 点亮中 | lit 已点亮
  photos: [], photoIndex: 0,
  cardOpen: false,
  seq: null, ramps: [],
  gesture: 'off',           // off | on | fail
  wish: (PARAMS.wish || PARAMS.msg || '').trim() || '愿这一年的光，都为你亮着。',
  errors: []
};

/* ---------------- 小工具 ---------------- */
const el = {
  line: $('#line'), btn: $('#btn-light'), more: $('#more'),
  card: $('#card'), photoBox: $('#card-photo'), img: $('#card-img'),
  text: $('#card-text'), close: $('#card-close'), next: $('#card-next'),
  toast: $('#toast'), file: $('#file-photos'), video: $('#cam'),
  btnPhoto: $('#btn-photo'), btnGesture: $('#btn-gesture')
};

let toastTimer = 0;
function toast(msg, ms = 2600) {
  if (!el.toast) return;
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
}

function fatal(e) {
  const f = $('#fatal'), m = $('#fatal-msg');
  if (m) m.textContent = String((e && e.message) || e) +
    '\n\n请用 Chrome / Edge，通过 http:// 访问（不要直接双击 html 文件）。';
  if (f) f.classList.add('show');
  console.error('[holiday] 致命错误', e);
}

function ramp(from, to, dur, apply) { S.ramps.push({ from, to, dur, t: 0, apply }); }

function updateUI() {
  if (!el.btn) return;
  if (S.phase === 'idle') { el.btn.textContent = '点亮圣诞树'; el.btn.disabled = false; el.btn.classList.remove('lit'); }
  else if (S.phase === 'lighting') { el.btn.textContent = '点亮中…'; el.btn.disabled = true; }
  else { el.btn.textContent = '重播'; el.btn.disabled = false; el.btn.classList.add('lit'); }
  if (el.btnGesture) {
    el.btnGesture.textContent = S.gesture === 'on' ? '手势已开启' : '开启手势';
  }
}

/* ---------------- 卡片：照片或祝福 ---------------- */
function refreshCard() {
  const has = S.photos.length > 0;
  if (el.photoBox) el.photoBox.hidden = !has;          // 没有照片就不出现相框
  if (has && el.img) el.img.src = S.photos[S.photoIndex].url;
  if (el.text) el.text.textContent = S.wish;
  if (el.next) el.next.hidden = S.photos.length < 2;
}
function openCard() {
  refreshCard();
  if (!el.card) return;
  requestAnimationFrame(() => el.card.classList.add('in'));
  S.cardOpen = true;
}
function closeCard() {
  if (!el.card) return;
  el.card.classList.remove('in');
  S.cardOpen = false;
}
function nextPhoto() {
  if (S.photos.length < 2) return;
  S.photoIndex = (S.photoIndex + 1) % S.photos.length;
  refreshCard();
}

/* ---------------- 点亮流程（约 2.85 秒） ---------------- */
function light() {
  if (S.phase === 'lighting') return;
  closeCard();
  S.phase = 'lighting';
  updateUI();
  S.seq = {
    t: 0, i: 0,
    steps: [
      { at: 0.00, fn: () => {                       // 星尘先散到四周
        scene.setMorphRate(7.5); setForm('scatter');
        scene.setDim(DIM_IDLE); scene.setStarGain(0); scene.setDecorGain(0);
        scene.setBloom(BLOOM_IDLE, 0.4, 0.45);
      } },
      { at: 0.42, fn: () => {                       // 从四周收拢成树，同时逐渐亮起
        scene.setMorphRate(2.2); setForm('tree');
        ramp(DIM_IDLE, 1, 1.25, v => { scene.setDim(v); scene.setBloom(lerp(BLOOM_IDLE, BLOOM_LIT, v), 0.4, 0.45); });
      } },
      { at: 1.72, fn: () => {                       // 树顶星星亮起
        ramp(0, 1, 0.45, v => scene.setStarGain(v));
        ramp(0, 1, 0.75, v => scene.setDecorGain(v));
        U.pulse = 1;
      } },
      { at: 2.08, fn: () => openCard() },           // 浮出照片或祝福
      { at: 2.85, fn: () => { S.phase = 'lit'; updateUI(); } }
    ]
  };
}

function resetIdle() {
  S.seq = null; S.ramps.length = 0;
  closeCard();
  scene.setMorphRate(2.6); setForm('tree');
  scene.setDim(DIM_IDLE); scene.setStarGain(0); scene.setDecorGain(0);
  scene.setBloom(BLOOM_IDLE, 0.4, 0.45);
  U.pulse = 0;
  S.phase = 'idle';
  updateUI();
}

function replay() { resetIdle(); light(); }

/* ---------------- 照片（次级入口） ---------------- */
function loadImage(url) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => res(true);
    im.onerror = () => res(false);
    im.src = url;
  });
}
async function addFiles(files) {
  const list = Array.from(files || []).filter(f => f.type && f.type.startsWith('image/'));
  if (!list.length) { toast('没有找到图片文件'); return; }
  let n = 0;
  for (const f of list) {
    const url = URL.createObjectURL(f);
    if (await loadImage(url)) { S.photos.push({ url, name: f.name }); n++; }
    else URL.revokeObjectURL(url);
  }
  if (!n) { toast('图片无法读取，仍显示祝福语'); return; }
  S.photoIndex = S.photos.length - n;
  toast('已换上 ' + n + ' 张照片');
  if (S.cardOpen) refreshCard();
}

/* ---------------- 手势（次级入口，绝不自动申请权限） ---------------- */
async function enableGesture() {
  if (isRunning()) { toast('手势已开启：张开手掌点亮，握拳关闭卡片'); return; }
  if (el.btnGesture) el.btnGesture.textContent = '正在开启…';
  const fail = () => {
    S.gesture = 'fail'; updateUI();
    toast('手势不可用，仍可点击操作', 3200);
  };
  try {
    await startGesture({
      video: el.video,
      onReady: () => {
        S.gesture = 'on'; updateUI();
        toast('手势已开启：张开手掌点亮，握拳关闭卡片', 3200);
      },
      onFail: fail,
      onAction: (act) => {
        if (act === 'open') { S.phase === 'idle' ? light() : replay(); }
        else if (act === 'fist') closeCard();
        else if (act === 'pinch') nextPhoto();
      }
    });
  } catch (e) {
    logError('开启手势', e);
    fail();                      // 任何意外都只降级提示，不影响主动画
  }
}

/* ---------------- 鼠标 / 触屏 / 键盘 ---------------- */
function isUI(t) {
  return !!(t && t.closest && t.closest('#stage, #card, #toast, button, a, input'));
}
function bindPointer() {
  let dragging = false, lx = 0, ly = 0;
  window.addEventListener('mousedown', e => {
    if (isUI(e.target)) return;
    dragging = true; lx = e.clientX; ly = e.clientY;
  });
  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    U.rot.vy += (e.clientX - lx) * 0.0017;
    U.rot.vx += (e.clientY - ly) * 0.0009;
    lx = e.clientX; ly = e.clientY;
  });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('wheel', e => {
    if (isUI(e.target)) return;
    e.preventDefault();
    U.zoomTarget = clamp(U.zoomTarget - e.deltaY * 0.0009, 0.85, 1.5);
  }, { passive: false });

  window.addEventListener('touchstart', e => {
    if (isUI(e.target) || !e.touches.length) return;
    dragging = true; lx = e.touches[0].clientX; ly = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', e => {
    if (!dragging || !e.touches.length) return;
    const t = e.touches[0];
    U.rot.vy += (t.clientX - lx) * 0.0021;
    U.rot.vx += (t.clientY - ly) * 0.0011;
    lx = t.clientX; ly = t.clientY;
  }, { passive: true });
  window.addEventListener('touchend', () => { dragging = false; });

  document.addEventListener('keydown', e => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'Enter' || e.key === ' ') {
      if (tag === 'BUTTON' || tag === 'A') return;      // 交给元素自身
      e.preventDefault();
      S.phase === 'idle' ? light() : replay();
    } else if (e.key === 'Escape') closeCard();
    else if (e.key === 'r' || e.key === 'R') replay();
  });
}

function bindUI() {
  if (el.btn) el.btn.addEventListener('click', () => { S.phase === 'idle' ? light() : replay(); });
  if (el.close) el.close.addEventListener('click', closeCard);
  if (el.next) el.next.addEventListener('click', nextPhoto);
  if (el.btnPhoto && el.file) el.btnPhoto.addEventListener('click', () => el.file.click());
  if (el.file) el.file.addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  if (el.btnGesture) el.btnGesture.addEventListener('click', enableGesture);
  window.addEventListener('resize', () => scene.setFit(FIT));
}

/* ---------------- 主循环 ---------------- */
let lastS = 0;
function loop(now) {
  const nowS = now / 1000;
  // wall：真实经过的时间。点亮流程必须按真实时间走，保证低帧率设备也是约 3 秒完成。
  // 只有间隔超过 1.5 秒才视为标签页被挂起，回来后不瞬间跳到结尾。
  const rawGap = lastS ? nowS - lastS : 0.016;
  const wall = rawGap > 1.5 ? 0.016 : rawGap;
  lastS = nowS;
  // dt：给旋转惯性等物理量用的安全步长，避免低帧率下数值发散。
  const dt = clamp(wall, 0.001, 0.05);
  U.dt = dt; U.time += dt; U.frame++;

  if (S.seq) {
    S.seq.t += wall;
    while (S.seq && S.seq.i < S.seq.steps.length && S.seq.t >= S.seq.steps[S.seq.i].at) {
      const st = S.seq.steps[S.seq.i++];
      try { st.fn(); } catch (e) { logError('点亮流程', e); }
    }
    if (S.seq && S.seq.i >= S.seq.steps.length) S.seq = null;
  }
  if (S.ramps.length) {
    S.ramps = S.ramps.filter(r => {
      r.t += wall;
      const k = clamp(r.t / r.dur, 0, 1);
      try { r.apply(lerp(r.from, r.to, k)); } catch (e) { logError('渐变', e); }
      return k < 1;
    });
  }
  if (U.pulse > 0.001) U.pulse *= Math.pow(0.02, dt); else U.pulse = 0;

  try { scene.update(dt); } catch (e) { logError('scene.update', e); }
  try { scene.render(); } catch (e) { logError('scene.render', e); }
  requestAnimationFrame(loop);
}

/* ---------------- 启动 ---------------- */
function boot() {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if (mobile && U.quality === 'low') U.quality = 'medium';

  try {
    scene.init();
  } catch (e) { fatal(e); return; }

  U.autoSpin = 0.05; U.rhythm = 1; U.snow = true; U.ribbon = true; U.baubles = true;
  scene.setFit(FIT);
  scene.setMorphRate(2.6);
  scene.setDim(DIM_IDLE);
  scene.setStarGain(0);
  scene.setDecorGain(0);
  scene.setAccent(WINE, 0.85);
  scene.setBloom(BLOOM_IDLE, 0.4, 0.45);

  bindUI();
  bindPointer();
  updateUI();
  refreshCard();

  U.ready = true;
  window.__HOLIDAY_READY__ = true;
  window.__HOLIDAY__ = {
    S, U, scene,
    light, replay, closeCard, nextPhoto, enableGesture,
    info: () => ({
      phase: S.phase, cardOpen: S.cardOpen,
      cardHasPhoto: !!(el.photoBox && !el.photoBox.hidden),
      photos: S.photos.length, gesture: S.gesture,
      count: U.count, quality: U.quality, form: U.form,
      fitDist: scene.getFitDist(), errors: U.errors.slice(),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      overflowY: document.documentElement.scrollHeight > window.innerHeight
    })
  };
  requestAnimationFrame(loop);
}

boot();
