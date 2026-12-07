/* ============================================================
   effects.js — 2D 多层烟花（菊花 / 柳枝 / 彗星 / 光环 / 连放）
   ============================================================ */
import { $, U, THEMES, clamp, rand, TAU, bus, logError } from './core.js';

let cv, ctx, W = 0, H = 0, scale = 1;
let sparks = [], shells = [], smokes = [], rings = [];
let glowTex, smokeTex;
let nextAuto = 6;
let finaleQueue = 0, finaleTimer = 0;

function hexRGB(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function palette() {
  const t = THEMES[U.theme];
  return [hexRGB(t.a), hexRGB(t.b), hexRGB(t.c), [255, 248, 224], [255, 190, 120]];
}

function makeTextures() {
  glowTex = document.createElement('canvas'); glowTex.width = glowTex.height = 64;
  let g = glowTex.getContext('2d');
  let rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.28, 'rgba(255,255,255,.55)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);

  smokeTex = document.createElement('canvas'); smokeTex.width = smokeTex.height = 128;
  g = smokeTex.getContext('2d');
  rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(190,180,215,.5)');
  rg.addColorStop(0.4, 'rgba(130,120,165,.16)');
  rg.addColorStop(1, 'rgba(90,85,130,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
}

class Smoke {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = rand(-.28, .28); this.vy = rand(-.22, .12);
    this.size = rand(18, 44) * scale; this.grow = rand(.12, .3);
    this.life = rand(50, 90); this.max = this.life; this.a = rand(.08, .2);
  }
  update() { this.x += this.vx; this.y += this.vy; this.size += this.grow; return --this.life > 0; }
  draw(c) {
    const p = this.life / this.max;
    c.globalAlpha = this.a * p * p;
    c.drawImage(smokeTex, this.x - this.size, this.y - this.size, this.size * 2, this.size * 2);
    c.globalAlpha = 1;
  }
}

class Spark {
  constructor(x, y, vx, vy, col, glitter = false, life) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.col = col;
    this.glitter = glitter; this.life = life || rand(48, 92); this.max = this.life;
    this.trail = []; this.size = glitter ? rand(1, 2.2) : rand(1.4, 3.0);
    this.phase = rand(0, TAU);
  }
  update() {
    this.trail.push([this.x, this.y]);
    if (this.trail.length > 7) this.trail.shift();
    this.vx *= 0.965; this.vy *= 0.965; this.vy += 0.055 * scale;
    this.x += this.vx; this.y += this.vy;
    return --this.life > 0;
  }
  draw(c) {
    const p = this.life / this.max;
    const flick = this.glitter ? Math.abs(Math.sin(this.life * .45 + this.phase)) : 1;
    const a = clamp(p * 1.5, 0, 1) * (0.35 + flick * 0.65);
    const [r, g, b] = this.col;
    if (this.trail.length > 1) {
      c.beginPath(); c.moveTo(this.trail[0][0], this.trail[0][1]);
      for (let i = 1; i < this.trail.length; i++) c.lineTo(this.trail[i][0], this.trail[i][1]);
      c.lineTo(this.x, this.y);
      c.strokeStyle = `rgba(${r},${g},${b},${a * .55})`;
      c.lineWidth = this.size * scale * p; c.lineCap = 'round'; c.stroke();
    }
    c.fillStyle = `rgba(${r},${g},${b},${a})`;
    c.beginPath(); c.arc(this.x, this.y, this.size * scale * p, 0, TAU); c.fill();
    if (p > .12) {
      const s = this.size * scale * 5;
      c.globalAlpha = a * .5;
      c.drawImage(glowTex, this.x - s / 2, this.y - s / 2, s, s);
      c.globalAlpha = 1;
    }
  }
}

class Willow {
  constructor(x, y, ang, spd, col) {
    this.x = x; this.y = y; this.vx = Math.cos(ang) * spd; this.vy = Math.sin(ang) * spd;
    this.col = col; this.life = rand(150, 220); this.max = this.life;
    this.trail = []; this.w = rand(1.6, 3.0) * scale;
  }
  update() {
    this.trail.push([this.x, this.y]);
    if (this.trail.length > 22) this.trail.shift();
    this.vx *= 0.945; this.vy *= 0.945; this.vy += 0.075 * scale;
    this.x += this.vx; this.y += this.vy;
    if (this.life % 12 === 0) smokes.push(new Smoke(this.x, this.y));
    return --this.life > 0;
  }
  draw(c) {
    if (this.trail.length < 2) return;
    const p = this.life / this.max, a = clamp(p * 3, 0, 1) * .85;
    const [r, g, b] = this.col;
    c.beginPath(); c.moveTo(this.trail[0][0], this.trail[0][1]);
    for (let i = 1; i < this.trail.length; i++) c.lineTo(this.trail[i][0], this.trail[i][1]);
    c.lineTo(this.x, this.y);
    c.strokeStyle = `rgba(${r},${g},${b},${a})`;
    c.lineWidth = this.w * p; c.lineCap = 'round'; c.stroke();
  }
}

class Shell {
  constructor(x, y, tx, ty, type) {
    this.x = x; this.y = y; this.type = type; this.dead = false;
    const g = 0.16 * scale, dy = Math.max(40, y - ty);
    const vy = Math.sqrt(2 * g * dy), t = vy / g;
    this.vx = (tx - x) / t; this.vy = -vy; this.g = g;
  }
  update() {
    this.vy += this.g; this.x += this.vx; this.y += this.vy;
    if (Math.random() > .72) smokes.push(new Smoke(this.x, this.y));
    if (this.vy >= 0) { this.dead = true; burst(this.type, this.x, this.y, true); }
    return !this.dead;
  }
  draw(c) {
    c.strokeStyle = 'rgba(255,235,190,.75)'; c.lineWidth = 2.4 * scale;
    c.beginPath(); c.moveTo(this.x, this.y); c.lineTo(this.x - this.vx * 2.2, this.y - this.vy * 2.2); c.stroke();
    c.globalAlpha = .8;
    c.drawImage(glowTex, this.x - 9 * scale, this.y - 9 * scale, 18 * scale, 18 * scale);
    c.globalAlpha = 1;
  }
}

class Ring {
  constructor(x, y, col) { this.x = x; this.y = y; this.r = 2; this.life = 42; this.max = 42; this.col = col; }
  update() { this.r += 5.5 * scale; return --this.life > 0; }
  draw(c) {
    const a = (this.life / this.max) * .5;
    const [r, g, b] = this.col;
    c.strokeStyle = `rgba(${r},${g},${b},${a})`;
    c.lineWidth = 2 * scale; c.beginPath(); c.arc(this.x, this.y, this.r, 0, TAU); c.stroke();
  }
}

export function burst(type, x, y, silent) {
  if (!ctx) return;
  const P = palette();
  x = x ?? rand(W * .18, W * .82);
  y = y ?? rand(H * .12, H * .52);
  const col = P[Math.floor(rand(0, P.length))];
  const power = rand(3.4, 6.4) * scale;
  if (type === 'willow') {
    const n = 78;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-.06, .06);
      sparks.push(new Willow(x, y, a, power * rand(.55, 1.15), col));
    }
  } else if (type === 'comet') {
    for (let i = 0; i < 150; i++) {
      const a = rand(0, TAU), s = power * rand(.15, 1.25);
      sparks.push(new Spark(x, y, Math.cos(a) * s, Math.sin(a) * s, P[Math.floor(rand(0, 3))], true));
    }
  } else if (type === 'ring') {
    rings.push(new Ring(x, y, col));
    for (let i = 0; i < 110; i++) {
      const a = (i / 110) * TAU, s = power * .95;
      sparks.push(new Spark(x, y, Math.cos(a) * s, Math.sin(a) * s, col, false, rand(55, 95)));
    }
  } else {
    // chrysanthemum 球形菊花
    const n = 165;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-.045, .045);
      const s = power * rand(.55, 1.18);
      sparks.push(new Spark(x, y, Math.cos(a) * s, Math.sin(a) * s, P[i % P.length], i % 5 === 0));
    }
    rings.push(new Ring(x, y, P[3]));
  }
  for (let i = 0; i < 5; i++) smokes.push(new Smoke(x + rand(-8, 8), y + rand(-8, 8)));
  if (!silent) bus.emit('toast', '🎆 ' + ({ willow: '金色柳枝', comet: '彗星雨', ring: '光环绽放', chrysanthemum: '多层菊花' }[type] || '烟花'));
}

export function launch(type) {
  if (!ctx) return;
  const tx = rand(W * .14, W * .86), ty = rand(H * .10, H * .52);
  shells.push(new Shell(rand(W * .25, W * .75), H + 12, tx, ty, type || 'chrysanthemum'));
}

export function fireworks(times) {
  const types = ['chrysanthemum', 'willow', 'comet', 'ring'];
  const n = times || 3;
  // 立刻绽放一朵，点击即有反馈；其余陆续升空
  burst('chrysanthemum', undefined, undefined, true);
  for (let i = 0; i < n; i++) {
    setTimeout(() => launch(types[i % types.length]), 180 + i * 260);
  }
}

export function finale() {
  if (!ctx) return;
  const types = ['chrysanthemum', 'ring', 'willow', 'comet', 'chrysanthemum', 'willow', 'ring', 'comet', 'chrysanthemum', 'willow', 'ring', 'chrysanthemum'];
  finaleQueue = types.length; finaleTimer = 0;
  bus.emit('toast', '🏆 结尾烟花秀开始！');
  types.forEach((t, i) => setTimeout(() => { launch(t); if (i % 3 === 0) fireworks(1); }, i * 330));
}

export function init() {
  try {
    cv = $('#fx'); ctx = cv.getContext('2d');
    makeTextures();
    resize();
    window.addEventListener('resize', resize);
    return true;
  } catch (e) { logError('烟花层', e); return false; }
}

export function resize() {
  if (!cv || !ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  W = window.innerWidth; H = window.innerHeight; scale = Math.min(W, H) / 900;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function update(dt) {
  if (!ctx) return;
  // 自动烟花
  if (U.autoFireworks) {
    nextAuto -= dt;
    if (nextAuto <= 0) { launch(); nextAuto = rand(5.5, 11); }
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(0,0,0,0.19)';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';

  smokes = smokes.filter(s => { const ok = s.update(); if (ok) s.draw(ctx); return ok; });
  rings = rings.filter(r => { const ok = r.update(); if (ok) r.draw(ctx); return ok; });
  shells = shells.filter(s => { const ok = s.update(); if (ok) s.draw(ctx); return ok; });
  sparks = sparks.filter(s => { const ok = s.update(); if (ok) s.draw(ctx); return ok; });

  // 上限保护
  if (sparks.length > 2400) sparks.splice(0, sparks.length - 2400);
  if (smokes.length > 260) smokes.splice(0, smokes.length - 260);
  ctx.globalCompositeOperation = 'source-over';
}
