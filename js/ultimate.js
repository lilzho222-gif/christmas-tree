/* ============================================================
   ultimate.js — 入口：按顺序装配模块并驱动主循环
   任一模块异常都被隔离，3D 主场景始终保证可用
   ============================================================ */
import { U, PARAMS, bus, logError, clamp, fmt } from './core.js';
import * as scene from './scene.js';
import * as effects from './effects.js';
import * as audio from './audio.js';
import * as gesture from './gesture.js';
import * as ui from './ui.js';

let last = 0, fpsAcc = 0, fpsFrames = 0;

function fatal(e) {
  const f = document.getElementById('fatal');
  const m = document.getElementById('fatal-msg');
  if (m) m.textContent = String((e && e.stack) || (e && e.message) || e) +
    '\n\n请确认：使用 Chrome / Edge，通过 http:// 访问，且显卡支持 WebGL。';
  if (f) f.classList.add('show');
  console.error('[星穹] 致命错误', e);
}

function safe(name, fn) {
  try { fn(); } catch (e) { logError(name, e); }
}

function loop(now) {
  const raw = last ? (now - last) / 1000 : 0.016;
  last = now;
  const dt = clamp(raw, 0.001, 0.05);
  U.dt = dt;
  U.time += dt;
  U.frame++;

  fpsAcc += raw; fpsFrames++;
  if (fpsAcc >= 0.5) {
    U.fps = fpsFrames / fpsAcc;
    fpsAcc = 0; fpsFrames = 0;
  }

  safe('audio.update', () => audio.update(dt));
  safe('scene.update', () => scene.update(dt));
  safe('effects.update', () => effects.update(dt));
  safe('ui.update', () => ui.update(dt));
  safe('scene.render', () => scene.render());

  requestAnimationFrame(loop);
}

function boot() {
  try {
    scene.init();
  } catch (e) {
    fatal(e);
    return;
  }
  safe('effects.init', () => effects.init());
  safe('audio.init', () => audio.init());
  safe('gesture.init', () => gesture.init());
  safe('ui.init', () => ui.init());

  U.ready = true;
  window.__STARLIT_READY__ = true;
  window.__ULTIMATE__ = {
    U, scene, effects, audio, gesture, ui, bus, PARAMS,
    info: () => ({
      ready: U.ready, count: U.count, quality: U.quality,
      form: U.form, theme: U.theme, fps: U.fps,
      photos: U.photos.length, errors: U.errors,
      camera: U.camera, renderer: scene.getRendererInfo()
    })
  };
  console.log('[星穹] 全家桶启动完成 · 粒子 ' + fmt(U.count) + ' · 主题 ' + U.theme + ' · 形态 ' + U.form);
  requestAnimationFrame(loop);
}

boot();
