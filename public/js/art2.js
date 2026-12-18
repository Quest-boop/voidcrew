'use strict';
/* ===================== VOIDCREW ROYALE — skinned astronauts, island props, loot art ===================== */
const _hue = t => { const h = (t * 80) % 360; return `hsl(${h},90%,65%)`; };

/* Astronaut with cosmetics: human proportions (dome helmet, neck, broad shoulders, waist, two legs) and two
   independently posed arms. Legs follow movement; torso, head, arms and gun follow aim. Hands grip the gun,
   swing while walking, reach for the mag on reload, come to the chest when healing. */
function limb(g, x0, y0, x1, y1, col, edge) { if (edge) { pxLine(g, x0, y0 + 1, x1, y1 + 1, OUT, 2); } pxLine(g, x0, y0, x1, y1, col, 2); if (edge) pxLine(g, x0, y0, x1, y1, shade(col, 0.25), 1); }
function hand(g, x, y, col) { x = Math.round(x); y = Math.round(y); g.fillStyle = OUT; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = col; g.fillRect(x, y, 2, 2); }
function drawAstronaut(g, x, y, o) {
  x = Math.round(x); y = Math.round(y);
  const L = o.look || {}; const sk = L.skin || COS.s_recruit; const F = o.flash > 0; const t = o.t || 0;
  const suit = o.suit || sk.suit; let trim = sk.trim; if (sk.anim === 'rainbow') trim = _hue(t);
  const S = F ? '#fff' : suit, SD = F ? '#fff' : shade(suit, -0.4), SL = F ? '#fff' : shade(suit, 0.35), TR = F ? '#fff' : trim;
  const dark = sk.helm === 'slit';
  const H = F ? '#fff' : (dark ? shade(suit, -0.15) : '#e4e9f2'), HD = F ? '#fff' : (dark ? shade(suit, -0.45) : '#8f9ab0'), HDD = F ? '#fff' : '#4a5266';
  const GLOVE = F ? '#fff' : (dark ? shade(suit, -0.55) : '#c8d0e0'), BOOT = F ? '#fff' : '#3a4050';
  const visor = F ? '#fff' : (o.visor || sk.visor);
  g.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
  if (!o.noShadow) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 4, y - 1, 9, 2); g.fillRect(x - 3, y - 2, 7, 4); }
  if (o.knocked) {
    // lying on the ground, clawing forward
    const cr = o.moving ? Math.sin(t * 10) : 0; const ext = Math.round(cr * 2);
    g.fillStyle = OUT; g.fillRect(x - 9, y - 6, 17, 6);
    g.fillStyle = SD; g.fillRect(x - 8, y - 4, 4, 2); g.fillStyle = BOOT; g.fillRect(x - 9, y - 4, 1, 2);
    g.fillStyle = S; g.fillRect(x - 5, y - 5, 7, 4); g.fillStyle = SL; g.fillRect(x - 5, y - 5, 7, 1); g.fillStyle = TR; g.fillRect(x - 2, y - 4, 1, 2);
    g.fillStyle = OUT; g.fillRect(x + 1, y - 7, 6, 6); g.fillStyle = H; g.fillRect(x + 2, y - 6, 4, 4); g.fillStyle = visor; g.fillRect(x + 4, y - 5, 2, 2);
    hand(g, x + 6 + ext, y - 7, GLOVE); hand(g, x + 6 - ext, y - 2, GLOVE);
    if (Math.floor(t * 4) % 2) { g.fillStyle = '#ff3a3a'; g.fillRect(x - 2, y - 9, 2, 2); }
    g.globalAlpha = 1; return;
  }
  const ca = Math.cos(o.aim), sa = Math.sin(o.aim); const fx = ca >= 0 ? 1 : -1; const up = sa < -0.45;
  const mv = o.moving, ph = o.phase || 0, fall = o.fall;
  const breathe = Math.sin(t * 2.2) > 0.85 ? -1 : 0;
  const bob = fall ? 0 : mv ? (Math.abs(Math.sin(ph)) > 0.55 ? -1 : 0) : breathe;
  const s1 = Math.sin(ph); const mdx = mv ? Math.cos(o.moveAng || 0) : 0;
  // ---------- legs ----------
  const leg = (lx, lift, stride) => {
    g.fillStyle = OUT; g.fillRect(lx - 1, y - 7 - lift, 4, 7 + lift);
    g.fillStyle = SD; g.fillRect(lx, y - 6 - lift, 2, 3);               // thigh
    g.fillStyle = S; g.fillRect(lx + stride, y - 4 - lift, 2, 2);       // shin
    g.fillStyle = BOOT; g.fillRect(lx + stride - (fx < 0 ? 1 : 0), y - 2 - lift, 3, 2); // boot
    g.fillStyle = OUT; g.fillRect(lx + stride - (fx < 0 ? 1 : 0) - 1, y - lift, 5, 1);
  };
  if (fall) { leg(x - 4, 1, -1); leg(x + 2, 1, 1); }
  else { const lA = mv && s1 > 0.3 ? 1 : 0, lB = mv && s1 < -0.3 ? 1 : 0; const st = mv ? Math.round(s1 * 1.3 * Math.sign(mdx || 0)) : 0; leg(x - 3, lA, st); leg(x + 1, lB, -st); }
  const by = y + bob;
  // ---------- gun + arm geometry ----------
  const reload = o.reload || 0, using = o.using || 0;
  const W = o.gun ? (WEAPON_LOOK[o.gun] || WEAPON_LOOK.rifle) : null; const wr = L.wrap && L.wrap.body ? L.wrap : null;
  const dip = reload ? Math.sin(reload * Math.PI) * 0.5 * fx : 0; const ga = o.aim + dip; const gca = Math.cos(ga), gsa = Math.sin(ga);
  const rec = (o.recoil || 0) * 2.5, ads = o.ads ? 1 : 0;
  const shR = { x: x + 3, y: by - 11 }, shL = { x: x - 4, y: by - 11 };            // shoulders (screen right / left)
  const near = fx > 0 ? shR : shL, far = fx > 0 ? shL : shR;
  const gx = x + fx * 2 + gca * (3 + ads) - ca * rec, gy = by - 8 + gsa * 3 - sa * rec;   // grip point
  let hN, hF; // near hand (trigger) and far hand (support)
  if (W && !using) {
    const len = W.len + ads; hN = { x: gx, y: gy };
    const sup = o.gun === 'pistol' ? 1.5 : len * 0.6; hF = { x: gx + gca * sup, y: gy + gsa * sup };
    if (reload) { const k = Math.sin(reload * Math.PI); const mx = gx + gca * 2 - gsa * 4 * fx, my = gy + gsa * 2 + 4; hF = { x: lerp(hF.x, mx, k), y: lerp(hF.y, my + Math.sin(t * 20) * k, k) }; }
  } else if (using) { const bb = Math.sin(t * 8) * 1; hN = { x: x + 1, y: by - 10 + bb }; hF = { x: x - 2, y: by - 10 - bb }; }
  else if (fall) { hN = { x: x + 7, y: by - 14 }; hF = { x: x - 8, y: by - 14 }; }
  else { const sw = mv ? s1 * 2.2 : 0; hN = { x: near.x + fx * 1 + mdx * sw * 0.6, y: by - 6 + (mv ? -Math.abs(sw) * 0.3 : 0) + (fx > 0 ? 0 : 0) }; hF = { x: far.x - fx * 1 - mdx * sw * 0.6, y: by - 6 }; if (mv && Math.abs(mdx) < 0.5) { hN.y += s1 * 1.5; hF.y -= s1 * 1.5; } }
  const drawGun = () => {
    if (!W || using) return;
    const len = W.len + ads; const ex = gx + gca * len, ey = gy + gsa * len, bx0 = gx - gca * 2, by0 = gy - gsa * 2;
    pxLine(g, bx0, by0 + 1, ex, ey + 1, OUT, W.w); pxLine(g, bx0, by0, ex, ey, F ? '#fff' : (wr ? wr.body : W.body), W.w);
    pxLine(g, gx + gca, gy + gsa - 0.4, ex - gca, ey - gsa - 0.4, F ? '#fff' : (wr ? wr.hi : W.hi), 1);
    if (o.att && o.att.scope) { g.fillStyle = '#4af0ff'; g.fillRect(Math.round(gx + gca * 3), Math.round(gy + gsa * 3 - 2), 2, 1); }
    if (o.att && o.att.mag || reload) { g.fillStyle = reload ? OUT : '#ffd04a'; g.fillRect(Math.round(gx + gca * 2 - gsa * 2), Math.round(gy + gsa * 2 + 2), 1, 2); }
    g.fillStyle = W.tip; g.fillRect(Math.round(ex), Math.round(ey), 1, 1);
  };
  const drawArms = () => {
    limb(g, far.x + (far === shL ? 0 : 1), far.y + 1, hF.x, hF.y, F ? '#fff' : shade(suit, -0.18), false);
    drawGun();
    limb(g, near.x + (near === shL ? 0 : 1), near.y + 1, hN.x, hN.y, S, true);
    hand(g, hF.x - 1, hF.y - 1, GLOVE); hand(g, hN.x - 1, hN.y - 1, GLOVE);
    if (using && o.useCol) { g.fillStyle = o.useCol; g.fillRect(x - 1, by - 11, 2, 2); }
  };
  const drawPack = () => {
    const P = L.pack || COS.p_tank; const pc = F ? '#fff' : P.col;
    if (P.pack === 'orb') { const ox = x - fx * 9, oy = by - 20 + Math.round(Math.sin(t * 3) * 2); g.fillStyle = OUT; g.fillRect(ox - 2, oy - 2, 5, 5); g.fillStyle = pc; g.fillRect(ox - 1, oy - 1, 3, 3); g.fillStyle = '#fff'; g.fillRect(ox - 1, oy - 1, 1, 1); return; }
    if (P.pack === 'wings') { g.fillStyle = OUT; g.fillRect(x - 11, by - 14, 22, 6); g.fillStyle = pc; g.fillRect(x - 10, by - 13, 6, 4); g.fillRect(x + 4, by - 13, 6, 4); g.fillStyle = shade(P.col, 0.5); g.fillRect(x - 10, by - 13, 6, 1); g.fillRect(x + 4, by - 13, 6, 1); g.fillRect(x - 7, by - 13, 1, 4); g.fillRect(x + 7, by - 13, 1, 4); }
    if (up) { g.fillStyle = OUT; g.fillRect(x - 3, by - 13, 7, 7); g.fillStyle = P.pack === 'rocket' ? pc : HD; g.fillRect(x - 2, by - 12, 5, 5); g.fillStyle = H; g.fillRect(x - 2, by - 12, 1, 4); if (P.pack === 'dish') { g.fillStyle = pc; g.fillRect(x - 3, by - 15, 7, 2); } }
    else { const bx = fx > 0 ? x - 7 : x + 5; g.fillStyle = OUT; g.fillRect(bx, by - 13, 3, 8); g.fillStyle = P.pack === 'rocket' ? pc : HD; g.fillRect(bx + (fx > 0 ? 1 : 0), by - 12, 2, 6); if (P.pack === 'dish') { g.fillStyle = OUT; g.fillRect(bx - 1, by - 17, 4, 4); g.fillStyle = pc; g.fillRect(bx, by - 16, 2, 2); } }
    if (P.pack === 'rocket' && (mv || fall)) { g.fillStyle = Math.random() < 0.5 ? '#ffd04a' : '#ff7a2a'; g.fillRect(up ? x - 1 : (fx > 0 ? x - 6 : x + 5), by - 5, 2, 2 + (Math.random() < 0.5 ? 1 : 0)); }
  };
  if (up) drawArms();
  if (!up) drawPack();
  // ---------- torso: broad shoulders tapering to the waist ----------
  g.fillStyle = OUT; g.fillRect(x - 5, by - 13, 10, 4); g.fillRect(x - 4, by - 10, 8, 5);
  g.fillStyle = S; g.fillRect(x - 4, by - 12, 8, 2);       // shoulders
  g.fillStyle = S; g.fillRect(x - 3, by - 10, 6, 3);       // chest
  g.fillStyle = SD; g.fillRect(x - 3, by - 7, 6, 1);       // belt
  g.fillStyle = S; g.fillRect(x - 2, by - 6, 4, 1);        // hips
  g.fillStyle = SL; g.fillRect(x - 4, by - 12, 8, 1); g.fillRect(x - 3, by - 10, 1, 3);
  g.fillStyle = SD; g.fillRect(x + 2, by - 10, 1, 3);
  const glowOn = sk.anim === 'pulse' ? Math.sin(t * 4) > -0.3 : true;
  switch (sk.pat) {
    case 'stripe': g.fillStyle = TR; g.fillRect(x - 4, by - 11, 8, 1); break;
    case 'plate': g.fillStyle = TR; g.fillRect(x - 2, by - 10, 4, 2); break;
    case 'spots': g.fillStyle = SD; g.fillRect(x - 2, by - 9, 1, 1); g.fillRect(x + 1, by - 11, 1, 1); break;
    case 'seams': if (glowOn) { g.fillStyle = TR; g.fillRect(x, by - 12, 1, 5); g.fillRect(x - 3, by - 7, 6, 1); } break;
    case 'spikes': g.fillStyle = TR; g.fillRect(x - 4, by - 13, 1, 1); g.fillRect(x + 3, by - 13, 1, 1); g.fillRect(x, by - 9, 1, 1); break;
    case 'cracks': if (glowOn) { g.fillStyle = TR; g.fillRect(x - 2, by - 10, 1, 2); g.fillRect(x - 1, by - 8, 1, 1); g.fillRect(x + 1, by - 11, 1, 2); } break;
    case 'sparkle': g.fillStyle = TR; if (Math.sin(t * 7) > 0) g.fillRect(x - 2, by - 10, 1, 1); if (Math.sin(t * 5 + 2) > 0) g.fillRect(x + 1, by - 8, 1, 1); break;
  }
  if (!up && !using) { g.fillStyle = TR; g.fillRect(x - 1 + (fx > 0 ? 1 : 0), by - 9, 1, 1); }
  if (up) drawPack();
  // ---------- neck + dome helmet ----------
  g.fillStyle = OUT; g.fillRect(x - 2, by - 14, 4, 2); g.fillStyle = HDD; g.fillRect(x - 1, by - 14, 2, 1);
  g.fillStyle = OUT; g.fillRect(x - 3, by - 21, 7, 1); g.fillRect(x - 4, by - 20, 9, 6); g.fillRect(x - 3, by - 14, 7, 1);
  g.fillStyle = H; g.fillRect(x - 2, by - 20, 5, 1); g.fillRect(x - 3, by - 19, 7, 4); g.fillRect(x - 2, by - 15, 5, 1);
  g.fillStyle = HD; g.fillRect(x - 2, by - 15, 5, 1); g.fillRect(x + (fx > 0 ? -3 : 3), by - 18, 1, 3);
  if (!F && !dark) { g.fillStyle = '#ffffff'; g.fillRect(x - 2, by - 19, 2, 1); }
  if (!up) {
    const vx = x - 2 + (fx > 0 ? 1 : 0);
    if (dark) { g.fillStyle = visor; g.fillRect(vx - 1, by - 17, 5, 1); }
    else { g.fillStyle = visor; g.fillRect(vx, by - 18, 4, 2); g.fillRect(vx + (fx > 0 ? 1 : 0), by - 16, 3, 1); g.fillStyle = '#fff'; g.fillRect(vx + (fx > 0 ? 0 : 3), by - 18, 1, 1); }
  } else { g.fillStyle = HD; g.fillRect(x - 2, by - 18, 5, 2); }
  g.fillStyle = TR;
  switch (sk.helm) {
    case 'fin': g.fillStyle = OUT; g.fillRect(x - 1, by - 24, 3, 4); g.fillStyle = TR; g.fillRect(x, by - 23, 1, 3); break;
    case 'horns': g.fillRect(x - 5, by - 22, 1, 2); g.fillRect(x + 4, by - 22, 1, 2); g.fillRect(x - 4, by - 21, 1, 1); g.fillRect(x + 3, by - 21, 1, 1); break;
    case 'ears': g.fillStyle = OUT; g.fillRect(x - 4, by - 24, 3, 4); g.fillRect(x + 2, by - 24, 3, 4); g.fillStyle = TR; g.fillRect(x - 3, by - 23, 1, 2); g.fillRect(x + 3, by - 23, 1, 2); break;
    case 'cap': g.fillStyle = OUT; g.fillRect(x - 6, by - 24, 13, 5); g.fillStyle = TR; g.fillRect(x - 5, by - 23, 11, 3); g.fillStyle = '#fff'; g.fillRect(x - 3, by - 23, 1, 1); g.fillRect(x + 2, by - 22, 1, 1); break;
    case 'crown': g.fillStyle = '#ffd04a'; g.fillRect(x - 3, by - 22, 7, 1); g.fillRect(x - 3, by - 23, 1, 1); g.fillRect(x, by - 24, 1, 2); g.fillRect(x + 3, by - 23, 1, 1); break;
    default: g.fillStyle = HDD; g.fillRect(x + (fx > 0 ? -3 : 3), by - 23, 1, 2); g.fillStyle = TR; if (Math.sin(t * 5 + (o.blink || 0)) > -0.3) g.fillRect(x + (fx > 0 ? -3 : 3), by - 24, 1, 1);
  }
  if (o.teamCol) { g.fillStyle = o.teamCol; g.fillRect(x - 1, by - 26 - (sk.helm === 'cap' || sk.helm === 'ears' || sk.helm === 'fin' ? 2 : 0), 3, 1); }
  if (!up) drawArms();
  if (using) { g.fillStyle = OUT; g.fillRect(x - 6, by - 31, 13, 3); g.fillStyle = o.useCol || '#5aff8a'; g.fillRect(x - 5, by - 30, Math.round(11 * using), 1); }
  g.globalAlpha = 1;
}

/* ---------- island props ---------- */
function drawTree(g, p, t) {
  const x = Math.round(p.x), y = Math.round(p.y); const s = p.seed; const sw = Math.round(Math.sin(t * 0.9 + s) * 1);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 3, y, 14, 5, 0, 0, TAU); g.fill();
  const k = p.kind;
  if (k === 'crystaltree') {
    g.fillStyle = OUT; g.fillRect(x - 2, y - 10, 5, 10); g.fillStyle = '#3a4a8a'; g.fillRect(x - 1, y - 10, 3, 10);
    const cs = [[-8, 16, 4], [-2, 26, 5], [5, 18, 4], [-5, 22, 3], [2, 14, 3]];
    for (const [dx, h, w] of cs) { g.fillStyle = OUT; g.fillRect(x + dx - 1 + sw, y - h - 7, w + 2, h - 2); g.fillStyle = '#7ac8ff'; g.fillRect(x + dx + sw, y - h - 6, w, h - 4); g.fillStyle = '#e8fcff'; g.fillRect(x + dx + sw, y - h - 6, 1, h - 6); }
    return;
  }
  if (k === 'shroom') {
    g.fillStyle = OUT; g.fillRect(x - 3, y - 18, 7, 18); g.fillStyle = '#d8c8e8'; g.fillRect(x - 2, y - 18, 5, 18); g.fillStyle = '#a898c0'; g.fillRect(x + 1, y - 18, 2, 18);
    const R = 15 + (s % 4); g.fillStyle = OUT; g.beginPath(); g.ellipse(x, y - 22, R + 1, 9, 0, 0, TAU); g.fill();
    g.fillStyle = p.col; g.beginPath(); g.ellipse(x, y - 23, R, 8, 0, 0, TAU); g.fill();
    g.fillStyle = shade(p.col, 0.35); g.beginPath(); g.ellipse(x - 3, y - 26, R * 0.6, 3, 0, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) g.fillRect(x - R + 5 + ((s * (i + 3)) % (R * 2 - 8)), y - 27 + (i % 2) * 4, 2, 2);
    return;
  }
  if (k === 'palm') {
    pxLine(g, x, y, x + 4 + sw, y - 26, OUT, 4); pxLine(g, x + 1, y, x + 5 + sw, y - 26, '#6a5a8a', 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.sin(t + s) * 0.05; const ex = x + 5 + sw + Math.cos(a) * 15, ey = y - 27 + Math.sin(a) * 7 + 3; pxLine(g, x + 5 + sw, y - 28, ex, ey, OUT, 3); pxLine(g, x + 5 + sw, y - 28, ex, ey, i % 2 ? '#2ad0a0' : '#5affc0', 1); }
    g.fillStyle = '#ff7ad9'; g.fillRect(x + 4 + sw, y - 27, 2, 2); g.fillRect(x + 7 + sw, y - 26, 2, 2);
    return;
  }
  // jungle canopy tree
  g.fillStyle = OUT; g.fillRect(x - 3, y - 14, 7, 14); g.fillStyle = '#3a2a4a'; g.fillRect(x - 2, y - 14, 5, 14); g.fillStyle = '#5a4068'; g.fillRect(x - 2, y - 14, 1, 14);
  const R = 14 + (s % 5); const cy = y - 24;
  const blobs = [[0, 0, R], [-R * 0.6, 3, R * 0.65], [R * 0.6, 4, R * 0.65], [0, -6, R * 0.7]];
  g.fillStyle = OUT; for (const [dx, dy, r] of blobs) { g.beginPath(); g.arc(x + dx + sw, cy + dy, r + 1, 0, TAU); g.fill(); }
  g.fillStyle = p.col || '#1f5a3a'; for (const [dx, dy, r] of blobs) { g.beginPath(); g.arc(x + dx + sw, cy + dy, r, 0, TAU); g.fill(); }
  g.fillStyle = shade(p.col || '#1f5a3a', 0.25); for (const [dx, dy, r] of blobs) { g.beginPath(); g.arc(x + dx + sw - r * 0.25, cy + dy - r * 0.3, r * 0.55, 0, TAU); g.fill(); }
  g.fillStyle = '#9dff5a'; for (let i = 0; i < 5; i++) { const a = s + i * 1.9; g.fillRect(Math.round(x + sw + Math.cos(a) * R * 0.7), Math.round(cy + Math.sin(a) * R * 0.5), 1, 1); }
  if (p.fruit) { g.fillStyle = p.fruit; g.fillRect(x + sw - 5, cy + 6, 2, 2); g.fillRect(x + sw + 4, cy + 3, 2, 2); }
}
function drawRock(g, p) {
  const x = Math.round(p.x), y = Math.round(p.y), r = p.r; const c = p.col || '#4a4060';
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 2, y + 1, r + 2, r * 0.45, 0, 0, TAU); g.fill();
  g.fillStyle = OUT; g.beginPath(); g.ellipse(x, y - r * 0.5, r + 1, r * 0.85 + 1, 0, 0, TAU); g.fill();
  g.fillStyle = c; g.beginPath(); g.ellipse(x, y - r * 0.5, r, r * 0.85, 0, 0, TAU); g.fill();
  g.fillStyle = shade(c, 0.25); g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.8, r * 0.6, r * 0.45, 0, 0, TAU); g.fill();
  g.fillStyle = shade(c, -0.3); g.fillRect(x - Math.round(r * 0.6), y - 2, Math.round(r * 1.2), 2);
  if (p.snow) { g.fillStyle = '#f0f8ff'; g.beginPath(); g.ellipse(x - 1, y - r * 1.05, r * 0.7, r * 0.3, 0, 0, TAU); g.fill(); }
  if (p.glow) { g.fillStyle = p.glow; g.fillRect(x - 2, y - r, 2, 3); g.fillRect(x + 2, y - r * 0.6, 1, 2); }
}
function drawBigProp(g, p, t) {
  const x = Math.round(p.x), y = Math.round(p.y);
  switch (p.type) {
    case 'dish': {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 12, y - 1, 24, 4);
      g.fillStyle = OUT; g.fillRect(x - 3, y - 18, 7, 18); g.fillStyle = '#6a7290'; g.fillRect(x - 2, y - 18, 5, 18);
      const a = Math.sin(t * 0.3 + p.seed) * 0.4;
      g.save(); g.translate(x, y - 22); g.rotate(a);
      g.fillStyle = OUT; g.beginPath(); g.ellipse(0, 0, 17, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#c8d0e0'; g.beginPath(); g.ellipse(0, 0, 16, 8, 0, 0, TAU); g.fill();
      g.fillStyle = '#8a92a8'; g.beginPath(); g.ellipse(2, 1, 11, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#4a5268'; g.fillRect(-1, -9, 2, 9); g.fillStyle = Math.sin(t * 4) > 0 ? '#ff3a3a' : '#5a1a1a'; g.fillRect(-1, -11, 2, 2);
      g.restore(); break;
    }
    case 'shuttle': {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 3, y + 2, 26, 7, 0, 0, TAU); g.fill();
      g.fillStyle = OUT; g.fillRect(x - 26, y - 16, 52, 15); g.fillRect(x - 10, y - 24, 20, 23);
      g.fillStyle = '#c8d0e0'; g.fillRect(x - 25, y - 15, 50, 12); g.fillStyle = '#e8ecf8'; g.fillRect(x - 25, y - 15, 50, 2);
      g.fillStyle = '#8a92a8'; g.fillRect(x - 9, y - 23, 18, 20); g.fillStyle = p.col || '#e83a3a'; g.fillRect(x - 25, y - 9, 50, 2); g.fillRect(x - 9, y - 23, 18, 2);
      g.fillStyle = '#4af0ff'; g.fillRect(x + 14, y - 14, 8, 4); g.fillStyle = '#3a4258'; g.fillRect(x - 26, y - 13, 3, 8);
      break;
    }
    case 'rover': {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 13, y - 1, 26, 3);
      g.fillStyle = OUT; g.fillRect(x - 13, y - 12, 26, 11); g.fillStyle = p.col || '#ffb347'; g.fillRect(x - 12, y - 11, 24, 7); g.fillStyle = shade(p.col || '#ffb347', 0.3); g.fillRect(x - 12, y - 11, 24, 1);
      g.fillStyle = '#4af0ff'; g.fillRect(x + 4, y - 10, 6, 3); g.fillStyle = '#1a1c26'; for (const wx of [-10, -3, 4]) g.fillRect(x + wx, y - 4, 5, 3);
      break;
    }
    case 'tank': {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 2, y, 11, 4, 0, 0, TAU); g.fill();
      g.fillStyle = OUT; g.fillRect(x - 10, y - 22, 20, 22); g.fillStyle = p.col || '#d8dce8'; g.fillRect(x - 9, y - 21, 18, 20); g.fillStyle = shade(p.col || '#d8dce8', -0.25); g.fillRect(x + 3, y - 21, 6, 20); g.fillStyle = '#fff'; g.fillRect(x - 7, y - 21, 2, 20);
      g.fillStyle = '#ff8a3a'; g.fillRect(x - 9, y - 12, 18, 2);
      break;
    }
    case 'pylon': {
      g.fillStyle = OUT; g.fillRect(x - 4, y - 34, 8, 34); g.fillStyle = '#5a6078'; g.fillRect(x - 3, y - 33, 6, 33);
      for (let i = 0; i < 5; i++) { g.fillStyle = '#3a4058'; g.fillRect(x - 3, y - 30 + i * 6, 6, 1); }
      g.fillStyle = Math.sin(t * 3 + p.seed) > 0 ? '#ff3a3a' : '#5a1a1a'; g.fillRect(x - 1, y - 36, 3, 2);
      break;
    }
    case 'monument': {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 2, y, 14, 5, 0, 0, TAU); g.fill();
      g.fillStyle = OUT; g.fillRect(x - 10, y - 8, 20, 8); g.fillStyle = '#5a5a78'; g.fillRect(x - 9, y - 7, 18, 6); g.fillStyle = '#7a7a98'; g.fillRect(x - 9, y - 7, 18, 1);
      g.globalAlpha = 0.65 + Math.sin(t * 3) * 0.15; const hb = Math.round(Math.sin(t * 1.5) * 2);
      g.fillStyle = '#c86aff'; g.fillRect(x - 3, y - 30 + hb, 6, 5); g.fillRect(x - 4, y - 25 + hb, 8, 9); g.fillRect(x - 3, y - 16 + hb, 2, 6); g.fillRect(x + 1, y - 16 + hb, 2, 6);
      g.fillStyle = '#ff7ad9'; g.fillRect(x - 2, y - 28 + hb, 4, 2); g.fillRect(x + 4, y - 30 + hb, 1, 10); g.globalAlpha = 1;
      break;
    }
    case 'egg': {
      const p2 = Math.sin(t * 3 + p.seed) > 0.3 ? 1 : 0;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 6, y - 1, 12, 3);
      g.fillStyle = OUT; g.fillRect(x - 5 - p2, y - 13 - p2, 10 + p2 * 2, 13 + p2);
      g.fillStyle = '#7a2a5a'; g.fillRect(x - 4 - p2, y - 12 - p2, 8 + p2 * 2, 12); g.fillStyle = '#9dff3a'; g.fillRect(x - 2, y - 9, 4, 5); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 8, 1, 1);
      break;
    }
    case 'dome': {
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 2, y, 20, 6, 0, 0, TAU); g.fill();
      g.fillStyle = OUT; g.beginPath(); g.ellipse(x, y - 8, 21, 15, 0, Math.PI, TAU); g.fill(); g.fillRect(x - 21, y - 8, 42, 8);
      g.fillStyle = 'rgba(150,255,210,0.55)'; g.beginPath(); g.ellipse(x, y - 8, 20, 14, 0, Math.PI, TAU); g.fill(); g.fillRect(x - 20, y - 8, 40, 7);
      g.fillStyle = '#3a9a5a'; for (let i = -14; i <= 14; i += 7) g.fillRect(x + i - 2, y - 8, 4, 6);
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - 12, y - 19, 6, 1); g.fillRect(x - 15, y - 15, 2, 3);
      break;
    }
  }
}
function drawPod(g, o, t) {
  const x = Math.round(o.x), y = Math.round(o.y); const op = o.open;
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 8, y - 1, 16, 3);
  g.fillStyle = OUT; g.fillRect(x - 8, y - 9, 16, 9); g.fillStyle = '#4a3a6a'; g.fillRect(x - 7, y - 8, 14, 7); g.fillStyle = '#6a5a8a'; g.fillRect(x - 7, y - 8, 14, 1);
  g.fillStyle = OUT; g.fillRect(x - 8, y - 13 - (op ? 3 : 0), 16, 5); g.fillStyle = '#5a4a7a'; g.fillRect(x - 7, y - 12 - (op ? 3 : 0), 14, 3);
  const gl = op ? '#3a2a4a' : (Math.sin(t * 4 + x) > 0 ? '#ffd04a' : '#ffb347');
  g.fillStyle = gl; g.fillRect(x - 6, y - 9 - (op ? 3 : 0), 12, 1); g.fillRect(x - 1, y - 7, 2, 4);
}
function drawAmmoBox(g, o) {
  const x = Math.round(o.x), y = Math.round(o.y);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 6, y - 1, 12, 2);
  g.fillStyle = OUT; g.fillRect(x - 6, y - 8, 12, 8); g.fillStyle = o.open ? '#2a3a2a' : '#3a5a3a'; g.fillRect(x - 5, y - 7, 10, 6);
  g.fillStyle = '#ffd04a'; g.fillRect(x - 4, y - 5, 8, 1);
}
function drawStation(g, o, t) {
  const x = Math.round(o.x), y = Math.round(o.y); const on = o.active;
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y, 16, 7, 0, 0, TAU); g.fill();
  g.fillStyle = OUT; g.beginPath(); g.ellipse(x, y - 1, 15, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#3a4258'; g.beginPath(); g.ellipse(x, y - 2, 14, 5, 0, 0, TAU); g.fill();
  g.strokeStyle = on ? (Math.sin(t * 4) > 0 ? '#4af0ff' : '#2a8aa8') : '#5a1a1a'; g.lineWidth = 1; g.beginPath(); g.ellipse(x + 0.5, y - 1.5, 11, 4, 0, 0, TAU); g.stroke();
  g.fillStyle = OUT; g.fillRect(x - 3, y - 26, 6, 24); g.fillStyle = '#6a7490'; g.fillRect(x - 2, y - 25, 4, 22);
  g.fillStyle = on ? '#4af0ff' : '#ff3a3a'; g.fillRect(x - 2, y - 28, 4, 3); g.fillRect(x - 1, y - 20, 2, 2);
}
function drawLoot(g, it, t) {
  const bob = Math.round(Math.sin(t * 3 + it.seed) * 1);
  const x = Math.round(it.x), y = Math.round(it.y) + bob; const rc = it.rar !== undefined ? RARITY[it.rar].c : '#c8d0e0';
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 4, Math.round(it.y) + 2, 8, 2);
  if (it.kind === 'gun') {
    const L = WEAPON_LOOK[GUNS[it.id].look] || WEAPON_LOOK.rifle; const len = L.len + 3;
    g.fillStyle = OUT; g.fillRect(x - Math.ceil(len / 2) - 1, y - 3, len + 2, L.w + 3);
    g.fillStyle = L.body; g.fillRect(x - Math.ceil(len / 2), y - 2, len, L.w + 1); g.fillStyle = rc; g.fillRect(x - Math.ceil(len / 2), y - 2, len, 1); g.fillRect(x - Math.ceil(len / 2) + 2, y - 1 + L.w, 2, 2);
  } else if (it.kind === 'ammo') {
    g.fillStyle = OUT; g.fillRect(x - 3, y - 3, 7, 6); g.fillStyle = AMMO[it.id].c; g.fillRect(x - 2, y - 2, 5, 4); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, 5, 1);
  } else if (it.kind === 'att') {
    g.fillStyle = OUT; g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle = '#2a2e3a'; g.fillRect(x - 3, y - 2, 6, 4); g.fillStyle = ATTACH[it.id].col; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = rc; g.fillRect(x - 3, y - 2, 6, 1);
  } else if (it.kind === 'item') {
    const I = ITEMS[it.id];
    if (it.id === 'flare') { g.fillStyle = OUT; g.fillRect(x - 2, y - 6, 5, 9); g.fillStyle = '#c83a2a'; g.fillRect(x - 1, y - 5, 3, 7); g.fillStyle = '#ffd04a'; g.fillRect(x - 1, y - 6, 3, 1); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 2, 3, 1); }
    else if (it.id === 'decoy') { g.fillStyle = OUT; g.fillRect(x - 4, y - 4, 8, 7); g.fillStyle = '#6a6a7a'; g.fillRect(x - 3, y - 3, 6, 5); g.fillStyle = '#ffd04a'; g.fillRect(x - 2, y - 2, 1, 1); g.fillRect(x + 1, y - 2, 1, 1); g.fillStyle = '#2a2e3a'; g.fillRect(x - 2, y, 4, 1); }
    else if (it.id === 'nade') { g.fillStyle = OUT; g.fillRect(x - 3, y - 4, 6, 7); g.fillStyle = '#3a7a3a'; g.fillRect(x - 2, y - 3, 4, 5); g.fillStyle = '#5aff8a'; g.fillRect(x - 1, y - 4, 2, 1); }
    else if (I.sh) { const big = it.id === 'battery'; g.fillStyle = OUT; g.fillRect(x - 3, y - (big ? 6 : 4), 6, big ? 9 : 7); g.fillStyle = I.col; g.fillRect(x - 2, y - (big ? 5 : 3), 4, big ? 7 : 5); g.fillStyle = '#fff'; g.fillRect(x - 2, y - (big ? 5 : 3), 1, big ? 5 : 3); }
    else { const big = it.id === 'medkit'; g.fillStyle = OUT; g.fillRect(x - (big ? 5 : 3), y - 4, big ? 10 : 6, 7); g.fillStyle = '#e8ecf4'; g.fillRect(x - (big ? 4 : 2), y - 3, big ? 8 : 4, 5); g.fillStyle = '#ff3a4a'; g.fillRect(x - 1, y - 3, 2, 5); g.fillRect(x - (big ? 3 : 2), y - 1, big ? 6 : 4, 1); }
  } else if (it.kind === 'card') {
    g.fillStyle = OUT; g.fillRect(x - 4, y - 6, 8, 10); g.fillStyle = '#4af0ff'; g.fillRect(x - 3, y - 5, 6, 8); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 4, 4, 1); g.fillStyle = it.teamCol || '#fff'; g.fillRect(x - 2, y - 1, 4, 2);
  }
}
/* the big drop ship ("battle bus") seen from above */
function drawBus(g, x, y, ang, t) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang);
  const fl = 10 + Math.random() * 6;
  g.globalCompositeOperation = 'lighter'; for (const yy of [-14, 14]) { drawGlow(g, -46 - fl / 2, yy, 20, '#ff9a2a', 0.9); g.fillStyle = '#ffd04a'; g.fillRect(-44 - fl, yy - 3, fl, 6); } g.globalCompositeOperation = 'source-over';
  g.fillStyle = OUT; g.beginPath(); g.moveTo(52, 0); g.lineTo(30, -14); g.lineTo(-10, -16); g.lineTo(-20, -40); g.lineTo(-34, -40); g.lineTo(-32, -16); g.lineTo(-46, -14); g.lineTo(-46, 14); g.lineTo(-32, 16); g.lineTo(-34, 40); g.lineTo(-20, 40); g.lineTo(-10, 16); g.lineTo(30, 14); g.closePath(); g.fill();
  g.fillStyle = '#6a7490'; g.beginPath(); g.moveTo(49, 0); g.lineTo(29, -12); g.lineTo(-11, -14); g.lineTo(-21, -38); g.lineTo(-32, -38); g.lineTo(-30, -14); g.lineTo(-44, -12); g.lineTo(-44, 12); g.lineTo(-30, 14); g.lineTo(-32, 38); g.lineTo(-21, 38); g.lineTo(-11, 14); g.lineTo(29, 12); g.closePath(); g.fill();
  g.fillStyle = '#8a96b0'; g.fillRect(-40, -10, 68, 6); g.fillStyle = '#4a5268'; g.fillRect(-40, 4, 68, 6);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#1a1c26' : '#ffd04a'; g.fillRect(-28 + i * 5, -36, 5, 3); g.fillRect(-28 + i * 5, 33, 5, 3); }
  g.fillStyle = '#4af0ff'; g.fillRect(28, -5, 12, 10); g.fillStyle = '#c8fcff'; g.fillRect(30, -4, 4, 2);
  g.fillStyle = '#c86aff'; g.fillRect(-30, -2, 50, 4); g.fillStyle = Math.floor(t * 3) % 2 ? '#ff3a3a' : '#5aff8a'; g.fillRect(-26, -40, 3, 3); g.fillRect(-26, 37, 3, 3);
  g.restore();
}
