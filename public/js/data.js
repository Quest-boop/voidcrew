'use strict';
/* ===================== VOIDCREW ROYALE — game data: guns, items, attachments, cosmetics, ranks, save ===================== */
const RARITY = [
  { n: 'Common', c: '#b8c0d0', m: 1.0 }, { n: 'Uncommon', c: '#5aff8a', m: 1.07 }, { n: 'Rare', c: '#4ab0ff', m: 1.15 },
  { n: 'Epic', c: '#c86aff', m: 1.24 }, { n: 'Legendary', c: '#ffb347', m: 1.34 }
];
const AMMO = {
  light: { n: 'Light cells', c: '#ffe08a', max: 240, box: 30 }, med: { n: 'Pulse cells', c: '#4af0ff', max: 240, box: 30 },
  shells: { n: 'Shells', c: '#ff6a5a', max: 40, box: 8 }, heavy: { n: 'Arc cores', c: '#d08aff', max: 30, box: 6 }, rockets: { n: 'Rockets', c: '#ff9a3a', max: 8, box: 2 }
};
// dmg per projectile, rate = seconds between shots
const GUNS = {
  pistol: { name: 'Plasma Pistol', ammo: 'light', dmg: 15, rate: 0.2, mag: 12, reload: 1.1, spread: 0.035, speed: 360, life: 0.75, count: 1, kick: 1.2, shake: 0.08, col: '#ffe08a', knock: 40, snd: 'rifle', auto: true, look: 'pistol', minR: 0 },
  smg: { name: 'Ion SMG', ammo: 'light', dmg: 9, rate: 0.072, mag: 30, reload: 1.7, spread: 0.085, speed: 360, life: 0.6, count: 1, kick: 1, shake: 0.05, col: '#5aff8a', knock: 30, snd: 'rifle', auto: true, look: 'repeater', minR: 0 },
  rifle: { name: 'Pulse Rifle', ammo: 'med', dmg: 16, rate: 0.13, mag: 30, reload: 2.0, spread: 0.035, speed: 400, life: 0.85, count: 1, kick: 1.6, shake: 0.1, col: '#4af0ff', knock: 55, snd: 'rifle', auto: true, look: 'rifle', minR: 0 },
  scatter: { name: 'Scatter Cannon', ammo: 'shells', dmg: 8, rate: 0.85, mag: 5, reload: 2.1, spread: 0.26, speed: 300, life: 0.3, count: 9, kick: 5, shake: 0.4, col: '#ffb347', knock: 120, snd: 'scatter', auto: true, push: 60, look: 'scatter', minR: 0 },
  lance: { name: 'Arc Lance', ammo: 'heavy', dmg: 85, rate: 1.25, mag: 4, reload: 2.5, spread: 0.004, speed: 900, life: 0.65, count: 1, kick: 8, shake: 0.5, col: '#d08aff', knock: 200, snd: 'lance', auto: false, push: 80, hitstop: 0.04, pierce: 1, look: 'lance', scope: 1, minR: 1 },
  launcher: { name: 'Nova Launcher', ammo: 'rockets', dmg: 75, rate: 1.1, mag: 1, reload: 2.4, spread: 0.02, speed: 290, life: 1.6, count: 1, kick: 6, shake: 0.45, col: '#ff9a3a', knock: 120, snd: 'throw', auto: false, push: 60, look: 'launcher', rocket: 1, minR: 3 }
};
const GUN_WEIGHT = { pistol: 22, smg: 18, rifle: 22, scatter: 18, lance: 8, launcher: 4 };
const ITEMS = {
  patch: { name: 'Nano Patch', kind: 'heal', hp: 15, cap: 75, time: 2.4, stack: 10, col: '#ff7a8a', icon: '✚' },
  medkit: { name: 'Med Kit', kind: 'heal', hp: 100, cap: 100, time: 6, stack: 3, col: '#ff3a5a', icon: '✚' },
  cell: { name: 'Shield Cell', kind: 'heal', sh: 25, cap: 50, time: 2, stack: 6, col: '#7af4ff', icon: '◆' },
  battery: { name: 'Shield Battery', kind: 'heal', sh: 50, cap: 100, time: 4.5, stack: 3, col: '#3a8aff', icon: '◆' },
  nade: { name: 'Plasma Grenade', kind: 'nade', stack: 6, col: '#5aff8a', icon: '◉' },
  flare: { name: 'Signal Flare', kind: 'throw', stack: 4, col: '#ff5a3a', icon: '✸', desc: 'Lights a wide area · the thing hates it' },
  decoy: { name: 'Noise Decoy', kind: 'throw', stack: 3, col: '#ffd04a', icon: '♪', desc: 'Clatters loudly · lures the thing' }
};
const ATTACH = {
  scope: { name: 'Holo Scope', desc: 'Aim farther, tighter spread', fits: ['pistol', 'smg', 'rifle', 'lance'], col: '#4af0ff' },
  mag: { name: 'Extended Mag', desc: 'Bigger magazine', fits: ['pistol', 'smg', 'rifle', 'scatter', 'lance'], col: '#ffd04a' },
  grip: { name: 'Gyro Grip', desc: 'Less spread and recoil', fits: ['pistol', 'smg', 'rifle', 'scatter'], col: '#5aff8a' },
  barrel: { name: 'Flux Barrel', desc: 'More damage, quieter shots', fits: ['pistol', 'smg', 'rifle', 'scatter', 'lance'], col: '#ff7ad9' }
};
const ATT_TIER = ['', 'Mk I', 'Mk II', 'Mk III'];
function gunStats(it) {
  const G = GUNS[it.id], R = RARITY[it.rar], a = it.att || {};
  const s = Object.assign({}, G);
  s.dmg = G.dmg * R.m * (a.barrel ? 1 + a.barrel * 0.05 : 1);
  s.mag = Math.round(G.mag * (a.mag ? 1 + a.mag * 0.25 : 1));
  s.spread = G.spread * (a.grip ? 1 - a.grip * 0.12 : 1) * (a.scope ? 1 - a.scope * 0.08 : 1);
  s.kick = G.kick * (a.grip ? 1 - a.grip * 0.15 : 1);
  s.reach = (G.scope ? 1.6 : 1) + (a.scope ? a.scope * 0.35 : 0);
  s.reload = G.reload * (1 - it.rar * 0.04);
  s.quiet = !!a.barrel;
  return s;
}

/* ---------- cosmetics (all earned with Star Shards; no real money) ---------- */
const COSMETICS = [
  // suits
  { id: 's_recruit', type: 'suit', name: 'Recruit', rar: 0, price: 0, suit: '#ff8a3a', trim: '#ffd04a', pat: 'plain', helm: 'dome', visor: '#4af0ff' },
  { id: 's_cadet', type: 'suit', name: 'Cosmo Cadet', rar: 1, price: 400, suit: '#e8ecf8', trim: '#3a8aff', pat: 'stripe', helm: 'dome', visor: '#3a8aff' },
  { id: 's_moon', type: 'suit', name: 'Moon Unit', rar: 1, price: 400, suit: '#9aa0b0', trim: '#5a6070', pat: 'spots', helm: 'slit', visor: '#ffd04a' },
  { id: 's_comet', type: 'suit', name: 'Comet Racer', rar: 2, price: 800, suit: '#e83a3a', trim: '#ffd04a', pat: 'stripe', helm: 'fin', visor: '#ffffff' },
  { id: 's_frost', type: 'suit', name: 'Frost Pilot', rar: 2, price: 800, suit: '#7ac8ff', trim: '#e8fcff', pat: 'plate', helm: 'dome', visor: '#bff4ff' },
  { id: 's_solar', type: 'suit', name: 'Solar Flare', rar: 2, price: 900, suit: '#ffb347', trim: '#ff4a2a', pat: 'plate', helm: 'fin', visor: '#ff4a2a' },
  { id: 's_rex', type: 'suit', name: 'Astro Rex', rar: 3, price: 1400, suit: '#4ac84a', trim: '#ffd04a', pat: 'spikes', helm: 'horns', visor: '#ffd04a' },
  { id: 's_shroom', type: 'suit', name: 'Glowshroom', rar: 3, price: 1400, suit: '#2a9a9a', trim: '#ff7ad9', pat: 'seams', helm: 'cap', visor: '#ff7ad9', glow: '#ff7ad9' },
  { id: 's_nebula', type: 'suit', name: 'Nebula Drifter', rar: 3, price: 1500, suit: '#6a3ac8', trim: '#ff7ad9', pat: 'seams', helm: 'ears', visor: '#ff7ad9', glow: '#ff7ad9' },
  { id: 's_void', type: 'suit', name: 'Void Walker', rar: 4, price: 2200, suit: '#1a1424', trim: '#c86aff', pat: 'seams', helm: 'slit', visor: '#c86aff', glow: '#c86aff', anim: 'pulse' },
  { id: 's_magma', type: 'suit', name: 'Magma Core', rar: 4, price: 2200, suit: '#2a1410', trim: '#ff7a2a', pat: 'cracks', helm: 'horns', visor: '#ffd04a', glow: '#ff7a2a', anim: 'pulse' },
  { id: 's_star', type: 'suit', name: 'Starlight', rar: 4, price: 2400, suit: '#f4f6ff', trim: '#ffd04a', pat: 'sparkle', helm: 'crown', visor: '#7af4ff', glow: '#ffd04a', anim: 'rainbow' },
  // backpacks
  { id: 'p_tank', type: 'pack', name: 'Standard Tank', rar: 0, price: 0, pack: 'tank', col: '#8f9ab0' },
  { id: 'p_rocket', type: 'pack', name: 'Rocket Pack', rar: 2, price: 700, pack: 'rocket', col: '#e83a3a' },
  { id: 'p_wings', type: 'pack', name: 'Solar Wings', rar: 3, price: 1200, pack: 'wings', col: '#3a8aff' },
  { id: 'p_dish', type: 'pack', name: 'Satellite Dish', rar: 2, price: 650, pack: 'dish', col: '#c8d0e0' },
  { id: 'p_orb', type: 'pack', name: 'Pet Orb', rar: 4, price: 1800, pack: 'orb', col: '#7af4ff' },
  // gun wraps
  { id: 'w_factory', type: 'wrap', name: 'Factory', rar: 0, price: 0, body: null, hi: null },
  { id: 'w_gold', type: 'wrap', name: 'Gold Rush', rar: 3, price: 1200, body: '#b8862a', hi: '#ffe08a' },
  { id: 'w_neon', type: 'wrap', name: 'Neon Grid', rar: 2, price: 600, body: '#1a1a3a', hi: '#ff7ad9' },
  { id: 'w_void', type: 'wrap', name: 'Void Glass', rar: 4, price: 1600, body: '#2a1440', hi: '#c86aff' },
  { id: 'w_candy', type: 'wrap', name: 'Candy Nova', rar: 1, price: 350, body: '#ff7ad9', hi: '#7af4ff' },
  // drop trails
  { id: 't_vapor', type: 'trail', name: 'Vapor', rar: 0, price: 0, cols: ['#c8d0e0'] },
  { id: 't_rainbow', type: 'trail', name: 'Prism', rar: 3, price: 900, cols: ['#ff4a4a', '#ffd04a', '#5aff8a', '#4af0ff', '#c86aff'] },
  { id: 't_star', type: 'trail', name: 'Stardust', rar: 2, price: 500, cols: ['#ffd04a', '#ffffff'] },
  { id: 't_void', type: 'trail', name: 'Void Smoke', rar: 4, price: 1500, cols: ['#c86aff', '#2a1440', '#ff7ad9'] }
];
const COS = {}; for (const c of COSMETICS) COS[c.id] = c;
const COS_TYPES = { suit: 'Suits', pack: 'Backpacks', wrap: 'Gun Wraps', trail: 'Drop Trails' };

/* ---------- ranks ---------- */
const RANK_TIERS = [
  { n: 'Bronze', c: '#c8844a' }, { n: 'Silver', c: '#c8d0e0' }, { n: 'Gold', c: '#ffd04a' }, { n: 'Platinum', c: '#4af0ff' },
  { n: 'Diamond', c: '#7a9aff' }, { n: 'Nebula', c: '#ff7ad9' }, { n: 'Void', c: '#c86aff' }
];
function rankOf(rp) {
  if (rp >= 2200) return { tier: 6, div: 0, name: 'Void', c: RANK_TIERS[6].c, next: null, floor: 2200 };
  if (rp >= 1500) return { tier: 5, div: 0, name: 'Nebula', c: RANK_TIERS[5].c, next: 2200, floor: 1500 };
  const t = Math.floor(rp / 300), d = Math.floor((rp % 300) / 100);
  return { tier: t, div: d, name: RANK_TIERS[t].n + ' ' + ['I', 'II', 'III'][d], c: RANK_TIERS[t].c, next: t * 300 + (d + 1) * 100, floor: t * 300 + d * 100 };
}
function xpForLevel(l) { return 400 + l * 80; }

/* ---------- bot personas (from Stickman Royale) ---------- */
const PERSONAS = {
  noob: { label: 'Noob', skill: [0.05, 0.3], aggr: [0.7, 1], react: 1.7, range: 140, heal: 0.4, w: 24 },
  casual: { label: 'Casual', skill: [0.35, 0.6], aggr: [0.55, 0.85], react: 1.0, range: 170, heal: 0.7, w: 32 },
  stealthy: { label: 'Stealthy', skill: [0.55, 0.85], aggr: [0.2, 0.45], react: 0.85, range: 165, heal: 1, w: 14 },
  sniper: { label: 'Sniper', skill: [0.6, 0.9], aggr: [0.5, 0.8], react: 0.9, range: 260, heal: 0.9, w: 13 },
  sweat: { label: 'Sweat', skill: [0.85, 1], aggr: [0.9, 1], react: 0.5, range: 195, heal: 1, w: 17 }
};
const BOT_PRE = ['Nova', 'Astro', 'Comet', 'Orbit', 'Quasar', 'Nebula', 'Lunar', 'Cosmo', 'Pulsar', 'Rocket', 'Meteor', 'Zenith', 'Galaxy', 'Stellar', 'Void', 'Photon', 'Ion', 'Plasma', 'Rover', 'Saturn'];
const BOT_SUF = ['Kid', 'Pro', 'King', 'Queen', 'Ace', 'Ninja', 'Boi', 'Gamer', 'Wizard', 'Hero', 'Legend', 'Fox', 'Bear', 'TTV', 'Sweat', 'Noob', 'YT', 'Jr', 'Main', 'X'];
function botName() { const r = Math.random(); return r < 0.4 ? pick(BOT_PRE) + pick(BOT_SUF) + randi(1, 99) : r < 0.75 ? pick(BOT_PRE) + '_' + randi(10, 999) : pick(BOT_PRE).toLowerCase() + pick(BOT_SUF).toLowerCase(); }
function pickPersona(bias) {
  let t = 0; const w = {}; for (const k in PERSONAS) { w[k] = PERSONAS[k].w * (bias && k === 'sweat' ? 1 + bias * 3 : 1) * (bias && k === 'noob' ? Math.max(0.2, 1 - bias) : 1); t += w[k]; }
  let r = Math.random() * t; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'casual';
}
const NIGHT_PLAYERS = { solos: 28, duos: 28, trios: 27, quads: 28 };
const MODES = { solos: { n: 'Solos', size: 1, players: 40 }, duos: { n: 'Duos', size: 2, players: 40 }, trios: { n: 'Trios', size: 3, players: 42 }, quads: { n: 'Quads', size: 4, players: 40 } };

/* ---------- save ---------- */
function defaultSave() {
  return {
    v: 2, name: 'Guest' + randi(100, 999), shards: 600, xp: 0, level: 1, rp: 0,
    owned: ['s_recruit', 'p_tank', 'w_factory', 't_vapor'], eq: { suit: 's_recruit', pack: 'p_tank', wrap: 'w_factory', trail: 't_vapor' },
    stats: { matches: 0, wins: 0, kills: 0, top5: 0, damage: 0, bestKills: 0 }, settings: { music: true, sound: true, lights: true, aimAssist: typeof window !== 'undefined' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0), aimStr: 50, zoom: 0 },
    lastMode: 'solos', ranked: false
  };
}
const Save = {
  data: null, KEY: 'voidcrew_royale_v2',
  load() {
    let d = null; try { const raw = CG.getItem(this.KEY); if (raw) d = JSON.parse(raw); } catch (e) { d = null; }
    const def = defaultSave(); if (!d || d.v !== 2) d = def; if (/^Player\d{3}$/.test(d.name || '')) d.name = 'Guest' + d.name.slice(6);
    d.settings = d.settings || {}; if (d.settings.aimAssist === undefined) d.settings.aimAssist = ('ontouchstart' in window) || navigator.maxTouchPoints > 0; if (d.settings.aimStr === undefined) d.settings.aimStr = 50; if (d.settings.zoom === undefined) d.settings.zoom = 0;
    for (const k in def) if (d[k] === undefined) d[k] = def[k];
    for (const k in def.stats) if (d.stats[k] === undefined) d.stats[k] = 0;
    for (const k in def.eq) if (!d.eq[k] || !COS[d.eq[k]]) d.eq[k] = def.eq[k];
    for (const k in def.settings) if (d.settings[k] === undefined) d.settings[k] = def.settings[k];
    this.data = d; return d;
  },
  save() { try { CG.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { } },
  reset() { this.data = defaultSave(); this.save(); }
};
function lookFromEq(eq) {
  const s = COS[eq.suit], p = COS[eq.pack], w = COS[eq.wrap], t = COS[eq.trail];
  return { skin: s, pack: p, wrap: w, trail: t };
}
function randomLook() {
  const by = t => COSMETICS.filter(c => c.type === t);
  const r = () => Math.random();
  const suits = by('suit'); let s = pick(suits);
  if (r() < 0.35) { s = Object.assign({}, s, { suit: pick(['#ff8a3a', '#4af0ff', '#5aff8a', '#ff4a6a', '#ffd04a', '#b98aff', '#ff7ad9', '#e8ecff', '#3a8aff', '#7a8a9a']) }); }
  return { skin: s, pack: pick(by('pack')), wrap: pick(by('wrap')), trail: pick(by('trail')) };
}
