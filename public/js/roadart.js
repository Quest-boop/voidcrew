'use strict';
/* ===================== VOIDCREW — A LONG ROAD: art for the world, the TV, Grandma ===================== */
function rr(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function shadowE(g, x, y, w, h, a) { g.fillStyle = `rgba(20,24,50,${a || 0.28})`; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); }
function drawRoadProp(g, p, t) {
  const x = Math.round(p.x), y = Math.round(p.y), sd = p.seed || 0;
  switch (p.type) {
    case 'pine': {
      const s = p.s || 1, h = Math.round(26 * s), w = Math.round(9 * s); const D = p.dark ? ['#16281f', '#1e3428', '#2a4434'] : ['#1f3a2e', '#2a4a3a', '#36584a'];
      shadowE(g, x + 3, y + 1, w + 2, 3); rr(g, '#3a2a1e', x - 1, y - 5, 3, 6);
      for (let k = 0; k < 3; k++) { const ty = y - 3 - k * h * 0.27, tw = w * (1 - k * 0.24), th = h * 0.42;
        g.fillStyle = D[0]; g.beginPath(); g.moveTo(x - tw, ty); g.lineTo(x + tw, ty); g.lineTo(x, ty - th); g.fill();
        g.fillStyle = D[1]; g.beginPath(); g.moveTo(x - tw * 0.2, ty); g.lineTo(x + tw, ty); g.lineTo(x, ty - th); g.fill();
        g.fillStyle = '#eef3fb'; g.beginPath(); g.moveTo(x - tw * 0.55, ty - th * 0.45); g.lineTo(x + tw * 0.15, ty - th * 0.5); g.lineTo(x, ty - th); g.fill();
        rr(g, '#e2e9f5', x - tw + 1, ty - 1, tw * 0.7, 1); rr(g, '#ffffff', x + 1, ty - 2, tw * 0.5, 1); }
      break;
    }
    case 'deadtree': { shadowE(g, x + 2, y + 1, 5, 2); g.strokeStyle = '#4a3e3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 20); g.stroke(); g.lineWidth = 1; g.beginPath(); for (const [a, l, h] of [[-0.8, 9, 14], [0.7, 8, 17], [-0.4, 6, 9], [0.9, 7, 7]]) { g.moveTo(x, y - h); g.lineTo(x + Math.sin(a) * l, y - h - Math.cos(a) * l); } g.stroke(); rr(g, '#eef3fb', x - 5, y - 22, 3, 1); rr(g, '#eef3fb', x + 4, y - 23, 3, 1); rr(g, '#eef3fb', x - 1, y - 21, 2, 1); break; }
    case 'rock': { const r = p.rr || 6; shadowE(g, x + 2, y + 1, r + 2, 3); g.fillStyle = '#4a4e60'; g.beginPath(); g.ellipse(x, y - r * 0.5, r, r * 0.75, 0, 0, TAU); g.fill(); g.fillStyle = '#5e6276'; g.beginPath(); g.ellipse(x - 1, y - r * 0.6, r * 0.8, r * 0.55, 0, 0, TAU); g.fill(); g.fillStyle = '#eef3fb'; g.beginPath(); g.ellipse(x - 1, y - r * 0.95, r * 0.75, r * 0.35, 0, 0, TAU); g.fill(); rr(g, '#ffffff', x - r * 0.4, y - r * 1.1, 2, 1); break; }
    case 'drift': { g.fillStyle = '#c8d2e6'; g.beginPath(); g.ellipse(x, y, 10, 3, 0, 0, TAU); g.fill(); g.fillStyle = '#f2f6fc'; g.beginPath(); g.ellipse(x - 1, y - 1, 8, 2.2, 0, 0, TAU); g.fill(); break; }
    case 'bush': { shadowE(g, x + 1, y + 1, 5, 2); g.fillStyle = '#2a3a3a'; g.beginPath(); g.ellipse(x, y - 3, 5, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#eef3fb'; g.beginPath(); g.ellipse(x - 1, y - 5, 4, 2, 0, 0, TAU); g.fill(); break; }
    case 'debris': { rr(g, '#5a5e6a', x - 4, y - 1, 6, 2); rr(g, '#7a5a3a', x + 1, y - 2, 4, 1); rr(g, '#3a3c46', x - 2, y + 1, 3, 1); break; }
    case 'log': { shadowE(g, x, y + 1, 9, 2); rr(g, '#4a3626', x - 9, y - 4, 18, 5); rr(g, '#5e4632', x - 9, y - 4, 18, 1); rr(g, '#8a6a4a', x + 8, y - 4, 2, 5); rr(g, '#eef3fb', x - 7, y - 5, 12, 1); break; }
    case 'marker': { rr(g, OUT, x - 1, y - 12, 3, 13); rr(g, '#ff8a2a', x, y - 11, 1, 4); rr(g, '#1a1a22', x, y - 7, 1, 6); rr(g, '#fff4c8', x, y - 10, 1, 1); break; }
    case 'pothole': { g.fillStyle = '#22242c'; g.beginPath(); g.ellipse(x, y, 7, 3, 0, 0, TAU); g.fill(); g.fillStyle = '#6a94c0'; g.beginPath(); g.ellipse(x, y, 5, 2, 0, 0, TAU); g.fill(); rr(g, '#c8e4f6', x - 3, y - 1, 3, 1); break; }
    case 'wreck': {
      const hz = Math.abs(Math.cos(p.a || 0)) > 0.6, col = p.burnt ? '#2a2628' : p.col || '#5a6a8a', dk = shade(col, -0.35), str = p.salv === 0;
      if (hz) { shadowE(g, x + 2, y + 2, 16, 5); rr(g, '#16161c', x - 12, y - 1, 5, 3); rr(g, '#16161c', x + 7, y - 1, 5, 3); rr(g, dk, x - 14, y - 9, 28, 8); rr(g, col, x - 14, y - 11, 28, 3); rr(g, shade(col, 0.15), x - 6, y - 16, 14, 6); rr(g, str ? '#0a0a10' : '#2a3a4a', x - 5, y - 15, 12, 3); rr(g, '#eef3fb', x - 6, y - 17, 14, 1); rr(g, '#eef3fb', x - 14, y - 12, 7, 1);
        if (p.rust || p.burnt) { rr(g, '#8a4a22', x - 10, y - 7, 3, 4); rr(g, '#6a3418', x + 4, y - 8, 2, 5); } rr(g, '#fff4c8', x + 13, y - 8, 1, 2); if (str) rr(g, '#3a3c46', x - 2, y - 8, 6, 5); }
      else { shadowE(g, x + 2, y + 2, 9, 7); rr(g, '#16161c', x - 9, y - 8, 3, 5); rr(g, '#16161c', x + 6, y - 8, 3, 5); rr(g, '#16161c', x - 9, y + 3, 3, 4); rr(g, '#16161c', x + 6, y + 3, 3, 4); rr(g, dk, x - 7, y - 12, 14, 18); rr(g, col, x - 7, y - 14, 14, 16); rr(g, str ? '#0a0a10' : '#2a3a4a', x - 6, y - 10, 12, 4); rr(g, shade(col, 0.15), x - 6, y - 6, 12, 6); rr(g, '#eef3fb', x - 6, y - 5, 12, 2); if (p.rust || p.burnt) rr(g, '#8a4a22', x - 3, y - 1, 3, 3); }
      if (p.burnt && (sd % 3 === 0)) { const f = Math.sin(t * 9 + sd) > 0; rr(g, f ? '#ff8a3a' : '#ffd04a', x - 2, y - 14 - (f ? 1 : 0), 2, 2); }
      break;
    }
    case 'scrap': { const str = p.salv === 0; shadowE(g, x + 2, y + 1, 10, 3); rr(g, '#4a3a32', x - 9, y - 6, 18, 6); rr(g, '#6a4a32', x - 7, y - 10, 9, 5); rr(g, '#7a7e88', x - 1, y - 12, 8, 7); rr(g, '#8a5636', x + 3, y - 8, 6, 4); rr(g, '#1a1a22', x - 8, y - 11, 5, 5); rr(g, '#3a3a44', x - 7, y - 10, 3, 3); g.strokeStyle = '#a8b0c0'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 3, y - 13); g.lineTo(x + 6, y - 16); g.stroke(); if (!str) { rr(g, '#c87a3a', x + 1, y - 12, 2, 1); rr(g, '#4af0ff', x - 4, y - 7, 1, 1); } rr(g, '#eef3fb', x - 6, y - 13, 6, 1); rr(g, '#eef3fb', x + 2, y - 13, 4, 1); break; }
    case 'lamp': {
      shadowE(g, x + 4, y + 1, 4, 2); rr(g, '#2a2c36', x - 1, y - 28, 3, 29); rr(g, '#3a3c48', x, y - 28, 1, 27); rr(g, '#2a2c36', x - 1, y - 29, 7, 2);
      if (p.widow) { rr(g, '#3a3a44', x + 3, y - 29, 6, 2); rr(g, '#ffd890', x + 4, y - 27, 4, 5); rr(g, '#fff4d0', x + 5, y - 26, 2, 2); rr(g, '#3a3a44', x + 3, y - 22, 6, 1); if (Math.sin(t * 1.3 + sd) > 0.97) rr(g, '#ff3a3a', x + 5, y - 25, 1, 1); }
      else { rr(g, '#4a4c58', x + 3, y - 28, 6, 3); rr(g, p.dead ? '#3a3c48' : '#fff0c8', x + 4, y - 26, 4, 1); }
      rr(g, '#eef3fb', x - 1, y - 30, 6, 1); break;
    }
    case 'fence': { const c1 = p.white ? '#e8e4dc' : '#6a4e3a', c2 = p.white ? '#c8c0b4' : '#4a3628'; rr(g, c2, x - 8, y - 7, 16, 1); rr(g, c2, x - 8, y - 3, 16, 1); for (let k = -8; k < 8; k += 4) { rr(g, c1, x + k, y - 10, 2, 10); rr(g, '#eef3fb', x + k, y - 11, 2, 1); } break; }
    case 'mailbox': { rr(g, '#3a2a22', x, y - 8, 2, 9); rr(g, OUT, x - 3, y - 13, 8, 6); rr(g, '#4a6a9a', x - 2, y - 12, 6, 4); rr(g, '#c83a2a', x + 4, y - 14, 1, 3); rr(g, '#eef3fb', x - 3, y - 14, 7, 1); break; }
    case 'snowman': { const s = p.small ? 0.7 : 1; shadowE(g, x + 2, y + 1, 7 * s, 2); g.fillStyle = '#e8eef8'; g.beginPath(); g.arc(x, y - 5 * s, 6 * s, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y - 13 * s, 4.5 * s, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y - 19 * s, 3.4 * s, 0, TAU); g.fill(); g.fillStyle = '#c8d2e6'; g.beginPath(); g.arc(x + 2 * s, y - 4 * s, 4 * s, 0, TAU); g.fill();
      rr(g, '#c83a2a', x - 4 * s, y - 16 * s, 8 * s, 2); rr(g, '#c83a2a', x + 2 * s, y - 16 * s, 2, 5 * s); rr(g, OUT, x - 2 * s, y - 20 * s, 1, 1); rr(g, OUT, x + 1 * s, y - 20 * s, 1, 1); rr(g, '#ff8a2a', x, y - 19 * s, 3 * s, 1); rr(g, OUT, x, y - 13 * s, 1, 1); rr(g, OUT, x, y - 10 * s, 1, 1);
      if (p.hat || !p.small) { rr(g, '#1a1a22', x - 3 * s, y - 23 * s, 6 * s, 1); rr(g, '#1a1a22', x - 2 * s, y - 27 * s, 4 * s, 4 * s); } g.strokeStyle = '#4a3a2a'; g.beginPath(); g.moveTo(x - 4 * s, y - 13 * s); g.lineTo(x - 9 * s, y - 17 * s); g.moveTo(x + 4 * s, y - 13 * s); g.lineTo(x + 9 * s, y - 16 * s); g.stroke(); break; }
    case 'sign': { rr(g, '#3a2a22', x - 1, y - 14, 2, 15); rr(g, OUT, x - 13, y - 22, 26, 10); rr(g, p.warm ? '#7a2a22' : '#2a5a3a', x - 12, y - 21, 24, 8); rr(g, '#f4eedc', x - 10, y - 19, 20, 1); rr(g, '#f4eedc', x - 8, y - 16, 14, 1); rr(g, '#eef3fb', x - 13, y - 23, 26, 1); break; }
    case 'forksign': { rr(g, '#3a2a22', x - 1, y - 16, 2, 17); for (const [dy, s] of [[-18, 1], [-12, -1]]) { g.fillStyle = OUT; g.beginPath(); g.moveTo(x - 9 * s, y + dy - 3); g.lineTo(x + 7 * s, y + dy - 3); g.lineTo(x + 10 * s, y + dy); g.lineTo(x + 7 * s, y + dy + 3); g.lineTo(x - 9 * s, y + dy + 3); g.fill(); g.fillStyle = '#c8b890'; g.beginPath(); g.moveTo(x - 8 * s, y + dy - 2); g.lineTo(x + 7 * s, y + dy - 2); g.lineTo(x + 9 * s, y + dy); g.lineTo(x + 7 * s, y + dy + 2); g.lineTo(x - 8 * s, y + dy + 2); g.fill(); g.strokeStyle = '#4a3a2a'; g.beginPath(); g.moveTo(x - 6 * s, y + dy - 1); g.lineTo(x + 4 * s, y + dy + 1); g.moveTo(x - 4 * s, y + dy + 1); g.lineTo(x + 5 * s, y + dy - 1); g.stroke(); } rr(g, '#eef3fb', x - 9, y - 22, 18, 1); break; }
    case 'xmastree': { const s = p.big ? 1.4 : 1, h = 26 * s, w = 10 * s; shadowE(g, x + 2, y + 1, w, 3); rr(g, '#8a2a22', x - 3, y - 4, 6, 4); g.fillStyle = '#1f4a2e'; g.beginPath(); g.moveTo(x - w, y - 4); g.lineTo(x + w, y - 4); g.lineTo(x, y - 4 - h); g.fill(); g.fillStyle = '#2a5a3a'; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + w, y - 4); g.lineTo(x, y - 4 - h); g.fill();
      const cols = ['#ff4a4a', '#ffd04a', '#4ab0ff', '#5aff8a', '#ff7ad9']; for (let k = 0; k < 14; k++) { const ky = y - 6 - (k / 14) * h * 0.9, kw = w * (1 - (k / 14) * 0.9); const kx = x + Math.sin(k * 2.3) * kw * 0.85; if (Math.sin(t * 4 + k * 1.9) > -0.2) rr(g, cols[k % 5], kx, ky, 1, 1); }
      g.strokeStyle = '#e8c860'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - w * 0.8, y - 7); g.quadraticCurveTo(x, y - 9 - h * 0.25, x + w * 0.6, y - 7 - h * 0.3); g.stroke(); rr(g, '#ffe680', x - 1, y - 6 - h, 3, 3); rr(g, '#fff', x, y - 5 - h, 1, 1); break; }
    case 'barrel': { shadowE(g, x + 1, y + 1, 5, 2); rr(g, OUT, x - 5, y - 10, 10, 11); rr(g, '#5a3a2a', x - 4, y - 9, 8, 9); rr(g, '#7a4a2a', x - 4, y - 6, 8, 1); rr(g, '#7a4a2a', x - 4, y - 3, 8, 1); for (let k = 0; k < 4; k++) { const fh = 3 + Math.abs(Math.sin(t * 9 + k * 2 + sd)) * 5; rr(g, k % 2 ? '#ffd04a' : '#ff6a2a', x - 4 + k * 2, y - 10 - fh, 2, fh); } break; }
    case 'pylon': { shadowE(g, x + 6, y + 2, 10, 3); g.strokeStyle = '#4a4e5a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 2, y - 52); g.moveTo(x + 7, y); g.lineTo(x + 2, y - 52); for (let k = 0; k < 6; k++) { const yy = y - k * 9, w0 = 7 - k * 0.85, w1 = 7 - (k + 1) * 0.85; g.moveTo(x - w0, yy); g.lineTo(x + w1, yy - 9); g.moveTo(x + w0, yy); g.lineTo(x - w1, yy - 9); } g.moveTo(x - 12, y - 44); g.lineTo(x + 12, y - 44); g.moveTo(x - 9, y - 36); g.lineTo(x + 9, y - 36); g.stroke(); rr(g, '#a8b0c0', x - 12, y - 45, 2, 2); rr(g, '#a8b0c0', x + 10, y - 45, 2, 2); if (Math.sin(t * 2 + sd) > 0.9) rr(g, '#ff3a3a', x - 1, y - 54, 2, 2); break; }
    case 'neon': { rr(g, '#2a2c36', x - 1, y - 20, 2, 21); rr(g, OUT, x - 10, y - 32, 20, 12); const on = !(Math.sin(t * 11 + sd) > 0.8 && sd % 2); rr(g, '#1a1c28', x - 9, y - 31, 18, 10); g.fillStyle = on ? p.col : shade(p.col, -0.6); for (let k = 0; k < (p.txt || 'OPEN').length && k < 5; k++) { rr(g, on ? p.col : shade(p.col, -0.6), x - 8 + k * 3.4, y - 29, 2, 5); if (k % 2) rr(g, on ? p.col : shade(p.col, -0.6), x - 8 + k * 3.4, y - 27, 3, 1); } rr(g, '#eef3fb', x - 10, y - 33, 20, 1); break; }
    case 'pillar': { shadowE(g, x + 3, y + 2, 9, 3); rr(g, '#5a5e6a', x - 7, y - 44, 14, 45); rr(g, '#6a6e7a', x - 7, y - 44, 4, 45); rr(g, '#4a4e5a', x + 4, y - 44, 3, 45); rr(g, sd % 2 ? '#ff4a9a' : '#4af0ff', x - 4, y - 18, 6, 2); rr(g, '#c8a0ff', x - 2, y - 15, 5, 1); rr(g, '#eef3fb', x - 7, y - 45, 14, 1); break; }
    case 'rail': { if (p.broken) { g.strokeStyle = '#8a8e9a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 8, y - 5); g.lineTo(x - 1, y - 6); g.lineTo(x + 6, y - 1); g.stroke(); rr(g, '#5a5e6a', x - 7, y - 5, 2, 5); break; } rr(g, '#4a4e5a', x - 6, y - 5, 2, 5); rr(g, '#4a4e5a', x + 4, y - 5, 2, 5); rr(g, '#a8b0c0', x - 8, y - 7, 16, 2); rr(g, '#7a7e8a', x - 8, y - 5, 16, 1); rr(g, '#eef3fb', x - 8, y - 8, 16, 1); break; }
    case 'barricade': { shadowE(g, x + 1, y + 1, 10, 3); rr(g, '#8a8e98', x - 10, y - 8, 20, 8); rr(g, '#9aa0aa', x - 9, y - 9, 18, 2); for (let k = -9; k < 10; k += 5) { rr(g, '#ff8a2a', x + k, y - 6, 2, 4); } rr(g, '#eef3fb', x - 9, y - 10, 18, 1); break; }
    case 'closed': { rr(g, '#3a3c46', x - 7, y - 10, 2, 11); rr(g, '#3a3c46', x + 5, y - 10, 2, 11); rr(g, OUT, x - 10, y - 18, 20, 8); rr(g, '#e8e4dc', x - 9, y - 17, 18, 6); for (let k = -9; k < 9; k += 4) rr(g, '#c82a2a', x + k, y - 17, 2, 6); rr(g, '#eef3fb', x - 10, y - 19, 20, 1); break; }
    case 'nest': { g.fillStyle = '#3a0a14'; g.beginPath(); g.ellipse(x, y, 16, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#6a1420'; g.beginPath(); g.ellipse(x - 2, y - 1, 12, 4, 0, 0, TAU); g.fill(); for (let k = 0; k < 6; k++) { const ex = x - 10 + k * 4, ey = y - 2 + Math.sin(k * 2) * 2; g.fillStyle = '#a8202e'; g.beginPath(); g.ellipse(ex, ey, 2.2, 2.8 + Math.sin(t * 3 + k) * 0.3, 0, 0, TAU); g.fill(); rr(g, '#ff9aa8', ex - 1, ey - 2, 1, 1); } break; }
    case 'pump': { shadowE(g, x + 2, y + 1, 7, 3); rr(g, OUT, x - 6, y - 20, 12, 21); rr(g, '#d8dce6', x - 5, y - 19, 10, 19); rr(g, '#2a8ab0', x - 5, y - 19, 10, 3); rr(g, '#0a1a24', x - 3, y - 14, 6, 5); rr(g, Math.sin(t * 3 + sd) > 0 ? '#4af0ff' : '#2a8ab0', x - 2, y - 13, 4, 1); rr(g, '#5aff8a', x - 2, y - 11, 2, 1); rr(g, '#3a3c46', x + 5, y - 12, 2, 8); g.strokeStyle = '#1a1c24'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 6, y - 6); g.quadraticCurveTo(x + 10, y - 2, x + 8, y - 12); g.stroke(); rr(g, '#ffd04a', x - 4, y - 4, 8, 1); break; }
    case 'cpost': { rr(g, '#c8ccd8', x - 2, y - 34, 4, 35); rr(g, '#a8acb8', x + 1, y - 34, 1, 35); rr(g, '#ff8a2a', x - 2, y - 6, 4, 2); break; }
    case 'depotsign': { rr(g, '#2a2c36', x - 1, y - 40, 3, 41); rr(g, OUT, x - 16, y - 58, 32, 18); const on = Math.sin(t * 13 + sd) < 0.92; rr(g, '#141822', x - 15, y - 57, 30, 16); rr(g, on ? '#ffd04a' : '#5a4a2a', x - 13, y - 55, 4, 12); rr(g, on ? '#ffd04a' : '#5a4a2a', x - 9, y - 50, 3, 2); const nc = sd % 2 ? '#ff4a9a' : '#4af0ff'; for (let k = 0; k < 5; k++) rr(g, on || k % 2 ? nc : shade(nc, -0.6), x - 6 + k * 4, y - 54, 3, 4); rr(g, '#c8ccd8', x - 6, y - 47, 18, 2); rr(g, '#eef3fb', x - 16, y - 59, 32, 1); break; }
    case 'shelf': { rr(g, OUT, x - 8, y - 16, 16, 17); rr(g, '#5a5e6a', x - 7, y - 15, 14, 15); for (let r = 0; r < 3; r++) { rr(g, '#3a3c46', x - 7, y - 10 + r * 5, 14, 1); for (let k = 0; k < 4; k++) if ((sd + k + r) % 3) rr(g, ['#c83a2a', '#4a8aff', '#ffd04a', '#5aff8a'][(k + r) % 4], x - 6 + k * 3, y - 13 + r * 5, 2, 3); } break; }
    case 'crate': { shadowE(g, x + 1, y + 1, 7, 2); if (p.open) { rr(g, OUT, x - 7, y - 7, 14, 8); rr(g, '#5a4430', x - 6, y - 6, 12, 6); rr(g, '#2a2018', x - 5, y - 5, 10, 3); rr(g, '#7a5a3a', x - 7, y - 12, 14, 3); break; } rr(g, OUT, x - 7, y - 11, 14, 12); rr(g, '#8a6a44', x - 6, y - 10, 12, 10); rr(g, '#6a5034', x - 6, y - 6, 12, 1); rr(g, '#6a5034', x - 1, y - 10, 1, 10); rr(g, '#a8844e', x - 6, y - 10, 12, 1); rr(g, '#4af0ff', x - 4, y - 9, 1, 1); break; }
    case 'dumpster': { const str = p.salv === 0; shadowE(g, x + 2, y + 2, 13, 4); rr(g, OUT, x - 12, y - 14, 24, 15); rr(g, '#2a5a3a', x - 11, y - 13, 22, 13); rr(g, '#1a4a2a', x - 11, y - 6, 22, 1); rr(g, str ? '#1a1a22' : '#3a6a4a', x - 12, y - 17, 24, 4); if (!str) rr(g, '#eef3fb', x - 11, y - 18, 20, 1); else { rr(g, '#3a6a4a', x - 12, y - 24, 24, 3); } rr(g, '#c8a24a', x - 3, y - 10, 6, 2); break; }
    case 'tv': { rr(g, '#3a2a20', x - 9, y - 5, 18, 6); rr(g, '#2a1e16', x - 8, y - 1, 2, 3); rr(g, '#2a1e16', x + 6, y - 1, 2, 3); rr(g, OUT, x - 10, y - 19, 20, 14); rr(g, '#6a5a4a', x - 9, y - 18, 18, 12); const on = p.on; rr(g, on ? '#4ab0e0' : '#141820', x - 7, y - 17, 13, 10); if (on) { for (let k = 0; k < 10; k += 2) rr(g, '#2a7ab0', x - 7, y - 17 + k, 13, 1); rr(g, '#c8f4ff', x - 6, y - 16, 4, 1); } else rr(g, '#2a3040', x - 6, y - 16, 3, 1); rr(g, '#c8a24a', x + 7, y - 15, 1, 1); rr(g, '#c8a24a', x + 7, y - 12, 1, 1); g.strokeStyle = '#8a8e9a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 2, y - 19); g.lineTo(x - 7, y - 26); g.moveTo(x + 2, y - 19); g.lineTo(x + 6, y - 27); g.stroke(); break; }
    case 'fireplace': { rr(g, OUT, x - 12, y - 18, 24, 19); rr(g, '#7a3a30', x - 11, y - 17, 22, 17); for (let r = 0; r < 17; r += 3) rr(g, '#5a2a24', x - 11, y - 17 + r, 22, 1); rr(g, '#1a0e0a', x - 6, y - 10, 12, 10); for (let k = 0; k < 4; k++) { const fh = 2 + Math.abs(Math.sin(t * 8 + k * 1.7)) * 5; rr(g, k % 2 ? '#ffd04a' : '#ff6a2a', x - 5 + k * 3, y - 1 - fh, 2, fh); } rr(g, '#5a3a2a', x - 13, y - 20, 26, 3); rr(g, '#c83a2a', x - 9, y - 23, 3, 3); rr(g, '#2a6a3a', x + 5, y - 23, 3, 3); break; }
    case 'rug': { g.fillStyle = '#6a2a2a'; g.beginPath(); g.ellipse(x, y, 28, 14, 0, 0, TAU); g.fill(); g.strokeStyle = '#c8a24a'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 24, 11, 0, 0, TAU); g.stroke(); g.fillStyle = '#8a3a2a'; g.beginPath(); g.ellipse(x, y, 14, 6, 0, 0, TAU); g.fill(); break; }
    case 'couch': { shadowE(g, x, y + 2, 20, 4); rr(g, OUT, x - 19, y - 12, 38, 13); rr(g, '#8a3a3a', x - 18, y - 11, 36, 11); rr(g, '#a84a44', x - 18, y - 11, 36, 3); rr(g, '#7a2a2a', x - 18, y - 6, 36, 1); rr(g, '#6a2a2a', x - 20, y - 13, 4, 14); rr(g, '#6a2a2a', x + 16, y - 13, 4, 14); rr(g, '#c8b890', x - 10, y - 14, 6, 4); break; }
    case 'lampin': { rr(g, '#3a2a20', x, y - 20, 1, 21); rr(g, OUT, x - 5, y - 26, 11, 7); rr(g, '#ffd890', x - 4, y - 25, 9, 5); rr(g, '#3a2a20', x - 3, y, 7, 1); break; }
    case 'photo': { rr(g, '#5a3a22', x - 4, y - 8, 8, 7); rr(g, '#c8d8e8', x - 3, y - 7, 6, 5); rr(g, '#8a7a6a', x - 1, y - 6, 2, 3); break; }
    case 'fridge': { shadowE(g, x, y + 1, 7, 2); rr(g, OUT, x - 7, y - 24, 14, 25); rr(g, '#d8dce6', x - 6, y - 23, 12, 23); rr(g, '#b8bcc6', x - 6, y - 14, 12, 1); rr(g, '#8a8e98', x + 3, y - 20, 1, 4); rr(g, '#8a8e98', x + 3, y - 11, 1, 6); rr(g, '#ffd04a', x - 4, y - 21, 2, 2); rr(g, '#ff4a4a', x - 1, y - 19, 2, 2); break; }
    case 'counter': { rr(g, OUT, x - 8, y - 12, 16, 13); rr(g, '#6a5040', x - 7, y - 11, 14, 11); rr(g, '#c8c0b0', x - 8, y - 13, 16, 3); rr(g, '#4a3428', x - 7, y - 6, 14, 1); if (sd % 3 === 0) { rr(g, '#c8ccd8', x - 3, y - 16, 5, 3); } if (sd % 3 === 1) rr(g, '#c83a2a', x + 2, y - 15, 3, 2); break; }
    case 'table': { shadowE(g, x, y + 2, 12, 3); rr(g, '#4a3222', x - 10, y - 4, 2, 5); rr(g, '#4a3222', x + 8, y - 4, 2, 5); rr(g, '#7a5638', x - 11, y - 8, 22, 5); rr(g, '#8a6644', x - 11, y - 8, 22, 1); rr(g, '#e8e4dc', x - 3, y - 10, 5, 2); rr(g, '#c83a2a', x + 4, y - 11, 2, 3); break; }
    case 'bed': { shadowE(g, x, y + 2, 14, 4); rr(g, OUT, x - 13, y - 13, 26, 14); rr(g, '#4a5a8a', x - 12, y - 12, 24, 12); rr(g, '#5a6a9a', x - 12, y - 12, 24, 2); rr(g, '#e8e4dc', x - 12, y - 12, 7, 11); rr(g, '#c8c0b0', x - 12, y - 2, 7, 1); rr(g, '#3a2a20', x - 14, y - 15, 3, 16); break; }
    case 'dresser': { rr(g, OUT, x - 7, y - 14, 14, 15); rr(g, '#6a4a34', x - 6, y - 13, 12, 13); rr(g, '#4a3222', x - 6, y - 9, 12, 1); rr(g, '#4a3222', x - 6, y - 5, 12, 1); rr(g, '#c8a24a', x - 1, y - 11, 2, 1); rr(g, '#c8a24a', x - 1, y - 7, 2, 1); break; }
    case 'workbench': { shadowE(g, x, y + 2, 13, 3); rr(g, OUT, x - 13, y - 12, 26, 13); rr(g, '#6a5034', x - 12, y - 11, 24, 11); rr(g, '#8a6a44', x - 13, y - 13, 26, 3); rr(g, '#7a7e88', x - 9, y - 16, 5, 3); rr(g, '#c83a2a', x + 2, y - 15, 6, 2); rr(g, '#ffd04a', x + 6, y - 16, 2, 1); break; }
    case 'toolwall': { rr(g, '#4a3a2a', x - 14, y - 8, 28, 9); for (let k = 0; k < 6; k++) rr(g, ['#a8b0c0', '#c83a2a', '#ffd04a', '#7a7e88'][k % 4], x - 12 + k * 4, y - 7 + (k % 2), 2, 5); break; }
    case 'oilcan': { rr(g, OUT, x - 3, y - 7, 6, 8); rr(g, '#c83a2a', x - 2, y - 6, 4, 6); rr(g, '#ffd04a', x - 2, y - 4, 4, 1); break; }
    case 'gdoor': { const k = p.k || 0, h = Math.round(16 * (1 - k)); if (h <= 0) { rr(g, '#3a3c46', x - 3, y - 22, 6, 3); break; } rr(g, OUT, x - 3, y - 8 - h + 8, 6, h + 1); rr(g, '#8a8e98', x - 2, y - 7 - h + 8, 4, h); for (let q = 0; q < h; q += 3) rr(g, '#6a6e78', x - 2, y - 7 - h + 8 + q, 4, 1); break; }
    case 'wreath': { g.strokeStyle = '#2a5a3a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 10, 4, 0, TAU); g.stroke(); rr(g, '#c82a2a', x - 2, y - 6, 4, 2); for (let k = 0; k < 4; k++) rr(g, '#ffd04a', x + Math.cos(k * 1.6) * 4 - 0.5, y - 10 + Math.sin(k * 1.6) * 4, 1, 1); break; }
    case 'chimney': { rr(g, OUT, x - 5, y - 24, 10, 14); rr(g, '#7a3a30', x - 4, y - 23, 8, 13); rr(g, '#eef3fb', x - 5, y - 25, 10, 2); break; }
    default: return false;
  }
  return true;
}
// overhead things drawn above everyone: the station canopy, overpasses, tunnel portals
function drawRoadOverhead(g, p, t, fade) {
  const x = Math.round(p.x), y = Math.round(p.y);
  g.globalAlpha = fade;
  if (p.type === 'canopy') { const w = p.w, h = p.h, X = x - w / 2, Y = y - h / 2 - 34; rr(g, OUT, X - 1, Y - 1, w + 2, h + 2); rr(g, '#d8dce6', X, Y, w, h); rr(g, '#2a8ab0', X, Y + h - 6, w, 6); rr(g, '#4af0ff', X, Y + h - 6, w, 1); for (let k = 8; k < w; k += 16) rr(g, '#c8ccd8', X + k, Y, 1, h - 6); rr(g, '#eef3fb', X, Y, w, 3); rr(g, '#ffffff', X + 4, Y + 1, w - 8, 1); const txt = 'VOLT-N-GO'; g.fillStyle = '#ffd04a'; for (let k = 0; k < txt.length; k++) if (txt[k] !== '-') rr(g, '#ffd04a', X + w / 2 - 22 + k * 5, Y + h - 5, 3, 4); }
  else if (p.type === 'overpass') { const I = Game.match && Game.match.I; if (!I) { g.globalAlpha = 1; return; } const c = I.roadC[Math.floor(p.x / TS)] || RD.MID; const y0 = (c - RD.ROADW - 4) * TS - 44, y1 = (c + RD.ROADW + 4) * TS - 44; rr(g, OUT, x - 13, y0, 26, y1 - y0); rr(g, '#6a6e7a', x - 12, y0, 24, y1 - y0); rr(g, '#5a5e6a', x - 12, y0, 3, y1 - y0); rr(g, '#5a5e6a', x + 9, y0, 3, y1 - y0); rr(g, '#d8b04a', x - 1, y0, 2, y1 - y0); for (let k = y0; k < y1; k += 9) rr(g, '#7a7e8a', x - 12, k, 24, 1); rr(g, '#e8eef8', x - 12, y0, 24, 4); rr(g, '#1a1c24', x - 4, y0 + (y1 - y0) * 0.6, 9, 7); }
  else if (p.type === 'tunnelmouth') { const I = Game.match && Game.match.I; if (!I) { g.globalAlpha = 1; return; } const c = I.roadC[Math.floor(p.x / TS)] || RD.MID; const y0 = (c - RD.ROADW - 2) * TS - 30, y1 = (c + RD.ROADW + 2) * TS - 20; rr(g, OUT, x - 9, y0, 18, y1 - y0); rr(g, '#7a7e8a', x - 8, y0, 16, y1 - y0); rr(g, '#5a5e6a', x - 8, y0 + 4, 4, y1 - y0 - 8); rr(g, '#ffd04a', x + 2, y0 + 6, 2, y1 - y0 - 12); rr(g, '#eef3fb', x - 9, y0 - 3, 18, 4); }
  g.globalAlpha = 1;
}
function drawWheelItem(g, w, t, hot) {
  const x = Math.round(w.x), y = Math.round(w.y); shadowE(g, x + 1, y + 1, 7, 3);
  g.fillStyle = '#16161c'; g.beginPath(); g.ellipse(x, y - 2, 7, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#2a2a34'; g.beginPath(); g.ellipse(x, y - 3, 6.5, 3.4, 0, 0, TAU); g.fill();
  g.fillStyle = '#9aa0ae'; g.beginPath(); g.ellipse(x, y - 3, 3, 1.6, 0, 0, TAU); g.fill(); rr(g, '#c8ccd8', x - 1, y - 4, 2, 1);
  if (hot) { g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); g.strokeStyle = '#ffd04a'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y - 3, 9, 5.5, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
}
function drawMat(g, it, t) {
  const x = Math.round(it.x), y = Math.round(it.y + Math.sin(t * 3 + (it.seed || 0)) * 1); shadowE(g, x, y + 2, 4, 1.5);
  if (it.id === 'scrap') { rr(g, OUT, x - 4, y - 5, 8, 6); rr(g, '#8a8e98', x - 3, y - 4, 6, 4); rr(g, '#c8ccd8', x - 3, y - 4, 3, 1); rr(g, '#5a5e6a', x + 1, y - 2, 2, 2); }
  else if (it.id === 'wire') { rr(g, OUT, x - 4, y - 5, 8, 6); rr(g, '#c87a3a', x - 3, y - 4, 6, 4); rr(g, '#ffb36a', x - 3, y - 4, 6, 1); rr(g, '#8a4a22', x - 3, y - 2, 6, 1); }
  else { rr(g, OUT, x - 3, y - 7, 6, 8); rr(g, '#3aa85a', x - 2, y - 6, 4, 6); rr(g, '#8aff9a', x - 2, y - 6, 1, 3); rr(g, '#c8ccd8', x - 1, y - 8, 2, 2); }
}
const MAT_INFO = { scrap: { n: 'Scrap', icon: '⚙', c: '#c8ccd8' }, wire: { n: 'Wire', icon: '➰', c: '#ffb36a' }, chem: { n: 'Chems', icon: '⚗', c: '#8aff9a' } };
// Grandma Gene, waving from her door
function drawGrandma(g, x, y, t, wave) {
  x = Math.round(x); y = Math.round(y); shadowE(g, x, y + 1, 5, 2);
  rr(g, '#3a2a4a', x - 4, y - 9, 8, 9); rr(g, '#4a3a5a', x - 4, y - 9, 3, 9); rr(g, '#1a1a22', x - 3, y - 1, 2, 1); rr(g, '#1a1a22', x + 1, y - 1, 2, 1);
  rr(g, '#c82a2a', x - 4, y - 17, 8, 9); rr(g, '#e84a3a', x - 4, y - 17, 2, 9); rr(g, '#f4eedc', x - 3, y - 14, 1, 1); rr(g, '#f4eedc', x + 1, y - 12, 1, 1); rr(g, '#2a8a4a', x - 1, y - 16, 2, 1);
  rr(g, '#f0c8a8', x - 3, y - 23, 6, 6); rr(g, '#d8d8e0', x - 4, y - 25, 8, 3); rr(g, '#d8d8e0', x - 2, y - 27, 4, 2); rr(g, '#c8c8d0', x - 4, y - 23, 1, 3); rr(g, '#c8c8d0', x + 3, y - 23, 1, 3);
  rr(g, '#3a3040', x - 2, y - 21, 2, 1); rr(g, '#3a3040', x + 1, y - 21, 2, 1); rr(g, '#c87a6a', x - 1, y - 19, 2, 1);
  const a = wave ? -2.2 + Math.sin(t * 9) * 0.5 : 0.3; const ex = x + 4 + Math.cos(a) * 4, ey = y - 15 + Math.sin(a) * 4, hx = ex + Math.cos(a - 0.3) * 4, hy = ey + Math.sin(a - 0.3) * 4;
  g.strokeStyle = '#c82a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y - 15); g.lineTo(ex, ey); g.stroke(); rr(g, '#f0c8a8', hx - 1, hy - 1, 2, 2);
  rr(g, '#c82a2a', x - 6, y - 15, 2, 6); rr(g, '#f0c8a8', x - 6, y - 9, 2, 2);
}
// Grandma's face for the holo-message (drawn once into a tiny canvas, then scaled up crisp)
let _gmaFace = null;
function grandmaFace() {
  if (_gmaFace) return _gmaFace; const [c, g] = mkCanvas(32, 32); const P = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  P('#2a3a6a', 0, 0, 32, 32); for (let k = 0; k < 8; k++) P('#3a4a7a', (k * 7) % 30, (k * 11) % 30, 2, 2);
  P('#c82a2a', 6, 24, 20, 8); P('#e84a3a', 6, 24, 20, 2); P('#f4eedc', 9, 27, 1, 1); P('#f4eedc', 14, 29, 1, 1); P('#f4eedc', 20, 27, 1, 1); P('#f4eedc', 24, 30, 1, 1); P('#2a8a4a', 12, 25, 8, 2);
  P('#f0c8a8', 10, 9, 12, 15); P('#e0b090', 10, 20, 12, 4); P('#f8d8b8', 11, 10, 6, 3);
  P('#d8d8e0', 9, 5, 14, 6); P('#e8e8f0', 12, 2, 8, 5); P('#c8c8d0', 8, 8, 2, 9); P('#c8c8d0', 22, 8, 2, 9); P('#b8b8c0', 13, 4, 6, 1);
  P('#5a4a5a', 11, 14, 4, 3); P('#5a4a5a', 17, 14, 4, 3); P('#c8e8ff', 12, 15, 2, 1); P('#c8e8ff', 18, 15, 2, 1); P('#3a2a3a', 15, 15, 2, 1);
  P('#2a1a2a', 13, 16, 1, 1); P('#2a1a2a', 19, 16, 1, 1); P('#e8a0a0', 11, 18, 2, 1); P('#e8a0a0', 19, 18, 2, 1);
  P('#a85a5a', 13, 20, 6, 1); P('#c87a7a', 14, 21, 4, 1); P('#d09878', 15, 17, 2, 2);
  _gmaFace = c; return c;
}
// the TV: an old holo-CRT with wood paneling and rabbit-ear antennas
function drawTVMessage(u, SW, SH, k, t, typed, msgOn) {
  const w = Math.min(SW * 0.8, 620, SH * 0.66 / 0.62), h = w * 0.62, X = SW / 2 - w / 2, Y = SH * 0.46 - h / 2; const s = easeOut(clamp(k, 0, 1));
  u.save(); u.translate(SW / 2, SH * 0.46); u.scale(0.6 + s * 0.4, 0.6 + s * 0.4); u.translate(-SW / 2, -SH * 0.46); u.globalAlpha = s;
  u.strokeStyle = '#8a8e9a'; u.lineWidth = 3; u.beginPath(); u.moveTo(SW / 2 - 20, Y); u.lineTo(SW / 2 - 90, Y - 80); u.moveTo(SW / 2 + 20, Y); u.lineTo(SW / 2 + 110, Y - 70); u.stroke(); u.fillStyle = '#c8ccd8'; u.beginPath(); u.arc(SW / 2 - 90, Y - 80, 5, 0, TAU); u.arc(SW / 2 + 110, Y - 70, 5, 0, TAU); u.fill();
  u.fillStyle = '#2a1a12'; u.fillRect(X - 26, Y - 22, w + 52, h + 64); u.fillStyle = '#6a4630'; u.fillRect(X - 20, Y - 16, w + 40, h + 52); for (let q = 0; q < h + 52; q += 7) { u.fillStyle = q % 14 ? '#5e3e2a' : '#74503a'; u.fillRect(X - 20, Y - 16 + q, w + 40, 2); }
  u.fillStyle = '#1a1210'; u.fillRect(X - 6, Y - 6, w + 12, h + 12);
  const scr = u.createRadialGradient(SW / 2, Y + h / 2, 10, SW / 2, Y + h / 2, w * 0.7); scr.addColorStop(0, msgOn ? '#1e3a66' : '#20242c'); scr.addColorStop(1, msgOn ? '#0a1430' : '#0a0c10'); u.fillStyle = scr; u.fillRect(X, Y, w, h);
  if (!msgOn) { for (let n = 0; n < 900; n++) { u.fillStyle = Math.random() < 0.5 ? '#c8ccd8' : '#4a4e58'; u.fillRect(X + Math.random() * w, Y + Math.random() * h, 2, 2); } }
  else {
    for (let n = 0; n < 40; n++) { const fx = X + ((n * 97 + t * 30 * (1 + n % 3)) % w), fy = Y + ((n * 53 + t * 40 * (1 + n % 2)) % h); u.fillStyle = 'rgba(232,240,255,0.5)'; u.fillRect(fx, fy, 2, 2); }
    u.fillStyle = '#ffd04a'; u.fillRect(X, Y, w, h * 0.12); u.fillStyle = '#3a2a10'; u.font = `${Math.round(h * 0.065)}px Silkscreen, monospace`; u.textAlign = 'left'; u.textBaseline = 'middle'; u.fillText('✉  NEW MESSAGE FROM GRANDMA GENE', X + w * 0.04, Y + h * 0.06);
    const fs = h * 0.5, fx = X + w * 0.05, fy = Y + h * 0.2; u.imageSmoothingEnabled = false; u.fillStyle = '#ffd04a'; u.fillRect(fx - 4, fy - 4, fs + 8, fs + 8); u.drawImage(grandmaFace(), fx, fy + Math.sin(t * 2) * 2, fs, fs);
    if (Math.sin(t * 5) > 0.9) { u.fillStyle = 'rgba(122,244,255,0.25)'; u.fillRect(fx, fy + (t * 60 % fs), fs, 4); }
    u.fillStyle = '#c8e8ff'; u.font = `${Math.round(h * 0.05)}px Silkscreen, monospace`; u.fillText('GRANDMA GENE', fx, fy + fs + h * 0.07);
    const tx = X + w * 0.05 + fs + w * 0.05, tw = w - (tx - X) - w * 0.04; u.fillStyle = '#ffffff'; u.font = `${Math.round(h * 0.085)}px VT323, monospace`;
    const words = typed.split(' '); let line = '', ly = Y + h * 0.3; for (const wd of words) { const test = line ? line + ' ' + wd : wd; if (u.measureText(test).width > tw) { u.fillText(line, tx, ly); line = wd; ly += h * 0.11; } else line = test; } u.fillText(line + (Math.sin(t * 8) > 0 ? '▌' : ''), tx, ly);
    if (typed.length > 30) { u.fillStyle = '#ff5a7a'; u.font = `${Math.round(h * 0.1)}px VT323, monospace`; u.fillText('♥', tx, ly + h * 0.14); }
  }
  for (let q = 0; q < h; q += 3) { u.fillStyle = 'rgba(0,0,0,0.18)'; u.fillRect(X, Y + q, w, 1); }
  u.fillStyle = 'rgba(255,255,255,0.05)'; u.beginPath(); u.ellipse(X + w * 0.3, Y + h * 0.2, w * 0.35, h * 0.12, -0.2, 0, TAU); u.fill();
  u.fillStyle = '#c8a24a'; u.beginPath(); u.arc(X + w + 10, Y + h * 0.2, 7, 0, TAU); u.arc(X + w + 10, Y + h * 0.42, 7, 0, TAU); u.fill(); u.fillStyle = '#ff3a3a'; u.fillRect(X + w * 0.9, Y + h + 14, 10, 6);
  u.restore(); u.globalAlpha = 1;
}
// menu card: the truck on a snowy road at dusk, and something huge in the dark behind it
function drawRoadArt(g, w, h, t, A) {
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2a2450'); sky.addColorStop(0.6, '#6a4a7a'); sky.addColorStop(1, '#c87a7a'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d8dff0'; g.fillRect(0, h * 0.42, w, h); g.fillStyle = '#c4ccde'; for (let k = 0; k < 30; k++) g.fillRect(((k * 53 - t * 70) % (w + 40) + w + 40) % (w + 40) - 20, h * 0.45 + (k * 37) % (h * 0.5), 8, 1);
  g.fillStyle = '#3a3c48'; g.fillRect(0, h * 0.62, w, 22); g.fillStyle = '#d8b04a'; for (let k = 0; k < 8; k++) g.fillRect(((k * 34 - t * 120) % (w + 34) + w + 34) % (w + 34) - 17, h * 0.62 + 10, 10, 2);
  for (let k = 0; k < 6; k++) { const px = ((k * 61 - t * 70) % (w + 60) + w + 60) % (w + 60) - 30; drawRoadProp(g, { type: 'pine', x: px, y: h * 0.56 - (k % 2) * 6, s: 0.8 + (k % 3) * 0.15, seed: k }, t); }
  if (!A.truck) { A.truck = { x: w * 0.6, y: h * 0.62 + 11, a: 0, wheels: [1, 1, 1, 1], ready: true, steerVis: 0, bump: 0, ctl: { t: 1 }, flash: 0 }; }
  const T = A.truck; T.bump = Math.max(0, Math.sin(t * 7)) * 0.3; drawTruck(g, T, 'low', t); drawTruck(g, T, 'high', t);
  g.globalCompositeOperation = 'lighter'; drawGlow(g, w * 0.6 + 40, h * 0.62 + 4, 40, '#fff4c8', 0.5); g.globalCompositeOperation = 'source-over';
  const he = 0.4 + 0.3 * Math.sin(t * 0.8); g.globalAlpha = he; g.fillStyle = '#0a0612'; g.beginPath(); g.ellipse(18, h * 0.5, 26, 16, 0, 0, TAU); g.fill(); g.strokeStyle = '#0a0612'; g.lineWidth = 2; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(26, h * 0.35); g.lineTo(26 + s * 8, h * 0.2); g.lineTo(22 + s * 14, h * 0.12); } g.stroke(); g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.fillRect(30, h * 0.37, 2, 2); ['#ff3a3a', '#5aff6a', '#ffd04a'].forEach((c, i) => { if (Math.sin(t * 5 + i * 2) > 0) { g.fillStyle = c; g.fillRect(22 + i * 6, h * 0.16 + i * 3, 2, 2); } });
  g.fillStyle = '#fff'; for (let k = 0; k < 40; k++) g.fillRect(((k * 47 + t * 20) % w), ((k * 31 + t * 30 * (1 + k % 3)) % h), 1, 1);
}
