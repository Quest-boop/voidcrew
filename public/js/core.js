'use strict';
/* ===================== VOIDCREW — core utilities, audio, input, SDK, save ===================== */
const TAU = Math.PI * 2;
function rand(a, b) { if (a === undefined) return Math.random(); if (b === undefined) return Math.random() * a; return a + Math.random() * (b - a); }
function randi(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function d2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function mkRng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb2hex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
const _shadeCache = {};
function shade(h, f) {
  const k = h + f; if (_shadeCache[k]) return _shadeCache[k];
  const [r, g, b] = hex2rgb(h); let out;
  if (f < 0) { const m = 1 + f; out = rgb2hex(r * m, g * m, b * m); } else out = rgb2hex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
  return (_shadeCache[k] = out);
}
function mix(h1, h2, t) { const a = hex2rgb(h1), b = hex2rgb(h2); return rgb2hex(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); }
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

/* crisp pixel line (Bresenham) */
function pxLine(g, x0, y0, x1, y1, col, w) {
  w = w || 1; g.fillStyle = col;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1; let err = dx + dy;
  for (let i = 0; i < 400; i++) {
    g.fillRect(x0, y0, w, w); if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/* radial glow sprite cache (used for lights + additive bloom) */
const GlowCache = {};
function glowSprite(color, r) {
  r = Math.max(2, Math.round(r / 2) * 2);
  const k = color + '|' + r; let c = GlowCache[k]; if (c) return c;
  const [cv, g] = mkCanvas(r * 2, r * 2);
  const grd = g.createRadialGradient(r, r, 0, r, r, r); const [R, G, B] = hex2rgb(color);
  grd.addColorStop(0, `rgba(${R},${G},${B},1)`); grd.addColorStop(0.3, `rgba(${R},${G},${B},0.6)`);
  grd.addColorStop(0.65, `rgba(${R},${G},${B},0.18)`); grd.addColorStop(1, `rgba(${R},${G},${B},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, r * 2, r * 2); GlowCache[k] = cv; return cv;
}
function drawGlow(g, x, y, r, color, a) {
  const s = glowSprite(color, r); const rr = s.width / 2;
  if (a !== undefined) g.globalAlpha = a; g.drawImage(s, Math.round(x - rr), Math.round(y - rr)); if (a !== undefined) g.globalAlpha = 1;
}

/* ===================== AUDIO (all synthesized, no files) ===================== */
const Sound = {
  ctx: null, master: null, sfx: null, music: null, noiseBuf: null, muted: false, sdkMuted: false, adMuted: false, last: {},
  init() {
    if (this.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
      this.music = this.ctx.createGain(); this.music.gain.value = 0.22; this.music.connect(this.master);
      const n = this.ctx.sampleRate; this.noiseBuf = this.ctx.createBuffer(1, n, n);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.applyMute();
      Music.start();
    } catch (e) { this.ctx = null; }
  },
  applyMute() { if (this.master) this.master.gain.value = (this.muted || this.sdkMuted || this.adMuted) ? 0 : 0.55; },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, dur, type, vol, slide, delay, dest, at) {
    const c = this.ctx; if (!c) return;
    const t = (at || c.currentTime) + (delay || 0);
    const o = c.createOscillator(), g = c.createGain(); o.type = type || 'square';
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.route || this.sfx); o.start(t); o.stop(t + dur + 0.03);
  },
  noise(dur, vol, freq, ftype, q, delay, sweep, dest) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = ftype || 'lowpass'; f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur); f.Q.value = q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(Math.max(0.0002, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.route || this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  },
  /* positional: pan -1 (left) .. 1 (right) */
  playAt(name, v, pan) {
    if (!this.ctx || this.muted) return;
    let p = null; try { p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); p.connect(this.sfx); } catch (e) { p = null; }
    this.route = p; try { this.play(name, v); } finally { this.route = null; }
    if (p) setTimeout(() => { try { p.disconnect(); } catch (e) { } }, 4000);
  },
  play(name, v) {
    if (!this.ctx || this.muted) return;
    v = v === undefined ? 1 : v; if (v < 0.03) return;
    const now = this.ctx.currentTime; const gap = { step: 0.06, hit: 0.025, kill: 0.03, pickup: 0.04, spark: 0.03, screech: 0.15, spit: 0.08, slither: 0.2, squelch: 0.1, clatter: 0.2, chitter: 0.1, rattle: 0.12, beep: 0.3, hiss: 0.5 }[name] || 0.012;
    if (this.last[name] && now - this.last[name] < gap) return; this.last[name] = now;
    const T = this.tone.bind(this), N = this.noise.bind(this);
    switch (name) {
      case 'rifle': T(320, 0.08, 'square', 0.09 * v, 0.35); N(0.06, 0.28 * v, 3200, 'bandpass', 1.2); T(90, 0.09, 'sine', 0.35 * v, 0.45); break;
      case 'scatter': N(0.32, 0.55 * v, 1600, 'lowpass', 1, 0, 200); T(120, 0.22, 'sawtooth', 0.16 * v, 0.3); T(55, 0.25, 'sine', 0.6 * v, 0.5); break;
      case 'lance': T(1400, 0.32, 'sawtooth', 0.09 * v, 0.12); T(700, 0.4, 'square', 0.07 * v, 0.2); N(0.25, 0.3 * v, 6000, 'highpass'); T(45, 0.35, 'sine', 0.7 * v, 0.6); break;
      case 'charge': T(200, 0.4, 'sawtooth', 0.05 * v, 4); break;
      case 'boom': N(0.7, 0.8 * v, 900, 'lowpass', 1, 0, 80); T(70, 0.6, 'sine', 0.8 * v, 0.3); T(140, 0.2, 'square', 0.12 * v, 0.3); break;
      case 'throw': N(0.15, 0.12 * v, 900, 'bandpass', 2, 0, 2500); break;
      case 'hit': N(0.05, 0.22 * v, 2600, 'bandpass', 2); T(260, 0.05, 'square', 0.05 * v, 0.5); break;
      case 'spark': N(0.04, 0.1 * v, 5000, 'highpass'); break;
      case 'kill': T(520, 0.11, 'square', 0.08 * v, 0.25); N(0.18, 0.3 * v, 900, 'lowpass', 1, 0, 200); break;
      case 'bigkill': T(180, 0.4, 'sawtooth', 0.15 * v, 0.2); N(0.5, 0.5 * v, 700, 'lowpass', 1, 0, 90); break;
      case 'hurt': T(170, 0.2, 'sawtooth', 0.18 * v, 0.45); N(0.1, 0.2 * v, 1200); break;
      case 'shield': T(900, 0.12, 'sine', 0.1 * v, 0.5); N(0.08, 0.1 * v, 4000, 'highpass'); break;
      case 'step_metal': N(0.035, 0.09 * v, 2200, 'bandpass', 5); T(140, 0.03, 'triangle', 0.05 * v, 0.7); break;
      case 'step_soft': N(0.05, 0.07 * v, 500, 'lowpass'); break;
      case 'step_ice': N(0.04, 0.06 * v, 5000, 'highpass'); T(2400, 0.02, 'sine', 0.015 * v); break;
      case 'step_rock': N(0.045, 0.09 * v, 900, 'bandpass', 2); break;
      case 'pickup': T(880, 0.07, 'square', 0.06 * v); T(1320, 0.1, 'square', 0.06 * v, 1, 0.05); break;
      case 'artifact': [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.25, 'triangle', 0.09 * v, 1, i * 0.07)); break;
      case 'ui': T(660, 0.05, 'square', 0.05 * v, 1.2); break;
      case 'uiback': T(440, 0.06, 'square', 0.05 * v, 0.7); break;
      case 'buy': [660, 880, 1320].forEach((f, i) => T(f, 0.08, 'square', 0.06 * v, 1, i * 0.05)); break;
      case 'deny': T(150, 0.15, 'square', 0.08 * v, 0.8); break;
      case 'dash': N(0.2, 0.22 * v, 700, 'bandpass', 1.5, 0, 3500); break;
      case 'reload': T(300, 0.04, 'square', 0.05 * v); N(0.04, 0.12 * v, 3000, 'bandpass', 3, 0.12); T(500, 0.04, 'square', 0.06 * v, 1, 0.22); break;
      case 'empty': T(900, 0.03, 'square', 0.04 * v); break;
      case 'alarm': T(520, 0.25, 'square', 0.07 * v, 0.9); T(390, 0.25, 'square', 0.07 * v, 0.9, 0.3); break;
      case 'screech': T(rand(700, 1100), 0.22, 'sawtooth', 0.06 * v, 0.4); break;
      /* ---- Survive the Night ---- */
      case 'fw_screech': { const f = rand(380, 520); T(f, 1.3, 'sawtooth', 0.11 * v, 0.45); T(f * 1.49, 1.1, 'square', 0.05 * v, 0.4, 0.05); T(f * 0.51, 1.4, 'sawtooth', 0.08 * v, 0.6); N(1.2, 0.3 * v, 2200, 'bandpass', 3, 0, 600); N(0.5, 0.25 * v, 5000, 'highpass', 1, 0.1); T(60, 1.2, 'sine', 0.3 * v, 0.7); break; }
      case 'fw_shriek': { T(900, 0.7, 'sawtooth', 0.1 * v, 0.25); T(1350, 0.6, 'square', 0.05 * v, 0.3); N(0.6, 0.35 * v, 3500, 'bandpass', 2, 0, 900); break; }
      case 'slither': { N(0.28, 0.22 * v, 420, 'lowpass', 6, 0, 180); N(0.14, 0.14 * v, 900, 'bandpass', 4, 0.12, 500); T(rand(70, 95), 0.18, 'sine', 0.12 * v, 0.7, 0.05); break; }
      case 'squelch': { N(0.18, 0.3 * v, 700, 'lowpass', 8, 0, 200); T(rand(110, 150), 0.12, 'sine', 0.2 * v, 0.4); break; }
      case 'tendril': { N(0.22, 0.35 * v, 1800, 'bandpass', 3, 0, 400); T(260, 0.2, 'sawtooth', 0.07 * v, 0.3); break; }
      case 'sever': { N(0.45, 0.5 * v, 900, 'lowpass', 4, 0, 120); T(180, 0.3, 'sawtooth', 0.1 * v, 0.3); T(1100, 0.3, 'sawtooth', 0.05 * v, 0.4, 0.05); break; }
      case 'shatter': { N(0.9, 0.7 * v, 1200, 'lowpass', 5, 0, 90); T(95, 0.8, 'sine', 0.6 * v, 0.4); for (let i = 0; i < 6; i++) T(rand(1500, 2600), 0.06, 'square', 0.04 * v, 0.6, 0.15 + i * 0.07); T(700, 0.9, 'sawtooth', 0.09 * v, 0.3, 0.05); break; }
      case 'chitter': { for (let i = 0; i < 5; i++) T(rand(1800, 3000), 0.03, 'square', 0.035 * v, 0.7, i * 0.05); break; }
      case 'reform': { N(1.4, 0.35 * v, 300, 'lowpass', 6, 0, 1400); T(50, 1.4, 'sine', 0.4 * v, 2.2); T(300, 1.2, 'sawtooth', 0.05 * v, 0.6, 0.3); break; }
      case 'maul': { N(0.25, 0.55 * v, 1100, 'lowpass', 3, 0, 150); T(85, 0.2, 'sine', 0.6 * v, 0.4); break; }
      case 'meteor_in': { N(3.2, 0.06 * v, 400, 'bandpass', 4, 0, 4200); T(2400, 3.2, 'sine', 0.04 * v, 0.12); break; }
      case 'impact': { N(2.4, 1 * v, 700, 'lowpass', 1, 0, 40); T(38, 2.2, 'sine', 1 * v, 0.5); T(70, 1, 'square', 0.18 * v, 0.3); N(0.4, 0.6 * v, 4000, 'highpass', 1); break; }
      case 'unleash': { T(110, 2.2, 'sawtooth', 0.14 * v, 0.55); T(116, 2.2, 'sawtooth', 0.12 * v, 0.5); T(55, 2.4, 'sine', 0.5 * v, 0.6); N(2, 0.15 * v, 600, 'bandpass', 4, 0, 200); break; }
      case 'flare': { N(0.5, 0.3 * v, 3000, 'highpass', 1, 0, 1200); T(700, 0.3, 'sine', 0.05 * v, 1.6); break; }
      case 'clatter': { for (let i = 0; i < 4; i++) { T(rand(500, 1400), 0.04, 'square', 0.08 * v, 0.6, i * 0.06); N(0.05, 0.2 * v, 3000, 'bandpass', 3, i * 0.06); } break; }
      /* ---- Dead Sector ---- */
      case 'rattle': { for (let i = 0; i < 4; i++) { T(rand(180, 420), 0.05, 'square', 0.07 * v, 0.7, i * 0.07); N(0.06, 0.25 * v, 1800, 'bandpass', 4, i * 0.07); } break; }
      case 'grate': { N(0.5, 0.7 * v, 2400, 'bandpass', 2, 0, 600); for (let i = 0; i < 5; i++) T(rand(300, 900), 0.08, 'square', 0.09 * v, 0.5, i * 0.05); T(70, 0.4, 'sine', 0.6 * v, 0.5); break; }
      case 'thump': { N(0.5, 0.8 * v, 500, 'lowpass', 2, 0, 60); T(48, 0.5, 'sine', 0.9 * v, 0.6); break; }
      case 'beep': { T(1650, 0.06, 'sine', 0.08 * v); T(1650, 0.06, 'sine', 0.06 * v, 1, 0.12); break; }
      case 'ping': { T(880, 0.5, 'sine', 0.14 * v, 1.5); T(1320, 0.4, 'square', 0.04 * v, 1.5, 0.1); N(0.3, 0.08 * v, 3000, 'highpass', 1); break; }
      case 'hiss': { N(1.0, 0.12 * v, 5200, 'highpass', 1); break; }
      case 'sparkpop': { N(0.25, 0.9 * v, 4000, 'highpass', 1); N(0.5, 0.6 * v, 900, 'lowpass', 2, 0, 100); T(120, 0.3, 'sawtooth', 0.2 * v, 0.3); break; }
      case 'gate': { T(60, 2.2, 'sawtooth', 0.12 * v, 1.6); N(2.2, 0.25 * v, 300, 'lowpass', 3, 0, 900); T(500, 0.2, 'square', 0.05 * v, 1, 2); break; }
      case 'lighton': { T(1800, 0.03, 'square', 0.05 * v, 0.6); N(0.03, 0.1 * v, 4000, 'highpass'); break; }
      case 'roar': T(90, 0.6, 'sawtooth', 0.18 * v, 0.6); N(0.6, 0.25 * v, 400, 'lowpass'); break;
      case 'spit': N(0.12, 0.18 * v, 800, 'bandpass', 2); T(220, 0.12, 'sine', 0.12 * v, 2.2); break;
      case 'splat': N(0.15, 0.15 * v, 600); break;
      case 'door': N(0.5, 0.12 * v, 500, 'lowpass', 1, 0, 1500); T(65, 0.5, 'sine', 0.2 * v); break;
      case 'thrust': N(1.4, 0.35 * v, 300, 'lowpass', 1, 0, 1200); T(50, 1.2, 'sawtooth', 0.1 * v, 1.6); break;
      case 'land': N(0.7, 0.5 * v, 600, 'lowpass', 1, 0, 60); T(55, 0.5, 'sine', 0.7 * v, 0.5); break;
      case 'revive': [440, 554, 659, 880].forEach((f, i) => T(f, 0.14, 'sine', 0.09 * v, 1, i * 0.06)); break;
      case 'down': T(400, 0.6, 'sawtooth', 0.12 * v, 0.25); break;
      case 'power': T(60, 0.8, 'sawtooth', 0.15 * v, 4); T(200, 0.5, 'square', 0.05 * v, 3, 0.3); break;
      case 'powerdown': T(240, 1.0, 'sawtooth', 0.15 * v, 0.2); break;
      case 'scan': T(1200, 0.06, 'sine', 0.05 * v); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.3, 'square', 0.07 * v, 1, i * 0.1)); break;
      case 'lose': [400, 330, 260, 200].forEach((f, i) => T(f, 0.35, 'triangle', 0.1 * v, 1, i * 0.15)); break;
      case 'heal': T(700, 0.15, 'sine', 0.06 * v, 1.5); break;
      case 'stomp': T(60, 0.25, 'sine', 0.5 * v, 0.6); N(0.2, 0.2 * v, 300); break;
    }
  }
};

/* generative soundtrack: ambient drone + arpeggios, intensity follows the action */
const Music = {
  timer: null, next: 0, step: 0, mood: 'hub', intensity: 0, droneNodes: null,
  start() {
    if (!Sound.ctx || this.timer) return;
    this.next = Sound.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 60);
    try {
      const c = Sound.ctx; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 3;
      const g = c.createGain(); g.gain.value = 0.11; f.connect(g); g.connect(Sound.music);
      const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 220; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      const os = [55, 55.3, 82.4].map((fr, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); return o; });
      this.droneNodes = { f, g, os };
    } catch (e) { }
  },
  setMood(m) {
    this.mood = m; if (!this.droneNodes) return;
    const base = { hub: 55, wilds: 49, orbit: 46.25, frost: 61.7, ember: 41.2, title: 55 }[m] || 55;
    const t = Sound.ctx.currentTime; this.droneNodes.os[0].frequency.setTargetAtTime(base, t, 0.8); this.droneNodes.os[1].frequency.setTargetAtTime(base * 1.006, t, 0.8); this.droneNodes.os[2].frequency.setTargetAtTime(base * 1.5, t, 0.8);
  },
  tick() {
    const c = Sound.ctx; if (!c) return;
    while (this.next < c.currentTime + 0.25) { this.playStep(this.next); this.next += this.intensity > 0.5 ? 0.15 : 0.2; this.step++; }
  },
  playStep(t) {
    const s = this.step; const hub = this.mood === 'hub' || this.mood === 'title';
    const scale = hub ? [0, 3, 7, 10, 12, 15, 19, 22] : [0, 1, 5, 7, 8, 12, 13, 17];
    const root = { hub: 220, title: 220, wilds: 196, orbit: 185, frost: 247, ember: 165 }[this.mood] || 220;
    const pat = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 1];
    const chordShift = [0, 0, -2, -2, 3, 3, -4, -4][Math.floor(s / 16) % 8];
    if (s % 2 === 0 || this.intensity > 0.4) {
      if (Math.random() < (hub ? 0.55 : 0.45 + this.intensity * 0.4)) {
        const n = scale[pat[s % 16] % scale.length] + chordShift; const f = root * Math.pow(2, n / 12);
        Sound.tone(f, hub ? 0.5 : 0.3, 'triangle', hub ? 0.05 : 0.04, 1, 0, Sound.music, t);
        if (hub && s % 4 === 0) Sound.tone(f * 2, 0.6, 'sine', 0.02, 1, 0.1, Sound.music, t);
      }
    }
    if (!hub && s % 8 === 0) Sound.tone(root / 4 * Math.pow(2, chordShift / 12), 0.5, 'sawtooth', 0.06 + this.intensity * 0.06, 0.98, 0, Sound.music, t);
    if (!hub && this.intensity > 0.45 && s % 2 === 1) Sound.noiseAt && Sound.noiseAt(t);
    if (!hub && this.intensity > 0.45 && s % 4 === 0) Sound.tone(60, 0.12, 'sine', 0.25 * this.intensity, 0.5, 0, Sound.music, t);
  }
};
Sound.noiseAt = function (t) {
  const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
  const g = c.createGain(); g.gain.setValueAtTime(0.05 * Music.intensity, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(f); f.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + 0.06);
};

/* ===================== INPUT ===================== */
const Input = {
  keys: {}, pressed: {}, mx: 0, my: 0, mdown: false, wheel: 0, usingTouch: false, lastTouch: -1e9, wheelAcc: 0, wheelT: 0, wheelStep: 0,
  move: { x: 0, y: 0 }, aim: { x: 0, y: 0, active: false, fire: false }, tb: {},
  init(canvas) {
    addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return; // typing a name isn't playing
      const k = e.key.toLowerCase(); if (!this.keys[k]) this.pressed[k] = true; this.keys[k] = true;
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
      Sound.init(); Sound.resume(); this.usingTouch = false;
    });
    addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { this.keys = {}; this.mdown = false; this.rdown = false; });
    // real mouse / trackpad movement switches back from touch controls (touch screens fire fake mouse events right after a touch — ignore those)
    addEventListener('mousemove', e => { this.mx = e.clientX; this.my = e.clientY; if (this.usingTouch && performance.now() - this.lastTouch > 800 && (e.movementX || e.movementY)) this.usingTouch = false; });
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && performance.now() - this.lastTouch > 800) this.usingTouch = false; }, true);
    canvas.addEventListener('mousedown', e => { if (performance.now() - this.lastTouch < 800) return; if (e.button === 0) this.mdown = true; if (e.button === 2) this.rdown = true; this.pressed['mouse' + e.button] = true; Sound.init(); Sound.resume(); });
    addEventListener('mouseup', e => { if (e.button === 0) this.mdown = false; if (e.button === 2) this.rdown = false; });
    addEventListener('contextmenu', e => e.preventDefault());
    // trackpads send a flood of tiny scroll events (and pinch = ctrl+wheel): add them up and switch at most one slot per swipe step
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) return; const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1); const now = performance.now(); if (now - this.wheelT > 350) this.wheelAcc = 0; this.wheelT = now; this.wheelAcc += d; if (Math.abs(this.wheelAcc) >= 60 && now - this.wheelStep > 140) { this.wheel += Math.sign(this.wheelAcc); this.wheelAcc = 0; this.wheelStep = now; } }, { passive: false });
    addEventListener('touchstart', () => { this.usingTouch = true; this.lastTouch = performance.now(); Sound.init(); Sound.resume(); }, { passive: true });
    addEventListener('touchend', () => { this.lastTouch = performance.now(); }, { passive: true });
  },
  down(k) { return !!this.keys[k]; },
  hit(k) { return !!this.pressed[k]; },
  endFrame() { this.pressed = {}; this.wheel = 0; for (const k in this.tb) { if (this.tb[k] === 'tap') this.tb[k] = false; else if (this.tb[k] === 'press') this.tb[k] = true; } }
};

/* ===================== CRAZYGAMES SDK v3 WRAPPER ===================== */
const CG = {
  sdk: null, env: 'none', playing: false, ready: false,
  async init() {
    try {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        await window.CrazyGames.SDK.init();
        this.sdk = window.CrazyGames.SDK; this.env = this.sdk.environment || 'unknown';
        try {
          const st = this.sdk.game.settings; if (st) { Sound.sdkMuted = !!st.muteAudio; Sound.applyMute(); }
          if (this.sdk.game.addSettingsChangeListener) this.sdk.game.addSettingsChangeListener(s => { Sound.sdkMuted = !!(s && s.muteAudio); Sound.applyMute(); });
        } catch (e) { }
      }
    } catch (e) { console.warn('[VOIDCREW] CrazyGames SDK unavailable:', e); this.sdk = null; }
    this.ready = true;
  },
  ok() { return !!this.sdk && this.env !== 'disabled'; },
  call(fn) { try { if (this.ok()) fn(this.sdk); } catch (e) { console.warn('[VOIDCREW] SDK call failed', e); } },
  loadingStart() { this.call(s => s.game.loadingStart()); },
  loadingStop() { this.call(s => s.game.loadingStop()); },
  gameplayStart() { if (this.playing) return; this.playing = true; this.call(s => s.game.gameplayStart()); },
  gameplayStop() { if (!this.playing) return; this.playing = false; this.call(s => s.game.gameplayStop()); },
  happytime() { this.call(s => s.game.happytime()); },
  ad(type) {
    return new Promise(res => {
      if (!this.ok() || !this.sdk.ad) { res(false); return; }
      let done = false; const fin = v => { if (done) return; done = true; Sound.adMuted = false; Sound.applyMute(); res(v); };
      try {
        this.sdk.ad.requestAd(type, {
          adStarted: () => { Sound.adMuted = true; Sound.applyMute(); },
          adFinished: () => fin(true), adError: () => fin(false)
        });
        setTimeout(() => fin(false), 60000);
      } catch (e) { fin(false); }
    });
  },
  getItem(k) {
    try { if (this.ok() && this.sdk.data) { const v = this.sdk.data.getItem(k); if (v !== null && v !== undefined) return v; } } catch (e) { }
    try { return localStorage.getItem(k); } catch (e) { return null; }
  },
  setItem(k, v) {
    try { if (this.ok() && this.sdk.data) this.sdk.data.setItem(k, v); } catch (e) { }
    try { localStorage.setItem(k, v); } catch (e) { }
  }
};

