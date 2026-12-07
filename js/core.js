/* ============================================================
   星穹流光 · 全家桶  —  共享核心：配置 / 状态 / 工具 / 事件总线
   ============================================================ */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const smooth = (t) => t * t * (3 - 2 * t);
export const TAU = Math.PI * 2;

/** 页面根 URL，任何资源都用绝对地址，避免模块 / 文档基准不一致 */
export const BASE = new URL('./', document.baseURI).href;
export const asset = (p) => new URL(p.replace(/^\//, ''), BASE).href;

/* ---------- 四套奢华主题 ---------- */
export const THEMES = [
  {
    id: 'gold', name: '鎏金·香槟', short: '鎏金',
    a: '#ffd889', b: '#ff8f3c', c: '#fff5d6',
    bg: '#07090f', fog: '#0a0c14', glow: '#ffc978',
    snow: '#ffedc9', star: '#fff0bd', ribbon: '#ffb44d'
  },
  {
    id: 'night', name: '星夜·靛蓝', short: '星夜',
    a: '#8ab4ff', b: '#b873ff', c: '#eaf3ff',
    bg: '#03050e', fog: '#060a1a', glow: '#7f9dff',
    snow: '#dce8ff', star: '#e2eeff', ribbon: '#8f7bff'
  },
  {
    id: 'classic', name: '经典·松绿', short: '经典',
    a: '#74f5a8', b: '#ff5f63', c: '#ffe7a0',
    bg: '#040b08', fog: '#07130c', glow: '#69e89a',
    snow: '#ffffff', star: '#ffe7a0', ribbon: '#ff6a5e'
  },
  {
    id: 'ice', name: '冰雪·极光', short: '冰雪',
    a: '#a6f2ff', b: '#c08bff', c: '#ffffff',
    bg: '#040811', fog: '#091022', glow: '#9be7ff',
    snow: '#ffffff', star: '#eafdff', ribbon: '#83d9ff'
  }
];

export const FORMS = ['tree', 'galaxy', 'heart', 'scatter'];
export const FORM_NAMES = {
  tree: '九层垂枝树', galaxy: '三臂螺旋星河',
  heart: '3D 心跳爱心', scatter: '满天星尘'
};
export const QUALITY_COUNT = { ultra: 60000, high: 48000, medium: 30000, low: 14000 };
export const QUALITY_NAMES = { ultra: '极致 6万', high: '高 4.8万', medium: '中 3万', low: '流畅 1.4万' };

const qs = new URLSearchParams(location.search);
export const PARAMS = {
  demo: qs.has('demo'),
  quality: qs.get('quality') || 'auto',
  msg: qs.get('msg') || '',
  sub: qs.get('sub') || '',
  wish: qs.get('wish') || '',
  theme: qs.get('theme') || 'gold',
  form: qs.get('form') || 'tree',
  music: qs.get('music') !== '0',
  gate: qs.get('gate') !== '0',
  snow: qs.get('snow') !== '0'
};

export function detectQuality() {
  if (PARAMS.quality !== 'auto' && QUALITY_COUNT[PARAMS.quality]) return PARAMS.quality;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return 'low';
  if (cores <= 4) return 'medium';
  return 'high';
}

const initialTheme = Math.max(0, THEMES.findIndex(t => t.id === PARAMS.theme));
const initialForm = FORMS.includes(PARAMS.form) ? PARAMS.form : 'tree';

/* ---------- 全局运行状态 ---------- */
export const U = {
  ready: false, started: false, time: 0, dt: 0.016, frame: 0, fps: 60,
  quality: detectQuality(), count: 0,
  form: initialForm,
  theme: initialTheme,
  weights: { tree: 1, galaxy: 0, heart: 0, scatter: 0 },
  weightsTarget: { tree: 1, galaxy: 0, heart: 0, scatter: 0 },
  pulse: 0,
  rot: { x: 0, y: 0, vx: 0, vy: 0 },
  autoSpin: 0.055,
  zoom: 1, zoomTarget: 1,
  snow: PARAMS.snow, ribbon: true, baubles: true, nebula: true, autoFireworks: true,
  musicBox: PARAMS.music, musicVolume: 0.5, rhythm: 0.75,
  uiHidden: false, diagVisible: false, panelOpen: true,
  gateOpen: !PARAMS.demo && PARAMS.gate,
  camera: {
    ready: false, model: '未加载', hand: false, gesture: '—',
    ext: 0, pinch: '—', fps: 0, err: '', frames: 0
  },
  photos: [], photoIndex: 0, focus: false,
  wish: PARAMS.msg || '星穹流光',
  sub: PARAMS.sub || '愿你所愿，终能抵达 · Merry Christmas',
  errors: [],
  demoCycle: PARAMS.demo
};
// 初始形态权重
for (const k of FORMS) U.weights[k] = U.weightsTarget[k] = (k === initialForm ? 1 : 0);

export function setForm(f) {
  if (!FORMS.includes(f)) return;
  U.form = f;
  for (const k of FORMS) U.weightsTarget[k] = (k === f ? 1 : 0);
  bus.emit('form', f);
}

export function setTheme(i) {
  U.theme = ((i % THEMES.length) + THEMES.length) % THEMES.length;
  bus.emit('theme', U.theme);
}

export function nextTheme() { setTheme(U.theme + 1); }

export function logError(where, e) {
  const msg = String((e && e.message) || e);
  U.errors.push(where + ': ' + msg);
  console.error('[星穹] ' + where, e);
}

/* ---------- 极简事件总线 ---------- */
export const bus = {
  m: new Map(),
  on(k, f) {
    if (!this.m.has(k)) this.m.set(k, []);
    this.m.get(k).push(f);
    return this;
  },
  emit(k, ...a) {
    (this.m.get(k) || []).forEach(f => {
      try { f(...a); } catch (e) { logError('bus:' + k, e); }
    });
  }
};

/* ---------- 数字格式化 ---------- */
export const fmt = (n) => n.toLocaleString('zh-CN');
