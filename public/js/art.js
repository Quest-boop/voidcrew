'use strict';
/* ===================== VOIDCREW — procedural pixel art ===================== */
const OUT = '#0b0c14';

const WEAPON_LOOK = {
  pistol: { len: 5, w: 2, body: '#2a2e3a', hi: '#9aa0b8', tip: '#ffe08a' },
  launcher: { len: 9, w: 3, body: '#3a4a2a', hi: '#8ab05a', tip: '#ff9a3a' },
  rifle: { len: 7, w: 2, body: '#2a3040', hi: '#8a96b0', tip: '#4af0ff' },
  scatter: { len: 6, w: 3, body: '#3a2a22', hi: '#c08a5a', tip: '#ffb347' },
  lance: { len: 10, w: 2, body: '#2a2440', hi: '#a08ad0', tip: '#d08aff' },
  repeater: { len: 8, w: 2, body: '#203a30', hi: '#6ad0a0', tip: '#5aff8a' }
};

/*ASTRO*/
/* ----- Aliens ----- */
function drawSkitter(g, e, t) {
  const x = Math.round(e.x), y = Math.round(e.y); const F = e.flash > 0;
  const c = F ? '#fff' : e.col, cd = F ? '#fff' : shade(e.col, -0.45), cl = F ? '#fff' : shade(e.col, 0.35);
  const crouch = e.state === 'tele' ? 1 : 0;
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 5, y - 1, 10, 2);
  const lp = Math.sin(t * 28 + e.seed) > 0 ? 1 : 0;
  g.fillStyle = cd;
  for (let i = 0; i < 3; i++) { const lx = x - 4 + i * 3; const o = (i % 2 === 0 ? lp : 1 - lp); g.fillRect(lx - 1, y - 3 + o, 1, 3 - o); g.fillRect(lx + 2, y - 3 + (1 - o), 1, 2 + o); }
  g.fillStyle = OUT; g.fillRect(x - 5, y - 8 + crouch, 10, 6);
  g.fillStyle = c; g.fillRect(x - 4, y - 7 + crouch, 8, 4);
  g.fillStyle = cl; g.fillRect(x - 3, y - 7 + crouch, 5, 1);
  g.fillStyle = cd; g.fillRect(x - 4, y - 4 + crouch, 8, 1);
  const fx = Math.cos(e.face) >= 0 ? 1 : -1;
  g.fillStyle = e.state === 'tele' || e.state === 'lunge' ? '#ff3a3a' : '#ffef5a';
  g.fillRect(x + fx * 2 - (fx < 0 ? 1 : 0), y - 6 + crouch, 1, 1); g.fillRect(x + fx * 3 - (fx < 0 ? 1 : 0), y - 6 + crouch, 1, 1);
  g.fillStyle = cd; g.fillRect(x + fx * 5 - (fx < 0 ? 1 : 0), y - 5 + crouch, 1, 2);
}
function drawSpitter(g, e, t) {
  const x = Math.round(e.x), y = Math.round(e.y); const F = e.flash > 0;
  const c = F ? '#fff' : e.col, cd = F ? '#fff' : shade(e.col, -0.5), cl = F ? '#fff' : shade(e.col, 0.3);
  const sw = e.state === 'tele' ? 1 : 0; const pulse = Math.sin(t * 6 + e.seed) > 0 ? 1 : 0;
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 6, y - 1, 12, 2);
  g.fillStyle = cd; for (let i = -1; i <= 1; i++) { const w = Math.round(Math.sin(t * 5 + i * 2 + e.seed)); g.fillRect(x + i * 3 + w, y - 4, 1, 4); }
  g.fillStyle = OUT; g.fillRect(x - 6 - sw, y - 15 - sw, 12 + sw * 2, 12 + sw);
  g.fillStyle = c; g.fillRect(x - 5 - sw, y - 14 - sw, 10 + sw * 2, 10 + sw);
  g.fillStyle = OUT; g.fillRect(x - 6 - sw, y - 15 - sw, 1, 1); g.fillRect(x + 5 + sw, y - 15 - sw, 1, 1);
  g.fillStyle = cl; g.fillRect(x - 4 - sw, y - 14 - sw, 3, 2);
  g.fillStyle = e.acid; g.fillRect(x - 2 - pulse - sw, y - 11 - pulse - sw, 4 + pulse * 2 + sw * 2, 4 + pulse * 2 + sw * 2);
  g.fillStyle = '#fff'; g.fillRect(x - 1, y - 10, 1, 1);
  g.fillStyle = cd; g.fillRect(x - 5, y - 5, 10, 1);
}
function drawBrute(g, e, t) {
  const sh = e.state === 'tele' ? (Math.random() < 0.5 ? 1 : -1) : 0;
  const x = Math.round(e.x) + sh, y = Math.round(e.y); const F = e.flash > 0;
  const c = F ? '#fff' : e.col, cd = F ? '#fff' : shade(e.col, -0.55), cl = F ? '#fff' : shade(e.col, 0.25), pl = F ? '#fff' : '#3a3448';
  const fx = Math.cos(e.face) >= 0 ? 1 : -1; const step = Math.sin(t * 9 + e.seed) > 0 ? 1 : 0;
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x - 10, y - 2, 20, 3);
  g.fillStyle = OUT; g.fillRect(x - 7, y - 5, 5, 5); g.fillRect(x + 2, y - 5, 5, 5);
  g.fillStyle = cd; g.fillRect(x - 6, y - 4 - step, 3, 4); g.fillRect(x + 3, y - 4 - (1 - step), 3, 4);
  g.fillStyle = OUT; g.fillRect(x - 10, y - 20, 20, 16);
  g.fillStyle = c; g.fillRect(x - 9, y - 19, 18, 14);
  g.fillStyle = cl; g.fillRect(x - 9, y - 19, 18, 2);
  g.fillStyle = pl; g.fillRect(x - 8, y - 19, 5, 4); g.fillRect(x - 2, y - 20, 5, 4); g.fillRect(x + 4, y - 19, 5, 4);
  g.fillStyle = F ? '#fff' : '#5a5470'; g.fillRect(x - 8, y - 19, 5, 1); g.fillRect(x - 2, y - 20, 5, 1); g.fillRect(x + 4, y - 19, 5, 1);
  g.fillStyle = cd; g.fillRect(x - 9, y - 7, 18, 2);
  // arms
  g.fillStyle = OUT; g.fillRect(x + fx * 8 - 2, y - 14, 5, 10); g.fillRect(x - fx * 10 - 1, y - 14, 4, 8);
  g.fillStyle = c; g.fillRect(x + fx * 8 - 1, y - 13, 3, 8); g.fillStyle = cd; g.fillRect(x + fx * 8 - 1, y - 6, 3, 1);
  const eye = e.state === 'tele' || e.state === 'charge' ? '#ff2a2a' : '#ffef5a';
  g.fillStyle = eye; g.fillRect(x + fx * 4 - 1, y - 14, 2, 1); g.fillRect(x + fx * 1 - 1, y - 14, 2, 1);
}
function drawNest(g, e, t) {
  const x = Math.round(e.x), y = Math.round(e.y); const F = e.flash > 0;
  const c = F ? '#fff' : e.col, cd = F ? '#fff' : shade(e.col, -0.55), cl = F ? '#fff' : shade(e.col, 0.3);
  const p = Math.sin(t * 3 + e.seed) > 0.3 ? 1 : 0;
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x - 10, y - 2, 20, 3);
  g.fillStyle = OUT; g.fillRect(x - 9 - p, y - 16 - p, 18 + p * 2, 16 + p);
  g.fillStyle = cd; g.fillRect(x - 8 - p, y - 15 - p, 16 + p * 2, 15 + p);
  g.fillStyle = c; g.fillRect(x - 7 - p, y - 14 - p, 14 + p * 2, 10);
  g.fillStyle = cl; g.fillRect(x - 6, y - 14 - p, 5, 2); g.fillRect(x + 2, y - 11, 3, 1);
  g.fillStyle = cd; g.fillRect(x - 3, y - 12, 1, 8); g.fillRect(x + 3, y - 13, 1, 8);
  g.fillStyle = e.acid; g.fillRect(x - 2, y - 17 - p, 4, 3);
  g.fillStyle = '#fff'; g.fillRect(x - 1, y - 17 - p, 1, 1);
}
function drawStalker(g, e, t) {
  const x = Math.round(e.x), y = Math.round(e.y); const F = e.flash > 0;
  g.globalAlpha = F ? 1 : e.vis;
  const c = F ? '#fff' : e.col, cd = F ? '#fff' : shade(e.col, -0.5);
  const fx = Math.cos(e.face) >= 0 ? 1 : -1; const st = Math.sin(t * 12 + e.seed) > 0 ? 1 : 0;
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 4, y - 1, 8, 2);
  g.fillStyle = OUT; g.fillRect(x - 3, y - 18, 7, 18);
  g.fillStyle = cd; g.fillRect(x - 2, y - 6, 2, 6 - st); g.fillRect(x + 1, y - 6, 2, 5 + st);
  g.fillStyle = c; g.fillRect(x - 2, y - 17, 5, 11);
  g.fillStyle = cd; g.fillRect(x - 2, y - 13, 5, 1);
  g.fillStyle = '#fff'; g.fillRect(x + fx, y - 15, 1, 1);
  const claw = e.state === 'tele' ? 3 : 0;
  pxLine(g, x + fx * 2, y - 11, x + fx * (7 + claw), y - 7 - claw, F ? '#fff' : '#e8f0ff');
  pxLine(g, x - fx * 2, y - 11, x - fx * 5, y - 6, F ? '#fff' : '#c8d0e8');
  g.globalAlpha = 1;
}

/* ----- Props ----- */
function drawProp(g, p, t, B) {
  const x = Math.round(p.x), y = Math.round(p.y); const s = p.seed;
  switch (p.type) {
    case 'plant': {
      const sw = Math.round(Math.sin(t * 1.6 + s) * 1.5);
      pxLine(g, x, y, x + sw, y - p.h, '#1e5a30'); pxLine(g, x + 1, y, x + sw + 1, y - p.h, '#2e7a3a');
      g.fillStyle = OUT; g.fillRect(x + sw - 2, y - p.h - 4, 6, 5);
      g.fillStyle = p.col; g.fillRect(x + sw - 1, y - p.h - 3, 4, 3);
      g.fillStyle = '#fff'; g.fillRect(x + sw, y - p.h - 3, 1, 1);
      g.fillStyle = '#2e6a34'; g.fillRect(x - 3, y - 3, 3, 2); g.fillRect(x + 2, y - 4, 3, 2);
      break;
    }
    case 'fern': {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(t * 1.3 + s + i) * 0.08; const L = 6 + (i % 2) * 3;
        pxLine(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, i % 2 ? '#2f6a2a' : '#3f8a34');
        g.fillStyle = '#9dff5a'; g.fillRect(Math.round(x + Math.cos(a) * L), Math.round(y + Math.sin(a) * L), 1, 1);
      }
      break;
    }
    case 'mush': {
      const cols = [p.col, shade(p.col, -0.3)];
      for (let i = 0; i < 3; i++) {
        const mx = x + (i - 1) * 4, h = 3 + ((s + i * 3) % 4);
        g.fillStyle = '#c8b8e0'; g.fillRect(mx, y - h, 1, h);
        g.fillStyle = OUT; g.fillRect(mx - 2, y - h - 2, 5, 3); g.fillStyle = cols[i % 2]; g.fillRect(mx - 1, y - h - 2, 3, 2);
      }
      break;
    }
    case 'crystal': {
      const pulse = 0.5 + Math.sin(t * 2 + s) * 0.5;
      const cs = [[0, 10, 3], [-4, 6, 2], [4, 7, 2], [2, 4, 2]];
      for (const [dx, h, w] of cs) {
        g.fillStyle = OUT; g.fillRect(x + dx - 1, y - h - 1, w + 2, h + 1);
        g.fillStyle = mix('#3a7ad0', '#bff4ff', pulse * 0.6); g.fillRect(x + dx, y - h, w, h);
        g.fillStyle = '#e8fcff'; g.fillRect(x + dx, y - h, 1, Math.max(1, h - 3));
      }
      break;
    }
    case 'crate': {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 7, y - 1, 15, 3);
      g.fillStyle = OUT; g.fillRect(x - 7, y - 11, 14, 11);
      g.fillStyle = p.col; g.fillRect(x - 6, y - 10, 12, 9);
      g.fillStyle = shade(p.col, 0.3); g.fillRect(x - 6, y - 10, 12, 2);
      g.fillStyle = shade(p.col, -0.35); g.fillRect(x - 6, y - 3, 12, 2); g.fillRect(x - 1, y - 8, 2, 5);
      g.fillStyle = '#5aff8a'; if (s % 3 === 0) g.fillRect(x + 3, y - 7, 1, 1);
      break;
    }
    case 'console': {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 6, y - 1, 12, 2);
      g.fillStyle = OUT; g.fillRect(x - 6, y - 12, 12, 12);
      g.fillStyle = '#3a404e'; g.fillRect(x - 5, y - 11, 10, 10);
      const fl = Math.sin(t * 13 + s) > -0.8 || Math.random() < 0.6;
      g.fillStyle = fl ? (s % 2 ? '#4af0ff' : '#5aff8a') : '#123'; g.fillRect(x - 4, y - 10, 8, 4);
      g.fillStyle = '#fff'; if (fl) g.fillRect(x - 3 + Math.floor(t * 6 + s) % 6, y - 9, 1, 1);
      g.fillStyle = '#ff9a3a'; g.fillRect(x - 3, y - 4, 1, 1); g.fillStyle = '#ff3a4a'; g.fillRect(x, y - 4, 1, 1);
      break;
    }
    case 'drill': {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 8, y - 1, 16, 3);
      g.fillStyle = OUT; g.fillRect(x - 7, y - 16, 14, 16);
      g.fillStyle = '#5a4a3a'; g.fillRect(x - 6, y - 15, 12, 10);
      g.fillStyle = '#ffb347'; g.fillRect(x - 6, y - 15, 12, 2);
      for (let i = 0; i < 6; i++) { g.fillStyle = (i + Math.floor(t * 10)) % 2 ? '#222' : '#ffd04a'; g.fillRect(x - 6 + i * 2, y - 13, 2, 1); }
      const r = Math.floor(t * 12) % 3; g.fillStyle = '#8a8a9a'; g.fillRect(x - 2, y - 5, 4, 5); g.fillStyle = '#c8c8d8'; g.fillRect(x - 2 + r, y - 5, 1, 5);
      g.fillStyle = '#ff3a2a'; if (Math.sin(t * 4 + s) > 0) g.fillRect(x + 4, y - 11, 1, 1);
      break;
    }
    case 'rune': {
      const pulse = 0.5 + Math.sin(t * 1.5 + s) * 0.5;
      g.fillStyle = OUT; g.fillRect(x - 5, y - 22, 10, 22);
      g.fillStyle = '#4a4f9a'; g.fillRect(x - 4, y - 21, 8, 21);
      g.fillStyle = '#6a70c0'; g.fillRect(x - 4, y - 21, 8, 2); g.fillRect(x - 4, y - 21, 1, 20);
      g.fillStyle = mix('#3a4a8a', '#bff4ff', pulse); g.fillRect(x - 1, y - 17, 2, 2); g.fillRect(x - 2, y - 13, 4, 1); g.fillRect(x - 1, y - 10, 2, 3); g.fillRect(x - 2, y - 5, 1, 1); g.fillRect(x + 1, y - 5, 1, 1);
      break;
    }
    case 'vent': {
      g.fillStyle = OUT; g.fillRect(x - 5, y - 4, 10, 4); g.fillStyle = '#3a2a24'; g.fillRect(x - 4, y - 3, 8, 2);
      g.fillStyle = '#ff7a2a'; g.fillRect(x - 3, y - 3, 6, 1);
      break;
    }
    case 'bones': {
      g.fillStyle = '#d8d0c0'; g.fillRect(x - 4, y - 2, 6, 1); g.fillRect(x + 1, y - 4, 1, 4); g.fillRect(x - 3, y - 4, 3, 2);
      break;
    }
    case 'lamp': {
      g.fillStyle = OUT; g.fillRect(x - 2, y - 14, 4, 14); g.fillStyle = '#4a4e5a'; g.fillRect(x - 1, y - 13, 2, 13);
      g.fillStyle = p.col; g.fillRect(x - 2, y - 15, 4, 2);
      break;
    }
  }
}

/* ----- Pickups & interactables ----- */
function drawPickup(g, p, t) {
  const bob = Math.round(Math.sin(t * 4 + p.seed) * 1.5);
  const x = Math.round(p.x), y = Math.round(p.y) + bob;
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 3, Math.round(p.y) + 3, 6, 2);
  if (p.kind === 'shard') {
    g.fillStyle = OUT; g.fillRect(x - 3, y - 5, 6, 9);
    g.fillStyle = p.col; g.fillRect(x - 2, y - 4, 4, 7); g.fillStyle = shade(p.col, 0.6); g.fillRect(x - 2, y - 4, 1, 5);
    g.fillStyle = shade(p.col, -0.4); g.fillRect(x + 1, y + 1, 1, 2);
  } else if (p.kind === 'core') {
    g.fillStyle = OUT; g.fillRect(x - 4, y - 4, 8, 8);
    g.fillStyle = '#3a4258'; g.fillRect(x - 3, y - 3, 6, 6);
    g.fillStyle = Math.sin(t * 8 + p.seed) > 0 ? '#4af0ff' : '#2a8aa8'; g.fillRect(x - 2, y - 2, 4, 4);
    g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, 1, 1);
  } else if (p.kind === 'artifact') {
    const a = t * 2; const hue = ['#ff7ad9', '#7af4ff', '#ffd04a', '#b98aff'][Math.floor(t * 3) % 4];
    g.fillStyle = OUT; g.fillRect(x - 5, y - 10, 10, 12);
    g.fillStyle = '#c8a24a'; g.fillRect(x - 4, y - 9, 8, 10); g.fillStyle = '#ffe08a'; g.fillRect(x - 4, y - 9, 8, 1);
    g.fillStyle = hue; g.fillRect(x - 2, y - 7, 4, 5); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 7, 1, 1);
    for (let i = 0; i < 3; i++) { const aa = a + i * TAU / 3; g.fillStyle = hue; g.fillRect(Math.round(x + Math.cos(aa) * 8), Math.round(y - 4 + Math.sin(aa) * 3), 1, 1); }
  } else if (p.kind === 'med') {
    g.fillStyle = OUT; g.fillRect(x - 4, y - 4, 8, 7); g.fillStyle = '#e8ecf4'; g.fillRect(x - 3, y - 3, 6, 5);
    g.fillStyle = '#ff3a4a'; g.fillRect(x - 1, y - 3, 2, 5); g.fillRect(x - 3, y - 1, 6, 1);
  } else if (p.kind === 'nade') {
    g.fillStyle = OUT; g.fillRect(x - 3, y - 4, 6, 7); g.fillStyle = '#3a6a3a'; g.fillRect(x - 2, y - 3, 4, 5);
    g.fillStyle = '#ffd04a'; g.fillRect(x - 1, y - 4, 2, 1);
  }
}

function drawGenerator(g, o, t) {
  const x = Math.round(o.x), y = Math.round(o.y);
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x - 11, y - 1, 22, 3);
  g.fillStyle = OUT; g.fillRect(x - 10, y - 20, 20, 20);
  g.fillStyle = '#4a5064'; g.fillRect(x - 9, y - 19, 18, 18);
  g.fillStyle = '#6a7290'; g.fillRect(x - 9, y - 19, 18, 2);
  g.fillStyle = '#2a2e3a'; g.fillRect(x - 7, y - 15, 8, 8);
  const on = o.done; const spin = on ? Math.floor(t * 20) % 4 : 0;
  g.fillStyle = '#8a92a8'; if (spin % 2) { g.fillRect(x - 4, y - 15, 2, 8); } else { g.fillRect(x - 7, y - 12, 8, 2); }
  g.fillStyle = on ? '#5aff8a' : (Math.sin(t * 6) > 0 ? '#ff3a3a' : '#5a1a1a'); g.fillRect(x + 3, y - 15, 4, 2);
  g.fillStyle = '#ffb347'; g.fillRect(x + 3, y - 11, 4, 1); g.fillRect(x + 3, y - 8, 4, 1);
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#222' : '#ffd04a'; g.fillRect(x - 9 + i * 5, y - 3, 4, 2); }
}
function drawAnomaly(g, o, t) {
  const x = Math.round(o.x), y = Math.round(o.y) - 8;
  const n = o.done ? 6 : 14;
  for (let i = 0; i < n; i++) {
    const a = t * (o.done ? 0.6 : 2.2) + i * TAU / n; const r = 7 + Math.sin(t * 3 + i) * 2;
    g.fillStyle = i % 2 ? '#b98aff' : '#ff7ad9'; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.6), 1, 1);
  }
  g.fillStyle = o.done ? '#3a2a5a' : '#120820'; g.fillRect(x - 3, y - 2, 6, 4);
  g.fillStyle = '#fff'; if (!o.done && Math.sin(t * 9) > 0) g.fillRect(x, y, 1, 1);
}
function drawCache(g, o, t) {
  const x = Math.round(o.x), y = Math.round(o.y);
  const open = o.done ? 2 : 0;
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 8, y - 1, 16, 3);
  g.fillStyle = OUT; g.fillRect(x - 8, y - 9, 16, 9);
  g.fillStyle = '#3a4a5a'; g.fillRect(x - 7, y - 8, 14, 7);
  g.fillStyle = OUT; g.fillRect(x - 8, y - 12 - open, 16, 4);
  g.fillStyle = '#4a6070'; g.fillRect(x - 7, y - 11 - open, 14, 2);
  g.fillStyle = '#5aff8a'; g.fillRect(x - 1, y - 7, 2, 4); g.fillRect(x - 2, y - 6, 4, 2);
}

/* Dropship (top-down 3/4) */
function drawDropship(g, x, y, t, lift, doorOpen) {
  x = Math.round(x); y = Math.round(y - lift);
  if (lift > 2) { g.fillStyle = 'rgba(0,0,0,' + clamp(0.5 - lift / 300, 0.1, 0.5) + ')'; g.fillRect(x - 18, Math.round(y + lift) - 3, 36, 6); }
  g.fillStyle = OUT; g.fillRect(x - 22, y - 22, 44, 20); g.fillRect(x - 14, y - 30, 28, 30);
  // wings
  g.fillStyle = '#4a5268'; g.fillRect(x - 21, y - 21, 10, 18); g.fillRect(x + 11, y - 21, 10, 18);
  g.fillStyle = '#ff8a3a'; g.fillRect(x - 21, y - 21, 10, 2); g.fillRect(x + 11, y - 21, 10, 2);
  // hull
  g.fillStyle = '#6a7490'; g.fillRect(x - 13, y - 29, 26, 27);
  g.fillStyle = '#8a96b0'; g.fillRect(x - 13, y - 29, 26, 3); g.fillRect(x - 13, y - 29, 2, 26);
  g.fillStyle = '#3a4258'; g.fillRect(x - 13, y - 5, 26, 3);
  // cockpit
  g.fillStyle = '#4af0ff'; g.fillRect(x - 6, y - 27, 12, 4); g.fillStyle = '#c8fcff'; g.fillRect(x - 6, y - 27, 4, 1);
  // ramp / door
  g.fillStyle = doorOpen ? '#1a1c26' : '#4a5268'; g.fillRect(x - 6, y - 14, 12, 12);
  if (doorOpen) { g.fillStyle = '#ffd04a'; g.fillRect(x - 5, y - 13, 10, 1); g.fillStyle = '#3a4258'; g.fillRect(x - 6, y - 2, 12, 4); }
  // stripes
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#1a1c26' : '#ffd04a'; g.fillRect(x - 12 + i * 3, y - 19, 3, 2); g.fillRect(x + 1 + i * 3, y - 19, 3, 2); }
  // nav lights
  const bl = Math.floor(t * 3) % 2;
  g.fillStyle = bl ? '#ff3a3a' : '#5a1a1a'; g.fillRect(x - 21, y - 4, 2, 2);
  g.fillStyle = bl ? '#5a1a1a' : '#5aff8a'; g.fillRect(x + 19, y - 4, 2, 2);
}

/* ----- Pixel text for in-canvas labels (tiny 3x5 font for numbers only) ----- */
const DIGITS = { '0': 0x7B6F, '1': 0x2C97, '2': 0x73E7, '3': 0x73CF, '4': 0x5BC9, '5': 0x79CF, '6': 0x79EF, '7': 0x7249, '8': 0x7BEF, '9': 0x7BCF, '+': 0x05D0, '-': 0x01C0, '!': 0x2482 };
function drawDigits(g, str, x, y, col) {
  str = String(str); x = Math.round(x - str.length * 2); y = Math.round(y);
  for (let i = 0; i < str.length; i++) {
    const m = DIGITS[str[i]]; if (m === undefined) { continue; }
    for (let b = 0; b < 15; b++) if (m & (1 << (14 - b))) { const px = x + i * 4 + (b % 3), py = y + Math.floor(b / 3); g.fillStyle = OUT; g.fillRect(px + 1, py + 1, 1, 1); g.fillStyle = col; g.fillRect(px, py, 1, 1); }
  }
}
