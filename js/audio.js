/* ============================================================
   audio.js — 内置八音盒合成 + 本地/上传 BGM + 频谱律动
   ============================================================ */
import { $, U, asset, lerp, clamp, bus, logError } from './core.js';

const F = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
};
// Jingle Bells + Silent Night 片段，[音名|null, 拍数]
const MELODY = [
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 2.5],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
  [null, 1],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
  ['D5', 2], ['D5', 1], ['B4', 3],
  ['C5', 2], ['C5', 1], ['G4', 3],
  ['A4', 1.5], ['B4', .5], ['C5', 1], ['C5', 3],
  [null, 1]
];
const BEAT = 0.31;

let ac = null, master, analyser, boxGain, data = null, mediaSrc = null;
let boxOn = false, everStarted = false, bgmPlaying = false, bgmUrl = null;
let timer = null, nextTime = 0, idx = 0;

function initAC() {
  if (ac) return ac;
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
    master = ac.createGain();
    master.gain.value = U.musicVolume;
    analyser = ac.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.80;
    data = new Uint8Array(analyser.frequencyBinCount);
    master.connect(analyser);
    analyser.connect(ac.destination);

    boxGain = ac.createGain();
    boxGain.gain.value = 0.9;
    boxGain.connect(master);
    // 简易混响：短延迟反馈，模拟八音盒空间感
    const delay = ac.createDelay(1.0);
    delay.delayTime.value = 0.19;
    const fb = ac.createGain(); fb.gain.value = 0.23;
    const wet = ac.createGain(); wet.gain.value = 0.20;
    boxGain.connect(delay); delay.connect(fb); fb.connect(delay);
    delay.connect(wet); wet.connect(master);

    if (!timer) timer = setInterval(scheduler, 140);
  } catch (e) { logError('音频引擎', e); ac = null; }
  return ac;
}

function note(freq, at, dur, vel) {
  if (!ac) return;
  try {
    const o1 = ac.createOscillator(); o1.type = 'triangle'; o1.frequency.setValueAtTime(freq, at);
    const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, at);
    const g1 = ac.createGain(), g2 = ac.createGain();
    g1.gain.setValueAtTime(0.0001, at);
    g1.gain.linearRampToValueAtTime(vel, at + 0.006);
    g1.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    g2.gain.setValueAtTime(0.0001, at);
    g2.gain.linearRampToValueAtTime(vel * 0.30, at + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, at + dur * 0.55);
    o1.connect(g1); g1.connect(boxGain);
    o2.connect(g2); g2.connect(boxGain);
    o1.start(at); o2.start(at);
    o1.stop(at + dur + 0.03); o2.stop(at + dur + 0.03);
  } catch (e) { /* 单个音符失败不影响整体 */ }
}

function scheduler() {
  if (!ac || !boxOn || ac.state !== 'running') return;
  const now = ac.currentTime;
  if (nextTime < now - 1) nextTime = now + 0.05;
  let guard = 0;
  while (nextTime < now + 0.7 && guard++ < 48) {
    const item = MELODY[idx % MELODY.length];
    const n = item[0], b = item[1];
    if (n && F[n]) note(F[n], nextTime, Math.max(0.16, b * BEAT * 0.92), 0.115);
    nextTime += b * BEAT;
    idx++;
  }
}

export function init() {
  // 延迟创建 AudioContext：等用户手势，避免 autoplay 限制
  return true;
}

export function resume() {
  const a = initAC();
  if (a && a.state === 'suspended') a.resume().catch(() => {});
  if (a && !everStarted && U.musicBox) {
    everStarted = true;
    boxOn = true;
    nextTime = a.currentTime + 0.08;
  }
  return a;
}

export function toggleBox() {
  const a = resume();
  if (!a) { U.musicBox = false; return false; }
  boxOn = !boxOn;
  U.musicBox = boxOn;
  if (boxOn) { nextTime = a.currentTime + 0.06; }
  return boxOn;
}

export function isBoxOn() { return boxOn; }

export async function toggleBgm(file) {
  const a = resume();
  if (!a) return false;
  const el = $('#bgm');
  if (!el) return false;
  try {
    if (file) {
      if (bgmUrl) URL.revokeObjectURL(bgmUrl);
      bgmUrl = URL.createObjectURL(file);
      el.src = bgmUrl;
    } else if (!el.getAttribute('src')) {
      el.src = asset('audio/christmas-by-ikson.mp3');
    }
    if (!mediaSrc) {
      mediaSrc = a.createMediaElementSource(el);
      mediaSrc.connect(master);
    }
    if (el.paused) {
      await el.play();
      bgmPlaying = true;
    } else {
      el.pause();
      bgmPlaying = false;
    }
  } catch (e) {
    logError('BGM 播放', e);
    bgmPlaying = false;
    return false;
  }
  return bgmPlaying;
}

export function isBgmPlaying() { return bgmPlaying; }

export function setVolume(v) {
  U.musicVolume = clamp(v, 0, 1);
  if (master && ac) master.gain.setTargetAtTime(U.musicVolume, ac.currentTime, 0.05);
}

export function update(dt) {
  let v = 0;
  if (analyser && ac && ac.state === 'running') {
    try {
      analyser.getByteFrequencyData(data);
      let s = 0;
      for (let i = 0; i < 28; i++) s += data[i];
      v = clamp((s / 28 / 255) * 1.75, 0, 1);
    } catch (e) { /* ignore */ }
  }
  // 无音频时保留轻微呼吸，让树始终"活着"
  const base = 0.055 + 0.04 * Math.sin(U.time * 1.7);
  U.pulse = lerp(U.pulse, Math.max(v, base), clamp(dt * 7, 0, 1));
}

export function state() {
  return {
    ctx: ac ? ac.state : '未创建',
    box: boxOn ? '播放中' : '关闭',
    bgm: bgmPlaying ? '播放中' : '停止'
  };
}
