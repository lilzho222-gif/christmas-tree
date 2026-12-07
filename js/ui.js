/* ============================================================
   ui.js — 界面绑定 / 启动门 / 快捷键 / 鼠标触屏 / 诊断 / 导出
   ============================================================ */
import {
  $, $$, U, PARAMS, THEMES, FORMS, FORM_NAMES, QUALITY_NAMES,
  bus, clamp, fmt, setForm, setTheme, nextTheme, logError, asset
} from './core.js';
import * as scene from './scene.js';
import * as effects from './effects.js';
import * as audio from './audio.js';
import * as gesture from './gesture.js';

let toastTimer = null, diagTimer = 0, demoT = 0;
let dragging = false, moved = false, lx = 0, ly = 0;

const isUI = (t) => !!(t && t.closest && t.closest(
  '#panel,#dock,#gate.hide,#statusbar,#hero .wish-edit,#diag,#cam-wrap,#toast,#fatal,input,select,button,a'
));

export function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

/* ---------------- 状态栏与按钮同步 ---------------- */
function refresh() {
  const f = $('#st-form'), th = $('#st-theme'), c = $('#st-count'), cam = $('#st-cam');
  if (f) f.textContent = FORM_NAMES[U.form];
  if (th) th.textContent = THEMES[U.theme].name;
  if (c) c.textContent = fmt(U.count);
  if (cam) cam.textContent = U.camera.ready ? (U.camera.hand ? '识别中' : '已连接') : '未开启';
  $$('[data-form]').forEach(b => b.classList.toggle('on', b.dataset.form === U.form));
  $$('[data-theme]').forEach(b => b.classList.toggle('on', Number(b.dataset.theme) === U.theme));
  $$('[data-toggle]').forEach(b => b.classList.toggle('on', !!U[b.dataset.toggle]));
  const pc = $('#photo-count');
  if (pc) pc.textContent = U.photos.length + ' 张';
  const mb = $('#btn-musicbox');
  if (mb) mb.classList.toggle('on', audio.isBoxOn());
  const bb = $('#btn-bgm-play');
  if (bb) bb.classList.toggle('on', audio.isBgmPlaying());
  const db = $('#btn-diag');
  if (db) db.classList.toggle('on', U.diagVisible);
  const cw = $('#cam-wrap');
  if (cw) cw.style.bottom = U.diagVisible ? '272px' : '78px';
}

/* ---------------- 启动门 ---------------- */
function hideGate() {
  U.gateOpen = false;
  const g = $('#gate');
  if (g) g.classList.add('hide');
  audio.resume();
}
function openGate() {
  if (PARAMS.demo || !PARAMS.gate) { hideGate(); return; }
  $('#gate-cam').addEventListener('click', async () => {
    hideGate();
    await gesture.startCamera();
    refresh();
  });
  $('#gate-skip').addEventListener('click', () => { hideGate(); refresh(); });
}

/* ---------------- 祝福语 ---------------- */
function applyWish(main, sub) {
  U.wish = (main ?? $('#wish-field').value).trim() || U.wish;
  U.sub = (sub ?? $('#sub-field').value).trim() || U.sub;
  $('#wish-title').textContent = U.wish;
  $('#wish-sub').textContent = U.sub;
  $('#wish-field').value = U.wish;
  $('#sub-field').value = U.sub;
  $('#wish-input').value = U.wish;
  $('#sub-input').value = U.sub;
  document.title = U.wish + ' · 星穹流光';
  toast('✍ 祝福语已更新');
}

/* ---------------- 截图 ---------------- */
function saveShot() {
  const url = scene.snapshot();
  if (!url) { toast('⚠ 截图失败，请查看诊断'); return; }
  const a = document.createElement('a');
  a.href = url;
  a.download = '星穹流光-' + Date.now() + '.png';
  document.body.appendChild(a); a.click(); a.remove();
  toast('💾 成品图已保存');
}

/* ---------------- 鼠标 / 触屏 ---------------- */
function bindPointer() {
  window.addEventListener('mousedown', (e) => {
    if (isUI(e.target)) return;
    dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    U.rot.vy += dx * 0.0017;
    U.rot.vx += dy * 0.0009;
  });
  window.addEventListener('mouseup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved && !isUI(e.target)) handleTap();
  });
  window.addEventListener('wheel', (e) => {
    if (isUI(e.target)) return;
    e.preventDefault();
    U.zoomTarget = clamp(U.zoomTarget - e.deltaY * 0.0009, 0.55, 2.5);
  }, { passive: false });

  window.addEventListener('touchstart', (e) => {
    if (isUI(e.target) || !e.touches.length) return;
    dragging = true; moved = false;
    lx = e.touches[0].clientX; ly = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (!dragging || !e.touches.length) return;
    const t = e.touches[0];
    const dx = t.clientX - lx, dy = t.clientY - ly;
    lx = t.clientX; ly = t.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    U.rot.vy += dx * 0.0021;
    U.rot.vx += dy * 0.0011;
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved && !isUI(e.target)) handleTap();
  });
}

function handleTap() {
  if (U.focus) { U.focus = false; return; }
  if (U.photos.length) { scene.cyclePhoto(1); return; }
  const i = (FORMS.indexOf(U.form) + 1) % FORMS.length;
  setForm(FORMS[i]);
  toast('✨ ' + FORM_NAMES[FORMS[i]]);
}

/* ---------------- 快捷键 ---------------- */
function bindKeys() {
  document.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase();
    switch (k) {
      case '1': setForm('tree'); toast('🌲 九层垂枝树'); break;
      case '2': setForm('galaxy'); toast('🌀 三臂螺旋星河'); break;
      case '3': setForm('heart'); toast('💗 3D 心跳爱心'); break;
      case '4': setForm('scatter'); toast('✨ 满天星尘'); break;
      case 'q': nextTheme(); toast('🎨 ' + THEMES[U.theme].name); break;
      case 'f': effects.fireworks(3); break;
      case 'g': effects.finale(); break;
      case 'n': U.snow = !U.snow; bus.emit('toggle', 'snow', U.snow); toast(U.snow ? '❄ 飘雪开' : '❄ 飘雪关'); break;
      case 'm': toast(audio.toggleBox() ? '🔔 八音盒播放' : '🔔 八音盒关闭'); refresh(); break;
      case 'p': if (!scene.cyclePhoto(1)) toast('🖼 还没有照片，请先上传'); break;
      case 'd': U.diagVisible = !U.diagVisible; $('#diag').classList.toggle('show', U.diagVisible); refresh(); break;
      case 'h': U.uiHidden = !U.uiHidden; document.body.classList.toggle('ui-hidden', U.uiHidden); break;
      case 'e': document.body.classList.toggle('editing'); break;
      case 's': saveShot(); break;
      case 'r': location.reload(); break;
      case ' ': audio.toggleBgm().then(ok => { toast(ok ? '▶ BGM 播放' : '⏸ BGM 暂停'); refresh(); }); e.preventDefault(); break;
      case '+': case '=': U.zoomTarget = clamp(U.zoomTarget + 0.15, 0.55, 2.5); break;
      case '-': U.zoomTarget = clamp(U.zoomTarget - 0.15, 0.55, 2.5); break;
      default: return;
    }
  });
}

/* ---------------- 控件绑定 ---------------- */
function bindControls() {
  // 形态 / 主题 / 特效
  $$('[data-form]').forEach(b => b.addEventListener('click', () => {
    setForm(b.dataset.form); toast('✨ ' + FORM_NAMES[b.dataset.form]);
  }));
  $$('[data-theme]').forEach(b => b.addEventListener('click', () => {
    setTheme(Number(b.dataset.theme)); toast('🎨 ' + THEMES[U.theme].name);
  }));
  $$('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.toggle;
    U[k] = !U[k];
    bus.emit('toggle', k, U[k]);
    toast((U[k] ? '✅ 开启 ' : '⭕ 关闭 ') + b.textContent.trim());
    refresh();
  }));

  $('#panel-head').addEventListener('click', () => {
    U.panelOpen = !U.panelOpen;
    $('#panel').classList.toggle('collapsed', !U.panelOpen);
    $('#panel-toggle').textContent = U.panelOpen ? '−' : '+';
  });

  // 烟花
  $('#btn-firework').addEventListener('click', () => effects.fireworks(3));
  $('#btn-finale').addEventListener('click', () => effects.finale());

  // 音乐
  $('#btn-musicbox').addEventListener('click', () => { toast(audio.toggleBox() ? '🔔 八音盒播放' : '🔔 八音盒关闭'); refresh(); });
  $('#btn-bgm-play').addEventListener('click', () => {
    audio.toggleBgm().then(ok => { toast(ok ? '▶ BGM 播放' : '⏸ BGM 暂停'); refresh(); });
  });
  $('#btn-upload-bgm').addEventListener('click', () => $('#file-bgm').click());
  $('#file-bgm').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) audio.toggleBgm(f).then(ok => { toast(ok ? '🎵 已播放：' + f.name : '⚠ 音乐播放失败'); refresh(); });
    e.target.value = '';
  });
  const vol = $('#vol');
  vol.addEventListener('input', () => {
    audio.setVolume(Number(vol.value) / 100);
    $('#v-vol').textContent = vol.value;
  });
  const rh = $('#rhythm');
  rh.addEventListener('input', () => {
    U.rhythm = Number(rh.value) / 100;
    $('#v-rhythm').textContent = rh.value;
  });

  // 照片
  $('#btn-upload-photos').addEventListener('click', () => $('#file-photos').click());
  $('#btn-upload-folder').addEventListener('click', () => $('#file-folder').click());
  const addFiles = async (files) => {
    const imgs = Array.from(files).filter(f => f.type && f.type.startsWith('image/'));
    if (!imgs.length) { toast('⚠ 没有找到图片文件'); return; }
    let n = 0;
    for (const f of imgs) {
      const url = URL.createObjectURL(f);
      if (await scene.addPhotoURL(url, f.name)) n++;
      else URL.revokeObjectURL(url);
    }
    toast('🖼 已挂上 ' + n + ' 张照片');
    refresh();
  };
  $('#file-photos').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  $('#file-folder').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  $('#btn-photo-prev').addEventListener('click', () => { if (!scene.cyclePhoto(-1)) toast('🖼 还没有照片'); });
  $('#btn-photo-next').addEventListener('click', () => { if (!scene.cyclePhoto(1)) toast('🖼 还没有照片'); });
  $('#btn-photo-clear').addEventListener('click', () => { scene.clearPhotos(); toast('🗑 照片已清除'); refresh(); });

  // 祝福语
  $('#btn-wish').addEventListener('click', () => applyWish());
  $('#btn-wish-inline').addEventListener('click', () => applyWish($('#wish-input').value, $('#sub-input').value));

  // 画质
  const sel = $('#quality-select');
  sel.value = U.quality;
  $('#btn-quality-apply').addEventListener('click', () => {
    scene.rebuild(sel.value);
    toast('⚙ 已重建为 ' + QUALITY_NAMES[sel.value] + ' 粒子');
    refresh();
  });

  // 手势 / 诊断
  $('#btn-camera').addEventListener('click', async () => { await gesture.startCamera(); refresh(); });
  $('#btn-diag').addEventListener('click', () => {
    U.diagVisible = !U.diagVisible;
    $('#diag').classList.toggle('show', U.diagVisible);
    refresh();
  });
  $('#btn-cam-preview').addEventListener('click', () => {
    $('#cam-wrap').classList.toggle('show');
    if (!$('#cam-wrap').classList.contains('show')) toast('🖼 摄像头预览已隐藏');
  });
  $('#btn-reload').addEventListener('click', () => location.reload());

  // 导出
  $('#btn-shot').addEventListener('click', saveShot);
  $('#btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) (document.documentElement.requestFullscreen || (() => {})).call(document.documentElement).catch?.(() => {});
    else document.exitFullscreen && document.exitFullscreen();
  });

  // 底部快捷条
  $('#dock-theme').addEventListener('click', () => { nextTheme(); toast('🎨 ' + THEMES[U.theme].name); });
  $('#dock-firework').addEventListener('click', () => effects.fireworks(3));
  $('#dock-snow').addEventListener('click', () => { U.snow = !U.snow; bus.emit('toggle', 'snow', U.snow); refresh(); });
  $('#dock-music').addEventListener('click', () => { toast(audio.toggleBox() ? '🔔 八音盒播放' : '🔔 八音盒关闭'); refresh(); });
  $('#dock-photo').addEventListener('click', () => { if (!scene.cyclePhoto(1)) toast('🖼 还没有照片，请先上传'); });
  $('#dock-diag').addEventListener('click', () => {
    U.diagVisible = !U.diagVisible;
    $('#diag').classList.toggle('show', U.diagVisible);
    refresh();
  });
  $('#dock-hide').addEventListener('click', () => {
    U.uiHidden = !U.uiHidden;
    document.body.classList.toggle('ui-hidden', U.uiHidden);
  });
  $('#dock-shot').addEventListener('click', saveShot);
}

/* ---------------- 诊断文本 ---------------- */
function updateDiag() {
  if (!U.diagVisible) return;
  const c = U.camera;
  const a = audio.state();
  const rows = [
    ['摄像头', c.ready ? '已连接' : '未开启 / 未授权'],
    ['识别模型', c.model],
    ['检测到手', c.hand ? '是' : '否'],
    ['伸直手指', c.ext + ' 根'],
    ['捏合比', c.pinch],
    ['当前手势', c.gesture],
    ['识别帧数', c.frames],
    ['帧率', U.fps.toFixed(0) + ' FPS'],
    ['粒子数', fmt(U.count) + ' · ' + QUALITY_NAMES[U.quality]],
    ['当前形态', FORM_NAMES[U.form]],
    ['当前主题', THEMES[U.theme].name],
    ['音频', a.ctx + ' / 八音盒 ' + a.box + ' / BGM ' + a.bgm],
    ['音乐律动', U.pulse.toFixed(3)],
    ['错误', c.err || (U.errors.length ? U.errors.join(' | ') : '无')]
  ];
  $('#diag').textContent = rows.map(r => r[0].padEnd(6, '　') + ' ' + r[1]).join('\n');
}

/* ---------------- 每帧 ---------------- */
export function update(dt) {
  diagTimer += dt;
  if (diagTimer > 0.22) { diagTimer = 0; updateDiag(); refresh(); }
  if (U.demoCycle) {
    demoT += dt;
    if (demoT > 9) {
      demoT = 0;
      const seq = ['tree', 'galaxy', 'heart', 'scatter'];
      const i = (seq.indexOf(U.form) + 1) % seq.length;
      setForm(seq[i]);
      if (i === 0) nextTheme();
    }
  }
}

/* ---------------- 初始化 ---------------- */
export function init() {
  applyWish(U.wish, U.sub);
  openGate();
  bindControls();
  bindPointer();
  bindKeys();
  refresh();

  bus.on('toast', toast);
  ['form', 'theme', 'count', 'toggle', 'camera', 'photos', 'photo'].forEach(k => bus.on(k, refresh));
  bus.on('grab-photo', () => {
    if (scene.cyclePhoto(1)) toast('👌 已抓起一张照片（再捏合/点击返回）');
    else toast('🖼 还没有照片，请先上传');
  });

  // 首次任意交互恢复音频上下文
  const once = () => { audio.resume(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
  window.addEventListener('pointerdown', once);
  window.addEventListener('keydown', once);

  // 默认挂 3 张示例照片（失败不影响主场景）
  scene.loadSamplePhotos().then(() => refresh()).catch(e => logError('示例照片', e));
  return true;
}
