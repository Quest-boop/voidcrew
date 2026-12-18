'use strict';
/* ===================== VOIDCREW — PLAYER-MADE GAME MODES =====================
   The Mode Designer is a small built-in AI that runs on the player's device (no servers, no cost).
   It reads a description, scores every preset "tool" below against it, picks the ones that fit,
   explains each choice, and assembles a mode recipe. A recipe is plain data (never code), so it can
   be installed, shared as a code, and played solo or with a party.                                   */

const CM_VER = 1;
const CM_FAC0 = Object.assign({}, FAC); // the real Factions numbers (custom modes change them for one match)

/* ------------------------------------------------ the preset tools ------------------------------------------------ */
// kw: words or phrases → weight. A preset with no matches scores 0; the highest score in its tool wins.
const CM_TOOLS = [
  { id: 'base', name: 'World', icon: '🌍', opts: [
    { id: 'arena', label: 'Island battle', d: 'the battle island with loot, bots and gunfights', kw: { 'battle royale': 3, royale: 3, br: 2, island: 2, pvp: 2, deathmatch: 2, 'death match': 2, 'free for all': 2, ffa: 2, gunfight: 2, shootout: 2, arena: 2, loot: 1, 'king of the hill': 2, hill: 1, capture: 1, collect: 1, scavenge: 1, kills: 1 } },
    { id: 'horde', label: 'Monster horde', d: 'the wild planet, where monster waves come for you every night', kw: { zombie: 3, zombies: 3, horde: 3, waves: 2, wave: 2, monster: 2, monsters: 2, undead: 3, creature: 2, creatures: 2, survive: 1, survival: 2, apocalypse: 2, infected: 2, outbreak: 2 } },
    { id: 'colony', label: 'Colony builder', d: 'the Factions planet: gather, build a base, survive the nights', kw: { build: 3, building: 3, base: 2, colony: 3, craft: 2, crafting: 2, gather: 2, wood: 2, fort: 2, fortress: 2, walls: 2, minecraft: 2, factions: 3, faction: 2, survival: 1 } },
    { id: 'night', label: 'Hunted in the dark', d: 'a pitch-black island with one giant monster hunting everyone', kw: { hunted: 3, hunter: 1, 'one monster': 3, boss: 2, scary: 2, horror: 3, dark: 1, flashlight: 3, stalker: 3, creepy: 2, 'pitch black': 3 } },
    { id: 'sector', label: 'Stealth sector', d: 'a dead colony city where you sneak through objectives', kw: { stealth: 3, sneak: 3, sneaky: 3, quiet: 2, city: 2, ruins: 2, objectives: 2, escape: 1 } },
    { id: 'road', label: 'Road trip', d: 'the long haunted road in the old truck', kw: { truck: 3, drive: 3, driving: 3, car: 3, road: 3, 'road trip': 3, vehicle: 2, christmas: 2, journey: 2 } },
    { id: 'heist', label: 'Ship heist', d: 'robbing a giant dropship', kw: { heist: 3, rob: 3, steal: 3, robbery: 3, vault: 3, spaceship: 2, ship: 1, loot: 0 } },
  ] },
  { id: 'obj', name: 'Goal', icon: '🎯', onlyBase: 'arena', opts: [
    { id: 'last', label: 'Last crew standing', d: 'the last crew alive wins', kw: { 'last one standing': 3, 'last standing': 3, 'last man': 3, 'last team': 3, 'battle royale': 3, royale: 2, elimination: 2, 'one life': 2, survive: 1 } },
    { id: 'kills', label: 'Kill race', d: 'respawn forever; the first crew to the kill target wins', kw: { deathmatch: 3, 'death match': 3, kills: 3, kill: 2, frags: 3, 'first to': 2, respawn: 2, respawns: 2, tdm: 3, 'team deathmatch': 3, ffa: 2, 'free for all': 2, 'gun game': 2 } },
    { id: 'koth', label: 'King of the hill', d: 'hold the glowing zone to score; it moves every so often', kw: { 'king of the hill': 4, koth: 4, hill: 3, zone: 2, capture: 3, control: 2, hold: 2, point: 1, domination: 3, territory: 2 } },
    { id: 'scav', label: 'Core hunt', d: 'grab glowing cores scattered around; most cores wins', kw: { collect: 3, scavenge: 3, scavenger: 3, cores: 3, coins: 3, gems: 3, treasure: 3, 'capture the flag': 2, ctf: 2, gather: 1, items: 1, orbs: 3, crystals: 3, hunt: 1 } },
  ] },
  { id: 'theme', name: 'Theme', icon: '🎨', opts: [
    { id: 'day', label: 'Bright day', d: 'normal daylight', kw: { day: 2, daytime: 3, sunny: 3, bright: 2, sun: 2, summer: 2, normal: 1, classic: 1 } },
    { id: 'dusk', label: 'Sunset', d: 'a warm orange sunset', kw: { sunset: 4, dusk: 4, evening: 3, golden: 2, sundown: 3, 'golden hour': 4, warm: 1 } },
    { id: 'dark', label: 'Moonlit night', d: 'a dark blue night', kw: { night: 3, nighttime: 3, moon: 2, moonlight: 3, midnight: 3, dark: 2, darkness: 2, spooky: 2 } },
    { id: 'blood', label: 'Blood moon', d: 'a red blood-moon sky', kw: { 'blood moon': 5, blood: 3, red: 2, bloody: 3, hell: 2, demonic: 3, evil: 2 } },
    { id: 'frozen', label: 'Blizzard', d: 'icy blue light and heavy snow', kw: { snow: 4, snowy: 4, blizzard: 5, ice: 3, icy: 3, frozen: 4, freezing: 3, winter: 4, cold: 3, arctic: 4, frost: 3, christmas: 2 } },
    { id: 'toxic', label: 'Toxic swamp', d: 'sickly green air full of spores', kw: { toxic: 4, poison: 3, radioactive: 4, radiation: 4, nuclear: 3, swamp: 3, acid: 3, green: 2, slime: 3, spores: 3, infected: 1 } },
    { id: 'inferno', label: 'Inferno', d: 'scorching orange heat and drifting embers', kw: { fire: 3, lava: 4, volcano: 4, volcanic: 4, inferno: 4, burning: 3, hot: 2, desert: 2, heat: 2, embers: 3, ash: 3, apocalypse: 1 } },
    { id: 'rain', label: 'Thunderstorm', d: 'dark clouds, rain and lightning', kw: { rain: 4, rainy: 4, storm: 1, thunder: 4, thunderstorm: 5, lightning: 4, stormy: 3, wet: 2, monsoon: 4 } },
    { id: 'neon', label: 'Neon', d: 'glowing purple-pink neon light', kw: { neon: 5, cyber: 4, cyberpunk: 5, synthwave: 5, retro: 2, disco: 3, purple: 2, pink: 2, party: 2, rave: 4 } },
    { id: 'void', label: 'The Void', d: 'a cold, colourless void haze', kw: { void: 4, ghost: 3, haunted: 3, fog: 4, foggy: 4, mist: 3, grey: 2, gray: 2, eerie: 3, dead: 1 } },
  ] },
  { id: 'guns', name: 'Weapons', icon: '🔫', opts: [
    { id: 'all', label: 'Every weapon', d: 'all weapons drop as normal', kw: { 'all weapons': 3, 'any weapon': 3, 'every weapon': 3, normal: 1, 'all guns': 3 } },
    { id: 'pistol', label: 'Pistols only', d: 'only plasma pistols', kw: { pistol: 4, pistols: 4, handgun: 4, handguns: 4, sidearm: 3, revolver: 3, cowboy: 3, western: 3 } },
    { id: 'smg', label: 'SMGs only', d: 'only ion SMGs', kw: { smg: 4, smgs: 4, uzi: 4, 'machine gun': 3, 'machine guns': 3, spray: 2 } },
    { id: 'rifle', label: 'Rifles only', d: 'only pulse rifles', kw: { rifle: 4, rifles: 4, ar: 3, 'assault rifle': 4, 'assault rifles': 4, military: 2, soldier: 2, soldiers: 2 } },
    { id: 'scatter', label: 'Shotguns only', d: 'only scatter cannons (shotguns)', kw: { shotgun: 4, shotguns: 4, scatter: 3, 'close range': 3, boomstick: 4 } },
    { id: 'lance', label: 'Snipers only', d: 'only arc lances (snipers)', kw: { sniper: 4, snipers: 4, sniping: 4, 'long range': 3, scope: 2, scoped: 3, marksman: 3 } },
    { id: 'launcher', label: 'Rockets only', d: 'only nova launchers', kw: { rocket: 4, rockets: 4, launcher: 4, launchers: 4, explosive: 3, explosions: 3, bazooka: 4, rpg: 4, boom: 2 } },
    { id: 'close', label: 'Close quarters', d: 'shotguns and SMGs', kw: { cqb: 4, 'close quarters': 4, brawl: 3, melee: 2, knife: 2, aggressive: 2 } },
    { id: 'long', label: 'Long range', d: 'rifles and snipers', kw: { 'long distance': 3, ranged: 3, precision: 3, tactical: 2 } },
  ] },
  { id: 'pace', name: 'Rules', icon: '⚙️', multi: true, opts: [
    { id: 'fast', label: 'Fast movement', d: 'everyone moves 40% faster', kw: { fast: 3, speed: 3, speedy: 3, quick: 2, zoom: 2, sonic: 3, hyper: 3, chaotic: 2, crazy: 1, turbo: 3 }, set: { speed: 1.4 } },
    { id: 'slow', label: 'Slow movement', d: 'everyone moves slower', kw: { slow: 3, slowly: 3, 'slow motion': 4, heavy: 2, sluggish: 3 }, set: { speed: 0.72 } },
    { id: 'insta', label: 'One-shot kills', d: 'every hit is deadly', kw: { 'one shot': 5, 'one hit': 5, instagib: 5, insta: 4, 'one tap': 5, hardcore: 3, oneshot: 5 }, set: { insta: 1 } },
    { id: 'tanky', label: 'Tough players', d: 'players take half damage', kw: { tanky: 4, tank: 2, tough: 3, durable: 3, 'more health': 4, 'extra health': 4, 'high health': 4, armored: 3, armoured: 3, beefy: 3 }, set: { dmgIn: 0.5 } },
    { id: 'glass', label: 'Glass cannons', d: 'all weapons hit twice as hard', kw: { 'double damage': 5, 'more damage': 4, deadly: 3, 'glass cannon': 5, powerful: 2, overpowered: 3, op: 2 }, set: { dmgOut: 2 } },
    { id: 'regen', label: 'Health regen', d: 'health slowly comes back when you are out of a fight', kw: { regen: 4, regenerate: 4, regenerating: 4, heal: 2, healing: 2, 'health regen': 5 }, set: { regen: 1 } },
    { id: 'infammo', label: 'Infinite ammo', d: 'magazines never run dry', kw: { 'infinite ammo': 6, 'unlimited ammo': 6, 'endless ammo': 6, 'no reload': 5, 'no reloading': 5, infinite: 2, unlimited: 2, 'bottomless': 4 }, set: { infAmmo: 1 } },
    { id: 'rich', label: 'Rich loot', d: 'rare and legendary weapons everywhere', kw: { legendary: 4, 'good loot': 5, 'rich loot': 5, 'rare loot': 5, overpowered: 1, gold: 2, 'lots of loot': 5, epic: 3 }, set: { loot: 2.6 } },
    { id: 'poor', label: 'Scarce loot', d: 'weaker, rarer weapons', kw: { scarce: 4, 'bad loot': 5, 'rare weapons': 3, scavenging: 1, poor: 3, 'low loot': 5, gritty: 2 }, set: { loot: 0.45 } },
    { id: 'nostorm', label: 'No storm', d: 'the Void storm never comes', kw: { 'no storm': 6, 'without storm': 6, 'no zone': 5, 'no circle': 5, relaxed: 2, chill: 2, casual: 1 }, set: { storm: 0 } },
    { id: 'faststorm', label: 'Fast storm', d: 'the Void closes in quickly', kw: { 'fast storm': 6, 'quick storm': 6, 'fast zone': 6, 'short match': 4, 'quick match': 4, rush: 3 }, set: { storm: 2 } },
    { id: 'nobuild', label: 'No building', d: 'nobody can build — just survive', kw: { 'no building': 6, 'no build': 6, 'without building': 6, "can't build": 6, 'cant build': 6 }, set: { build: 0 } },
    { id: 'morewaves', label: 'Huge waves', d: 'many more monsters at night', kw: { 'huge waves': 5, 'more monsters': 5, 'lots of monsters': 5, 'lots of zombies': 5, 'more zombies': 5, swarm: 4, swarms: 4, endless: 2, insane: 3, hard: 1, horde: 1 }, set: { mobs: 1.6 } },
    { id: 'fewwaves', label: 'Small waves', d: 'fewer monsters at night', kw: { 'fewer monsters': 5, 'less monsters': 5, 'few monsters': 5, 'fewer zombies': 5, 'less zombies': 5, easy: 1 }, set: { mobs: 0.6 } },
    { id: 'allnight', label: 'Endless night', d: 'it is almost always night', kw: { 'always night': 6, 'endless night': 6, 'never day': 6, 'no day': 5, 'eternal night': 6, 'all night': 4 }, set: { allNight: 1 } },
  ] },
  { id: 'mobs', name: 'Monsters', icon: '👾', onlyBase: 'horde colony', opts: [
    { id: 'mix', label: 'Every kind', d: 'all monster types', kw: { 'all monsters': 4, every: 1, mixed: 2, variety: 3 } },
    { id: 'zombie', label: 'Bloated zombies', d: 'slow, tough zombies', kw: { zombie: 3, zombies: 3, undead: 3, bloated: 4, walkers: 3 } },
    { id: 'runner', label: 'Runners', d: 'fast handless runners', kw: { runner: 4, runners: 4, fast: 1, sprinters: 4, rushers: 3 } },
    { id: 'hound', label: 'Rustjaw hounds', d: 'packs of hounds', kw: { dog: 4, dogs: 4, hound: 4, hounds: 4, wolf: 4, wolves: 4, pack: 2 } },
    { id: 'mini', label: 'Fleshling swarms', d: 'swarms of small fleshlings', kw: { swarm: 2, bugs: 4, insects: 4, spiders: 3, critters: 3, small: 1, tiny: 2, rats: 3 } },
    { id: 'widow', label: 'Lantern widows', d: 'lantern widows that ambush you', kw: { spider: 4, widow: 4, ambush: 3, trap: 2, lantern: 3 } },
  ] },
  { id: 'bots', name: 'Bots', icon: '🤖', opts: [
    { id: 'normal', label: 'Normal bots', d: 'the usual number of bots', kw: {} },
    { id: 'few', label: 'Few bots', d: 'a small, quiet lobby', kw: { 'few bots': 5, 'less bots': 5, 'fewer bots': 5, small: 2, quiet: 1, intimate: 2, 'small map': 2 } },
    { id: 'many', label: 'Packed lobby', d: 'as many bots as fit', kw: { 'lots of bots': 5, 'many bots': 5, 'more bots': 5, packed: 4, crowded: 4, chaos: 2, chaotic: 2, huge: 2, massive: 3, '100 players': 4 } },
    { id: 'none', label: 'No bots', d: 'just you and your friends', kw: { 'no bots': 6, 'without bots': 6, 'only friends': 5, 'just friends': 5, 'just me and my friends': 6, 'only players': 5 } },
  ] },
  { id: 'skill', name: 'Difficulty', icon: '📈', opts: [
    { id: 'normal', label: 'Normal', d: 'normal difficulty', kw: { normal: 1, medium: 2, average: 2 } },
    { id: 'easy', label: 'Easy', d: 'easier bots and monsters', kw: { easy: 4, chill: 2, casual: 3, relaxed: 3, beginner: 4, beginners: 4, noob: 4, noobs: 4, kids: 3, simple: 2, fun: 1 } },
    { id: 'hard', label: 'Hard', d: 'sharp bots and tough monsters', kw: { hard: 4, difficult: 4, insane: 4, sweaty: 4, sweat: 3, pro: 3, pros: 3, brutal: 4, nightmare: 4, extreme: 4, challenge: 3, challenging: 4, hardcore: 2 } },
  ] },
  { id: 'team', name: 'Teams', icon: '👥', onlyBase: 'arena', opts: [
    { id: 'solos', label: 'Solos', d: 'every player for themselves', kw: { solo: 4, solos: 4, alone: 3, 'every man for himself': 5, 'free for all': 3, ffa: 3, '1v1': 3 } },
    { id: 'duos', label: 'Duos', d: 'crews of two', kw: { duo: 4, duos: 4, pairs: 4, partner: 3, 'two player': 3, '2 player': 3, 'teams of 2': 5, 'teams of two': 5 } },
    { id: 'trios', label: 'Trios', d: 'crews of three', kw: { trio: 4, trios: 4, 'teams of 3': 5, 'teams of three': 5 } },
    { id: 'quads', label: 'Quads', d: 'crews of four', kw: { squad: 4, squads: 4, quad: 4, quads: 4, 'teams of 4': 5, 'teams of four': 5, team: 1, teams: 1 } },
  ] },
];
const CM_GUNSETS = { all: null, pistol: ['pistol'], smg: ['smg'], rifle: ['rifle'], scatter: ['scatter'], lance: ['lance'], launcher: ['launcher'], close: ['scatter', 'smg'], long: ['rifle', 'lance'] };
const CM_MOBSETS = { mix: null, zombie: ['zombie', 'zombie', 'zombie', 'mini'], runner: ['runner', 'runner', 'mini'], hound: ['hound', 'hound', 'mini'], mini: ['mini', 'mini', 'mini', 'runner'], widow: ['widow', 'mini', 'zombie'] };
const CM_THEMES = {
  day: { tint: null, wx: null, mood: 'ember', adj: ['Sunny', 'Bright', 'High Noon', 'Clear Sky'] },
  dusk: { tint: ['#ffb070', 0.28], wx: null, mood: 'ember', adj: ['Sunset', 'Golden', 'Dusk', 'Amber'] },
  dark: { tint: ['#2a3470', 0.55], wx: 'stars', mood: 'frost', adj: ['Midnight', 'Moonlit', 'Nightfall', 'Shadow'] },
  blood: { tint: ['#a01a24', 0.5], wx: 'ash', mood: 'ember', adj: ['Blood Moon', 'Crimson', 'Scarlet', 'Red Sky'] },
  frozen: { tint: ['#9ec8ff', 0.5], haze: ['#e8f4ff', 0.1], wx: 'snow', mood: 'frost', adj: ['Frostbite', 'Blizzard', 'Glacier', 'Whiteout'] },
  toxic: { tint: ['#7cff5a', 0.3], wx: 'spores', mood: 'orbit', adj: ['Toxic', 'Radioactive', 'Plague', 'Acid'] },
  inferno: { tint: ['#ff7a2a', 0.36], wx: 'embers', mood: 'ember', adj: ['Inferno', 'Scorched', 'Molten', 'Ashen'] },
  rain: { tint: ['#4a5a78', 0.42], wx: 'rain', mood: 'frost', adj: ['Thunder', 'Stormy', 'Monsoon', 'Downpour'] },
  neon: { tint: ['#c04aff', 0.32], wx: 'sparks', mood: 'orbit', adj: ['Neon', 'Synthwave', 'Cyber', 'Electric'] },
  void: { tint: ['#8a80a8', 0.45], haze: ['#c8c0e0', 0.06], wx: 'fog', mood: 'orbit', adj: ['Void', 'Haunted', 'Phantom', 'Hollow'] },
};
const CM_NOUNS = { last: ['Royale', 'Showdown', 'Last Stand', 'Survivors'], kills: ['Deathmatch', 'Frenzy', 'Kill Race', 'Brawl'], koth: ['Hill', 'King of the Hill', 'Throne', 'Domination'], scav: ['Core Rush', 'Treasure Hunt', 'Scramble', 'Gold Rush'],
  horde: ['Horde', 'Siege', 'Outbreak', 'Last Light'], colony: ['Colony', 'Frontier', 'Outpost', 'Settlers'], night: ['Hunt', 'Stalker', 'Darkness', 'Nightmare'], sector: ['Infiltration', 'Ghost Run', 'Silent Sector', 'Blackout'], road: ['Road Trip', 'Long Haul', 'Highway', 'Convoy'], heist: ['Heist', 'Big Score', 'Vault Job', 'Raid'] };
const CM_GUNWORD = { pistol: 'Pistol', smg: 'SMG', rifle: 'Rifle', scatter: 'Shotgun', lance: 'Sniper', launcher: 'Rocket', close: 'Close-Range', long: 'Long-Range' };

/* ------------------------------------------------ reading a description ------------------------------------------------ */
const ModeAI = {
  norm(t) { return (' ' + String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' '); },
  stem(w) { return w.length > 4 ? w.replace(/(ings|ing|ers|ed|es|s)$/, '') : w; },
  near(a, b) { // tolerate one typo in longer words ("blizard", "zombeis")
    if (a === b) return true; if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return e + (a.length - i) + (b.length - j) <= 1 || (e === 1 && a.length === b.length && [...a].filter((ch, k) => ch !== b[k]).length === 2 && [...a].sort().join() === [...b].sort().join());
  },
  // which words are negated: "no storm", "without bots", "not too hard"
  negated(words) { const neg = new Set(); for (let i = 0; i < words.length; i++) if (['no', 'without', 'not', 'dont', 'never', 'zero', 'nothing'].includes(words[i])) for (let k = 1; k <= 2 && i + k < words.length; k++) { if (['and', 'but', 'with', 'or'].includes(words[i + k])) break; neg.add(i + k); } return neg; },
  match(text, words, stems, neg, kw) { // returns [score, matched words]
    let sc = 0; const hit = [];
    for (const k in kw) { const w = kw[k]; if (!w) continue;
      if (k.includes(' ')) { if (text.includes(' ' + k + ' ')) { sc += w; hit.push(k); if (this._seen) for (const p of k.split(' ')) this._seen.add(this.stem(p)); } continue; }
      const ks = this.stem(k); for (let i = 0; i < words.length; i++) { if (neg.has(i)) continue; if (words[i] === k || stems[i] === ks || this.near(stems[i], ks)) { sc += w; if (!hit.includes(words[i])) hit.push(words[i]); if (this._seen) this._seen.add(stems[i]); break; } } }
    return [sc, hit];
  },
  compose(desc, prevSeed) {
    const text = this.norm(desc), words = text.trim().split(' ').filter(Boolean), stems = words.map(w => this.stem(w)), neg = this.negated(words);
    this._seen = new Set();
    const steps = [{ icon: '📖', t: 'Reading your idea' + (words.length ? ` (${words.length} words)` : '') }];
    const pick = {}, why = {}, multi = [];
    for (const tool of CM_TOOLS) {
      const scored = tool.opts.map(o => { const [s, h] = this.match(text, words, stems, neg, o.kw); return { o, s, h }; });
      if (tool.multi) { for (const x of scored) if (x.s >= 2) { multi.push(x.o); why[x.o.id] = x.h; } continue; }
      scored.sort((a, b) => b.s - a.s); if (scored[0].s > 0) { pick[tool.id] = scored[0].o.id; why[tool.id] = scored[0].h; }
    }
    // negations that should switch a rule on ("no storm", "no bots", "no building")
    const has = re => re.test(text); if (has(/ (no|without) (the )?(storm|zone|circle|void) /)) { if (!multi.find(o => o.id === 'nostorm')) multi.push(CM_TOOLS[4].opts.find(o => o.id === 'nostorm')); why.nostorm = ['no storm']; }
    if (has(/ (no|without) bots? /)) { pick.bots = 'none'; why.bots = ['no bots']; }
    if (has(/ (no|without|cant|cannot) (any )?build(ing)? /)) { if (!multi.find(o => o.id === 'nobuild')) multi.push(CM_TOOLS[4].opts.find(o => o.id === 'nobuild')); why.nobuild = ['no building']; }
    // the world follows the goal: a goal only fits the island battle
    if (pick.obj && !pick.base) { pick.base = 'arena'; why.base = ['(fits your goal)']; }
    if (pick.obj && pick.base && pick.base !== 'arena') { const objS = this.match(text, words, stems, neg, CM_TOOLS[1].opts.find(o => o.id === pick.obj).kw)[0]; if (objS >= 4) { pick.base = 'arena'; why.base = ['(fits your goal)']; } else { delete pick.obj; } }
    if (!pick.base) { pick.base = multi.some(o => ['nobuild', 'morewaves', 'fewwaves', 'allnight'].includes(o.id)) || pick.mobs ? 'horde' : 'arena'; why.base = ['(best fit)']; }
    if (pick.base === 'colony' && multi.some(o => o.id === 'nobuild')) pick.base = 'horde';
    if (pick.base === 'arena' && !pick.obj) { pick.obj = multi.some(o => o.id === 'insta') || /respawn/.test(text) ? 'kills' : 'last'; why.obj = ['(best fit)']; }
    if (!pick.theme) { pick.theme = pick.base === 'night' ? 'dark' : pick.base === 'horde' ? 'blood' : pick.base === 'road' ? 'frozen' : pick.base === 'sector' ? 'void' : 'day'; why.theme = ['(suits the world)']; }
    if (!pick.guns) pick.guns = 'all';
    if (!pick.bots) pick.bots = 'normal'; if (!pick.skill) pick.skill = 'normal';
    if (pick.base === 'arena' && !pick.team) pick.team = pick.obj === 'kills' ? 'solos' : 'solos';
    if (pick.base !== 'horde' && pick.base !== 'colony') delete pick.mobs;
    // numbers: "first to 25", "30 kills", "3 nights", "10 bots", "5 minutes", "2x speed"
    const num = (re, lo, hi) => { const m = text.match(re); return m ? clamp(parseInt(m[1], 10), lo, hi) : null; };
    const r = { v: CM_VER, base: pick.base, obj: pick.obj || null, theme: pick.theme, guns: pick.guns, mobs: pick.mobs || 'mix', bots: pick.bots, skill: pick.skill, team: pick.team || 'solos', rules: {} };
    for (const o of multi) Object.assign(r.rules, o.set);
    if (r.rules.speed && multi.filter(o => o.set.speed).length > 1) r.rules.speed = 1; // "fast" and "slow" cancel out
    const target = num(/ first to (\d+) /, 3, 200) || num(/ (\d+) (kills|frags|points|cores|coins|gems|crystals) /, 3, 200); if (target) r.target = target;
    const mins = num(/ (\d+) (min|mins|minute|minutes) /, 2, 30); if (mins) r.minutes = mins;
    const nights = num(/ (\d+) nights? /, 1, 10); if (nights && (r.base === 'horde' || r.base === 'colony')) r.nights = nights;
    const nb = num(/ (\d+) (bots|enemies|players|npcs|opponents|people) /, 0, 60); if (nb !== null) { r.botCount = nb; r.bots = nb === 0 ? 'none' : 'normal'; }
    const sp = text.match(/ (\d(?:\.\d)?) ?x (speed|faster|fast) /); if (sp) r.rules.speed = clamp(parseFloat(sp[1]), 0.5, 2);
    const named = String(desc || '').match(/(?:called|named|name it|title)\s+["“]?([A-Za-z0-9 '!\-]{2,28})["”]?/i);
    // name + description
    const T = CM_THEMES[r.theme], rnd = mkRng(this.hash(text) + (prevSeed || 0)), pickR = a => a[Math.floor(rnd() * a.length) % a.length];
    const noun = pickR(CM_NOUNS[r.base === 'arena' ? r.obj : r.base]); const gunW = r.guns !== 'all' && rnd() < 0.6 ? CM_GUNWORD[r.guns] + ' ' : '';
    const adj = why.theme && why.theme[0] && why.theme[0][0] === '(' && r.theme === 'day' ? pickR(['Wild', 'Ultimate', 'Mega', 'Chaos', 'Epic', 'Rogue']) : pickR(T.adj);
    let nm = adj + ' ' + gunW + noun; if (nm.length > 30) nm = adj + ' ' + noun; if (nm.length > 30) nm = noun;
    r.name = named ? named[1].trim().replace(/\s+/g, ' ').slice(0, 28) : nm;
    r.seed = (this.hash(text) + (prevSeed || 0)) >>> 0;
    r.prompt = String(desc || '').slice(0, 280);
    r.desc = this.describe(r);
    // the "tool calls" the player sees
    const opt = (tool, id) => CM_TOOLS.find(t => t.id === tool).opts.find(o => o.id === id);
    const said = h => h && h.length ? (h[0][0] === '(' ? h[0].slice(1, -1) : 'heard "' + [...new Set(h)].slice(0, 3).join('", "') + '"') : 'default';
    steps.push({ icon: '🌍', t: `World tool → <b>${opt('base', r.base).label}</b>`, s: said(why.base) });
    if (r.obj) steps.push({ icon: '🎯', t: `Goal tool → <b>${opt('obj', r.obj).label}</b>`, s: said(why.obj) });
    steps.push({ icon: '🎨', t: `Theme tool → <b>${opt('theme', r.theme).label}</b>`, s: said(why.theme) });
    steps.push({ icon: '🔫', t: `Weapons tool → <b>${opt('guns', r.guns).label}</b>`, s: said(why.guns) });
    if (pick.mobs) steps.push({ icon: '👾', t: `Monsters tool → <b>${opt('mobs', r.mobs).label}</b>`, s: said(why.mobs) });
    for (const o of multi) steps.push({ icon: '⚙️', t: `Rules tool → <b>${o.label}</b>`, s: said(why[o.id]) });
    if (r.base === 'arena') steps.push({ icon: '👥', t: `Teams tool → <b>${opt('team', r.team).label}</b>`, s: said(why.team) });
    if (r.bots !== 'normal' || r.botCount !== undefined) steps.push({ icon: '🤖', t: `Bots tool → <b>${r.botCount !== undefined ? r.botCount + ' bots' : opt('bots', r.bots).label}</b>`, s: said(why.bots) });
    if (r.skill !== 'normal') steps.push({ icon: '📈', t: `Difficulty tool → <b>${opt('skill', r.skill).label}</b>`, s: said(why.skill) });
    steps.push({ icon: '✨', t: `Named it <b>${esc(r.name)}</b>` });
    const used = new Set(); for (const k in why) for (const w of why[k] || []) used.add(w);
    const inName = new Set(named ? ModeAI.norm(named[1]).trim().split(' ') : []); const unknown = words.filter((w, i) => w.length > 4 && !/\d/.test(w) && !neg.has(i) && !used.has(w) && !this._seen.has(stems[i]) && !inName.has(w) && !CM_STOP.has(w) && !CM_STOP.has(this.stem(w))).slice(0, 4);
    return { recipe: CustomMode.clean(r), steps, unknown, matched: Object.keys(why).length + multi.length };
  },
  hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  describe(r) {
    const opt = (tool, id) => CM_TOOLS.find(t => t.id === tool).opts.find(o => o.id === id);
    let s = `Played on ${opt('base', r.base).d}`; if (r.obj) s += `: ${opt('obj', r.obj).d}`; s += '. ';
    s += `${opt('theme', r.theme).label} — ${opt('theme', r.theme).d}. `;
    if (r.guns !== 'all') s += `Weapons: ${opt('guns', r.guns).d}. `;
    const rules = CM_TOOLS[4].opts.filter(o => Object.keys(o.set).every(k => r.rules[k] === o.set[k])).map(o => o.label.toLowerCase());
    if (rules.length) s += 'Rules: ' + rules.join(', ') + '. ';
    if (r.base === 'horde' || r.base === 'colony') s += `Survive ${r.nights || (r.base === 'horde' ? 3 : FAC.NIGHTS)} nights. `;
    if (r.target) s += `First to ${r.target} wins. `;
    return s.trim();
  }
};
const CM_STOP = new Set(['first', 'nights', 'night', 'minutes', 'minute', 'friends', 'friend', 'buddies', 'movement', 'monsters', 'monster', 'through', 'mission', 'kills', 'points', 'lobby', 'guns', 'weapons', 'weapon', 'enemy', 'enemies', 'called', 'named', 'random', 'between', 'against', 'inside', 'outside', 'island', 'everybody', 'should', 'there', 'where', 'whole', 'level', 'levels', 'map', 'maps', 'win', 'wins', 'winner', 'lose', 'gameplay', 'style', 'version', 'please', 'thanks', 'awesome', 'super', 'really', 'cool', 'really', 'little', 'big', 'lots', 'other', 'where', 'there', 'their', 'about', 'would', 'could', 'should', 'which', 'every', 'thing', 'things', 'gamemode', 'gamemodes', 'game', 'games', 'mode', 'modes', 'player', 'players', 'really', 'very', 'want', 'wants', 'with', 'have', 'like', 'make', 'maybe', 'something', 'someone', 'people', 'other', 'others', 'while', 'after', 'before', 'around', 'kinda', 'gonna', 'stuff', 'world', 'match', 'round', 'rounds', 'start', 'starts', 'until', 'everyone', 'basically', 'also', 'then', 'them', 'they', 'these', 'those', 'into', 'from', 'more', 'less', 'just', 'only']);

/* ------------------------------------------------ recipes: clean, install, share ------------------------------------------------ */
const CustomMode = {
  ids(tool) { return CM_TOOLS.find(t => t.id === tool).opts.map(o => o.id); },
  // everything that comes from a share code or save goes through here: only known values survive
  clean(r) {
    if (!r || typeof r !== 'object') return null; const one = (tool, v, d) => this.ids(tool).includes(v) ? v : d; const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : undefined;
    const out = { v: CM_VER, base: one('base', r.base, 'arena') };
    out.obj = out.base === 'arena' ? one('obj', r.obj, 'last') : null;
    out.theme = one('theme', r.theme, 'day'); out.guns = one('guns', r.guns, 'all'); out.mobs = one('mobs', r.mobs, 'mix'); out.bots = one('bots', r.bots, 'normal'); out.skill = one('skill', r.skill, 'normal'); out.team = one('team', r.team, 'solos');
    const R = r.rules || {}, rules = {};
    if (num(R.speed, 0.5, 2) !== undefined && R.speed !== 1) rules.speed = num(R.speed, 0.5, 2);
    if (R.insta) rules.insta = 1; if (num(R.dmgIn, 0.25, 1) !== undefined && R.dmgIn !== 1) rules.dmgIn = num(R.dmgIn, 0.25, 1); if (num(R.dmgOut, 0.5, 3) !== undefined && R.dmgOut !== 1) rules.dmgOut = num(R.dmgOut, 0.5, 3);
    if (R.regen) rules.regen = 1; if (R.infAmmo) rules.infAmmo = 1; if (num(R.loot, 0.3, 3) !== undefined) rules.loot = num(R.loot, 0.3, 3);
    if (R.storm === 0 || R.storm === 2) rules.storm = R.storm; if (R.build === 0) rules.build = 0; if (num(R.mobs, 0.4, 2) !== undefined) rules.mobs = num(R.mobs, 0.4, 2); if (R.allNight) rules.allNight = 1;
    out.rules = rules;
    for (const [k, lo, hi] of [['target', 3, 200], ['minutes', 2, 30], ['nights', 1, 10], ['botCount', 0, 60]]) { const v = num(r[k], lo, hi); if (v !== undefined) out[k] = Math.round(v); }
    out.name = String(r.name || 'Custom Mode').replace(/[<>&"]/g, '').slice(0, 32) || 'Custom Mode';
    out.desc = String(r.desc || '').replace(/[<>]/g, '').slice(0, 400); out.prompt = String(r.prompt || '').replace(/[<>]/g, '').slice(0, 280);
    out.seed = (r.seed >>> 0) || 1; out.id = String(r.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 12) || Math.random().toString(36).slice(2, 10);
    return out;
  },
  code(r) { const j = JSON.stringify(Object.assign({}, r, { id: undefined })); return 'VC-' + btoa(unescape(encodeURIComponent(j))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  decode(code) { try { const s = String(code || '').trim().replace(/^VC-/i, '').replace(/-/g, '+').replace(/_/g, '/'); if (s.length < 10 || s.length > 4000) return null; const j = JSON.parse(decodeURIComponent(escape(atob(s)))); return this.clean(j); } catch (e) { return null; } },
  list() { const d = Save.data; if (!Array.isArray(d.cmodes)) d.cmodes = []; d.cmodes = d.cmodes.map(r => this.clean(r)).filter(Boolean); return d.cmodes; },
  install(r) { const L = this.list(); r = this.clean(r); if (!r) return false; const i = L.findIndex(x => x.id === r.id); if (i >= 0) L[i] = r; else { if (L.length >= 24) L.pop(); L.unshift(r); } Save.save(); return true; },
  remove(id) { const d = Save.data; d.cmodes = this.list().filter(x => x.id !== id); Save.save(); },
  // the switches Game.launch understands
  flags(r) { const b = r.base; return { custom: r, fac: b === 'horde' || b === 'colony', heist: b === 'heist', road: b === 'road', sector: b === 'sector', night: b === 'night' }; },
  teamMode(r) { return r.base === 'arena' ? r.team : 'solos'; },

  /* ------------------------------------------------ running a recipe inside a match ------------------------------------------------ */
  pre(M, o) {
    Object.assign(FAC, CM_FAC0); delete FAC.MOBMUL; delete FAC.MOBTYPES; delete FAC.NOBUILD;
    const r = o && o.custom ? this.clean(o.custom) : null; M.cm = r; if (!r) return;
    const R = r.rules; M.cs = { score: new Map(), t: 0, sweepT: 0, over: false, zone: null, zoneT: 0, cores: [], cid: 1, wx: [], msgT: 0 };
    if (r.base === 'arena') {
      const n = r.botCount !== undefined ? r.botCount + 1 : r.bots === 'few' ? 16 : r.bots === 'many' ? 56 : r.bots === 'none' ? 1 : M.mode.players;
      M.mode = Object.assign({}, M.mode, { players: clamp(n, M.mode.size, 60) });
      if (R.storm === 2) M.phases = M.phases.map(p => Object.assign({}, p, { wait: Math.round(p.wait * 0.45), shrink: Math.round(p.shrink * 0.55) }));
    }
    if (r.base === 'horde' || r.base === 'colony') {
      const horde = r.base === 'horde'; FAC.NIGHTS = r.nights || (horde ? 3 : CM_FAC0.NIGHTS);
      if (horde) { FAC.DAY = 70; FAC.NIGHT = 150; } if (R.allNight) { FAC.DAY = 25; FAC.NIGHT = 220; }
      FAC.CYCLE = FAC.DAY + FAC.DUSK + FAC.NIGHT + FAC.DAWN;
      FAC.MOBMUL = (R.mobs || (horde ? 1.25 : 1)) * (r.skill === 'hard' ? 1.25 : r.skill === 'easy' ? 0.75 : 1);
      const ms = CM_MOBSETS[r.mobs]; if (ms) FAC.MOBTYPES = ms;
      if (horde || R.build === 0) FAC.NOBUILD = 1;
      const n = r.botCount !== undefined ? r.botCount + 1 : r.bots === 'few' ? 8 : r.bots === 'many' ? 20 : r.bots === 'none' ? 1 : FAC.PLAYERS; FAC.PLAYERS = clamp(n, 1, 20);
      M.mode = Object.assign({}, M.mode, { players: FAC.PLAYERS });
    }
  },
  post(M) {
    const r = M.cm, cs = M.cs;
    for (const c of M.chars) if (c.bot && c.ai) { c.ai.skill = clamp((c.ai.skill || 0.6) * (r.skill === 'easy' ? 0.65 : r.skill === 'hard' ? 1.35 : 1), 0.15, 1); if (c.ai.aggr !== undefined && r.skill === 'hard') c.ai.aggr = Math.min(1, c.ai.aggr + 0.2); }
    for (const T of M.teams) cs.score.set(T, 0);
    cs.respawn = r.base === 'arena' && r.obj !== 'last'; cs.timeLeft = cs.respawn ? (r.minutes || 7) * 60 : 0;
    cs.target = r.target || (r.obj === 'kills' ? (M.mode.size > 1 ? 30 : 15) : r.obj === 'koth' ? 120 : r.obj === 'scav' ? (M.mode.size > 1 ? 18 : 10) : 0);
    if (cs.respawn && r.rules.storm === undefined) r.rules.storm = 0; // respawn goals happen on the whole island
    Music.setMood(CM_THEMES[r.theme].mood);
  },
  allowed(M) { const s = CM_GUNSETS[M.cm.guns]; return s; },
  convert(M, it) { const s = this.allowed(M); if (!s || !it || it.kind !== 'gun' || s.includes(it.id)) return false; const id = s[it.id.length % s.length]; it.id = id; it.att = {}; it.mag = Math.min(it.mag || 0, gunStats(it).mag); return true; },
  spawnPoint(M) { const I = M.I; for (let k = 0; k < 40; k++) { const p = I.randomLandPoint(Math.random); if (!p) continue; if (M.blocked(p.x, p.y, 5)) continue; if (M.chars.some(c => c.alive && d2(c.x, c.y, p.x, p.y) < 160 * 160)) continue; return p; } const q = M.freeSpot(M.mapPx / 2, M.mapPx / 2); return q; },
  respawn(M, c) {
    if (!M.cm || M.cs.over) return; const p = this.spawnPoint(M); c.alive = true; c.state = 'ground'; c.hidden = false; c.knocked = false; c.hp = 100; c.shield = 25; c.x = p.x; c.y = p.y; c.z = 0; c.vx = c.vy = 0; c.spawnT = M.t + 2.5; M.aliveCount++;
    const gid = (this.allowed(M) || ['pistol'])[0]; const g = { kind: 'gun', id: gid, rar: 1, mag: 0, att: {} }; g.mag = gunStats(g).mag; c.inv = [g, null, null, null, null]; c.sel = 0; c.ammo = c.ammo || {}; c.ammo[GUNS[gid].ammo] = (c.ammo[GUNS[gid].ammo] || 0) + gunStats(g).mag * 3;
    if (c.ai) { c.ai.mode = 'explore'; c.ai.goal = null; c.ai.path = null; c.ai.tgt = null; }
    for (let i = 0; i < 20; i++) M.spawnParticle(c.x, c.y - 8, { vx: rand(-60, 60), vy: rand(-90, 0), life: 0.8, size: 1, col: '#4af0ff', glow: 1 });
    if (c.isPlayer) { M.focus = c; UI.banner('BACK IN', M.cm.name, '#4af0ff', 1.2); } else M.tell(c, 'banner', ['BACK IN', M.cm.name, '#4af0ff', 1.2]);
  },
  addScore(M, T, n) { const cs = M.cs; cs.score.set(T, (cs.score.get(T) || 0) + n); if (cs.score.get(T) >= cs.target && cs.target) this.finish(M, T); },
  standings(M) { return M.teams.map(T => [T, M.cs.score.get(T) || 0]).sort((a, b) => b[1] - a[1]); },
  finish(M, winner) {
    const cs = M.cs; if (cs.over) return; cs.over = true; const st = this.standings(M); winner = winner || st[0][0];
    st.forEach(([T], i) => { T.place = T === winner ? 1 : i + 1 + (st.findIndex(x => x[0] === winner) > i ? 1 : 0); T.out = true; });
    if (Net.role === 'host' && Net.m === M) for (const [T] of st) Net.endTeam(T, T === winner, T.place);
    const P = M.player; if (!P || M.over) return; M.over = true; const win = P.team === winner;
    UI.banner(win ? 'YOU WIN' : 'MATCH OVER', win ? M.cm.name : `${winner.members[0] ? winner.members[0].name : 'Someone'} ${M.mode.size > 1 ? "'s crew " : ''}won`, win ? '#ffd04a' : '#ff8a7a', 3); Sound.play(win ? 'win' : 'lose');
    setTimeout(() => Game.match === M && Game.endMatch({ custom: M.cm.name, win, place: P.team.place, teams: M.teams.length, kills: P.kills, dmg: Math.round(P.dmg), mode: M.o.mode, ranked: false, time: M.t, score: cs.score.get(P.team) || 0 }), 2600);
  },
  // the host runs this every frame
  tick(M, dt) {
    const r = M.cm, cs = M.cs, R = r.rules; cs.t += dt;
    if (r.base === 'arena' && R.storm === 0 && M.storm.state !== 'idle') M.storm.state = 'idle';
    if (R.regen) for (const c of M.chars) if (c.alive && !c.knocked && c.hp < 100 && M.t - (c.lastHurt || -99) > 4) c.hp = Math.min(100, c.hp + 6 * dt);
    cs.sweepT -= dt; if (cs.sweepT <= 0 && this.allowed(M)) { cs.sweepT = 0.5; const s = this.allowed(M), am = [...new Set(s.map(g => GUNS[g].ammo))];
      for (const c of M.chars) { if (!c.inv) continue; for (const it of c.inv) this.convert(M, it); if (c.ammo) for (const a in c.ammo) if (!am.includes(a) && c.ammo[a] > 0) { c.ammo[am[0]] = (c.ammo[am[0]] || 0) + c.ammo[a]; c.ammo[a] = 0; } }
      for (const it of M.loot) { if (it.taken) continue; this.convert(M, it); if (it.kind === 'ammo' && !am.includes(it.id)) it.id = am[0]; } }
    for (const c of M.chars) if (c.respAt && !c.alive && M.t >= c.respAt) { c.respAt = 0; this.respawn(M, c); }
    if (r.base !== 'arena' || cs.over || M.phase !== 'play') return;
    if (cs.timeLeft > 0) { cs.timeLeft -= dt; if (cs.timeLeft <= 0) { cs.timeLeft = 0; if (cs.respawn) return this.finish(M, null); } }
    if (r.obj === 'koth') {
      const I = M.I; cs.zoneT -= dt; if (!cs.zone || cs.zoneT <= 0) { const p = I.randomLandPoint(Math.random, (x, y) => !M.blocked(x, y, 6)) || { x: M.mapPx / 2, y: M.mapPx / 2 }; cs.zone = { x: p.x, y: p.y, r: 60, owner: null }; cs.zoneT = 70; M.tellAll('banner', ['THE HILL MOVED', 'Get to the glowing zone', '#ffd04a', 2]); }
      const z = cs.zone, inside = new Set(); for (const c of M.chars) if (c.alive && !c.knocked && c.state === 'ground' && d2(c.x, c.y, z.x, z.y) < z.r * z.r) inside.add(c.team);
      z.owner = inside.size === 1 ? [...inside][0] : null; z.contested = inside.size > 1; cs.tickT = (cs.tickT || 0) + dt; if (cs.tickT >= 1) { cs.tickT -= 1; if (z.owner) this.addScore(M, z.owner, 1 + Math.min(2, z.owner.members.filter(c => c.alive && d2(c.x, c.y, z.x, z.y) < z.r * z.r).length - 1)); }
    }
    if (r.obj === 'scav') {
      const want = Math.min(16, 6 + M.teams.length); while (cs.cores.length < want) { const p = M.I.randomLandPoint(Math.random, (x, y) => !M.blocked(x, y, 6)); if (!p) break; cs.cores.push({ id: cs.cid++, x: p.x, y: p.y }); }
      for (const c of M.chars) { if (!c.alive || c.knocked || c.state !== 'ground') continue; for (let i = cs.cores.length - 1; i >= 0; i--) { const o = cs.cores[i]; if (d2(c.x, c.y, o.x, o.y) < 12 * 12) { cs.cores.splice(i, 1); this.addScore(M, c.team, 1); M.nev({ t: 'cmc', x: Math.round(o.x), y: Math.round(o.y) }); this.coreFx(M, o.x, o.y); if (c.isPlayer) UI.toast('+1 core', '#ffd04a'); } } }
    }
  },
  coreFx(M, x, y) { Sound.play('pickup', M.vol(x, y) + 0.2); for (let i = 0; i < 14; i++) M.spawnParticle(x, y - 6, { vx: rand(-70, 70), vy: rand(-110, -10), life: 0.6, size: 1, col: '#ffd04a', glow: 1, grav: 120 }); },
  snap(M) { const cs = M.cs; return { s: M.teams.map(T => cs.score.get(T) || 0), tl: Math.round(cs.timeLeft), z: cs.zone ? [Math.round(cs.zone.x), Math.round(cs.zone.y), cs.zone.r, cs.zone.owner ? M.teams.indexOf(cs.zone.owner) : -1, cs.zone.contested ? 1 : 0] : null, c: cs.cores.map(o => [o.id, Math.round(o.x), Math.round(o.y)]) }; },
  apply(M, w) { const cs = M.cs; if (!cs) return; w.s.forEach((v, i) => { if (M.teams[i]) cs.score.set(M.teams[i], v); }); cs.timeLeft = w.tl; cs.zone = w.z ? { x: w.z[0], y: w.z[1], r: w.z[2], owner: w.z[3] >= 0 ? M.teams[w.z[3]] : null, contested: !!w.z[4] } : null; cs.cores = w.c.map(a => ({ id: a[0], x: a[1], y: a[2] })); },

  /* ------------------------------------------------ looks: light, weather, HUD ------------------------------------------------ */
  overlay(M, g) {
    const r = M.cm, T = CM_THEMES[r.theme], IW = Game.IW, IH = Game.IH, t = M.t;
    if (T.tint && Save.data.settings.lights !== false) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = T.tint[1]; g.fillStyle = T.tint[0]; g.fillRect(0, 0, IW, IH); g.restore();
      if (T.haze) { g.save(); g.globalAlpha = T.haze[1]; g.fillStyle = T.haze[0]; g.fillRect(0, 0, IW, IH); g.restore(); }
      if (r.theme === 'neon' || r.theme === 'toxic' || r.theme === 'inferno') { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.06; g.fillStyle = T.tint[0]; g.fillRect(0, 0, IW, IH); g.restore(); } }
    if (r.theme === 'rain') { M.cs.flashT = (M.cs.flashT || rand(6, 14)) - 1 / 60; if (M.cs.flashT <= 0) { M.cs.flashT = rand(7, 16); M.cs.flash = 1; Sound.play('thump', 0.5); } if (M.cs.flash > 0) { g.fillStyle = `rgba(220,230,255,${M.cs.flash * 0.5})`; g.fillRect(0, 0, IW, IH); M.cs.flash -= 0.06; } }
    const kind = T.wx; if (!kind) return; const W = M.cs.wx, want = kind === 'fog' ? 0 : kind === 'rain' ? 140 : kind === 'stars' ? 0 : kind === 'snow' ? 110 : 60;
    while (W.length < want) W.push({ x: Math.random() * IW, y: Math.random() * IH, s: Math.random(), p: Math.random() * TAU });
    if (kind === 'fog') { for (let i = 0; i < 5; i++) { const x = ((t * 6 + i * 140) % (IW + 200)) - 100, y = (IH / 5) * i + Math.sin(t * 0.3 + i) * 20; g.globalAlpha = 0.09; g.fillStyle = '#d8d0ec'; g.beginPath(); g.ellipse(x, y, 140, 40, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; return; }
    if (kind === 'stars') return;
    const camDX = (M._pcx === undefined ? 0 : M.cx - M._pcx), camDY = (M._pcy === undefined ? 0 : M.cy - M._pcy); M._pcx = M.cx; M._pcy = M.cy;
    for (const p of W) {
      if (kind === 'snow') { p.y += (14 + p.s * 18) / 60; p.x += Math.sin(t * 0.8 + p.p) * 0.25 - 0.1; }
      else if (kind === 'rain') { p.y += (260 + p.s * 120) / 60; p.x -= 50 / 60; }
      else if (kind === 'embers' || kind === 'sparks') { p.y -= (10 + p.s * 16) / 60; p.x += Math.sin(t + p.p) * 0.3; }
      else { p.y += (5 + p.s * 6) / 60; p.x += Math.sin(t * 0.5 + p.p) * 0.2; }
      p.x -= camDX * (0.4 + p.s * 0.6); p.y -= camDY * (0.4 + p.s * 0.6);
      if (p.y > IH + 4) { p.y = -4; p.x = Math.random() * IW; } if (p.y < -6) { p.y = IH + 4; p.x = Math.random() * IW; } if (p.x < -6) p.x += IW + 10; if (p.x > IW + 6) p.x -= IW + 10;
      if (kind === 'rain') { g.strokeStyle = 'rgba(180,200,255,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 2, p.y + 6); g.stroke(); continue; }
      const col = kind === 'snow' ? '#ffffff' : kind === 'embers' ? (p.s > 0.5 ? '#ffb347' : '#ff6a2a') : kind === 'sparks' ? (p.s > 0.5 ? '#ff7ad9' : '#4af0ff') : kind === 'spores' ? '#b8ff7a' : '#9a8a8a';
      g.globalAlpha = kind === 'snow' ? 0.85 : 0.7; g.fillStyle = col; const sz = kind === 'snow' && p.s > 0.7 ? 2 : 1; g.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
    }
    g.globalAlpha = 1;
  },
  world(M, g) { // drawn in the world (under the light): zone ring and cores
    const cs = M.cs, t = M.t; if (!cs) return;
    if (cs.zone) { const z = cs.zone, col = z.contested ? '#ff4a4a' : z.owner ? (M.player && z.owner === M.player.team ? '#5aff8a' : '#ff8a4a') : '#ffd04a';
      g.save(); g.translate(-M.cx, -M.cy); g.globalAlpha = 0.16; g.fillStyle = col; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = col; g.lineWidth = 1; g.setLineDash([5, 3]); g.lineDashOffset = -t * 12; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      g.globalAlpha = 0.5; g.fillRect(Math.round(z.x) - 1, Math.round(z.y) - 40 - Math.sin(t * 3) * 3, 2, 40); g.restore(); g.globalAlpha = 1; }
    for (const o of cs.cores) { const x = o.x - M.cx, y = o.y - M.cy - 6 - Math.sin(t * 3 + o.id) * 2; if (x < -10 || y < -10 || x > Game.IW + 10 || y > Game.IH + 10) continue; drawGlow(g, x, y, 10, '#ffd04a', 0.6); g.fillStyle = '#ffd04a'; g.fillRect(Math.round(x) - 2, Math.round(y) - 3, 4, 6); g.fillStyle = '#fff6c0'; g.fillRect(Math.round(x) - 1, Math.round(y) - 2, 2, 3); }
  },
  hud(M, u, sx, sy) {
    const r = M.cm, cs = M.cs, SW = innerWidth, P = M.player; if (!cs || !P) return;
    // sits under the minimap / match info on the right, clear of the big centre banners
    if (!cs.anchorT || M.t - cs.anchorT > 1) { cs.anchorT = M.t; let bot = 34; for (const id of ['team', 'cmdhint', 'objs']) { const el = document.getElementById(id); if (el && el.offsetParent && el.offsetHeight) bot = Math.max(bot, el.getBoundingClientRect().bottom); } cs.ax = 12; cs.ay = bot + 16; }
    if (!(r.base === 'arena' && r.obj !== 'last') && !(cs.timeLeft > 0)) { u.restore && 0; return this.pointer(M, u, sx, sy); }
    const LX = cs.ax, y0 = cs.ay;
    u.save(); u.textAlign = 'left'; u.textBaseline = 'middle';
    u.font = '11px Silkscreen, monospace'; const head = r.name.toUpperCase() + (cs.timeLeft > 0 ? '  ' + Math.floor(cs.timeLeft / 60) + ':' + String(Math.floor(cs.timeLeft % 60)).padStart(2, '0') : '');
    u.fillStyle = 'rgba(0,0,0,0.5)'; const w = u.measureText(head).width + 14; u.fillRect(LX, y0 - 10, w, 20); u.fillStyle = '#ffd04a'; u.fillText(head, LX + 7, y0);
    if (r.base === 'arena' && r.obj !== 'last') {
      const st = this.standings(M).slice(0, 4); const unit = r.obj === 'kills' ? 'kills' : r.obj === 'koth' ? 'pts' : 'cores'; u.font = '11px Silkscreen, monospace';
      st.forEach(([T, v], i) => { const mine = T === P.team, nm = M.mode.size > 1 ? (mine ? 'YOUR CREW' : (T.members[0] ? T.members[0].name + "'s crew" : 'Crew')) : (mine ? 'YOU' : T.members[0] ? T.members[0].name : '?');
        const txt = `${i + 1}. ${nm.slice(0, 16)}  ${v}/${cs.target} ${unit}`; u.fillStyle = 'rgba(0,0,0,0.45)'; const ww = u.measureText(txt).width + 12; u.fillRect(LX, y0 + 13 + i * 17, ww, 15); u.fillStyle = mine ? '#5aff8a' : '#e8ecff'; u.fillText(txt, LX + 6, y0 + 21 + i * 17); });
      if (!st.some(([T]) => T === P.team)) { const txt = `You: ${cs.score.get(P.team) || 0}/${cs.target} ${unit}`; u.fillStyle = 'rgba(0,0,0,0.45)'; const ww = u.measureText(txt).width + 12; u.fillRect(LX, y0 + 13 + st.length * 17, ww, 15); u.fillStyle = '#5aff8a'; u.fillText(txt, LX + 6, y0 + 21 + st.length * 17); }
    }
    u.restore(); this.pointer(M, u, sx, sy);
  },
  pointer(M, u, sx, sy) {
    const cs = M.cs, P = M.player, SW = innerWidth; u.save(); u.textBaseline = 'middle';
    // a pointer to the objective when it's off screen
    const tgt = cs.zone || (cs.cores.length ? cs.cores.reduce((b, o) => !b || d2(o.x, o.y, P.x, P.y) < d2(b.x, b.y, P.x, P.y) ? o : b, null) : null);
    if (tgt && P.alive) { const X = sx(tgt.x), Y = sy(tgt.y), on = X > 30 && X < SW - 30 && Y > 30 && Y < innerHeight - 30; if (!on) { const a = Math.atan2(Y - innerHeight / 2, X - SW / 2), R = Math.min(SW, innerHeight) * 0.42; u.translate(SW / 2 + Math.cos(a) * R, innerHeight / 2 + Math.sin(a) * R); u.rotate(a); u.fillStyle = cs.zone ? '#ffd04a' : '#ffe28a'; u.beginPath(); u.moveTo(14, 0); u.lineTo(-6, -9); u.lineTo(-6, 9); u.closePath(); u.fill(); u.setTransform(Game.dpr, 0, 0, Game.dpr, 0, 0); }
      else if (cs.zone) { u.textAlign = 'center'; u.font = '10px Silkscreen, monospace'; u.fillStyle = cs.zone.contested ? '#ff4a4a' : '#ffd04a'; u.fillText(cs.zone.contested ? 'CONTESTED' : cs.zone.owner ? (cs.zone.owner === P.team ? 'HOLDING' : 'ENEMY HOLDS IT') : 'THE HILL', X, Y - 50); } }
    u.restore();
  }
};

/* ------------------------------------------------ hooks into the engine ------------------------------------------------ */
(function () {
  const MP = Match.prototype;
  const bMove = MP.moveChar; MP.moveChar = function (c, k, dt) { const s = this.cm && this.cm.rules.speed; return bMove.call(this, c, k, s ? dt * s : dt); };
  const bDmg = MP.damage; MP.damage = function (t, amt, src, kind, ang, knock) {
    const r = this.cm; if (r && !this.netClient) { const R = r.rules; if (t.spawnT && t.spawnT > this.t) return 0; const fromChar = src && (src.team || src.turret) && !src.isMonster;
      if (fromChar && R.insta && t.hp !== undefined && t.team) amt = 999; else { if (fromChar && R.dmgOut) amt *= R.dmgOut; if (t.team && R.dmgIn) amt *= R.dmgIn; } }
    return bDmg.call(this, t, amt, src, kind, ang, knock);
  };
  const bFire = MP.fire; MP.fire = function (c, it, pressed) { const before = it && it.mag; const out = bFire.call(this, c, it, pressed); if (this.cm && this.cm.rules.infAmmo && it && it.mag < before) it.mag = before; return out; };
  const bRollGun = MP.rollGun; MP.rollGun = function (rich, minR) { const g = bRollGun.call(this, rich, minR); if (this.cm) { const s = CustomMode.allowed(this); if (s && !s.includes(g.id)) { g.id = s[Math.floor(this.rng() * s.length)]; g.rar = this.rollRar(rich, GUNS[g.id].minR || 0); } } return g; };
  const bRar = MP.rollRar; MP.rollRar = function (rich, min) { return bRar.call(this, this.cm && this.cm.rules.loot ? rich * this.cm.rules.loot : rich, min); };
  const bElim = MP.eliminate; MP.eliminate = function (t, src, kind) {
    if (!(this.cm && this.cs && this.cs.respawn) || this.netClient) return bElim.call(this, t, src, kind);
    if (!t.alive) return; const killer = src && src !== t ? src : t.knockedBy && t.knockedBy !== t ? t.knockedBy : null;
    t.alive = false; t.knocked = false; t.state = 'dead'; t.hidden = true; this.aliveCount--; t.respAt = this.t + 3.5;
    if (killer && killer.kills !== undefined) { killer.kills++; if (this.cm.obj === 'kills' && killer.team) CustomMode.addScore(this, killer.team, 1); }
    for (const it of t.inv) if (it && it.kind === 'gun' && Math.random() < 0.5) this.dropItem(it, t.x, t.y, true); t.inv = [null, null, null, null, null];
    if (this.cm.obj === 'scav') { const lose = Math.min(2, this.cs.score.get(t.team) || 0); if (lose) { this.cs.score.set(t.team, this.cs.score.get(t.team) - lose); for (let i = 0; i < lose; i++) this.cs.cores.push({ id: this.cs.cid++, x: t.x + rand(-14, 14), y: t.y + rand(-10, 10) }); } }
    Sound.play('bigkill', this.vol(t.x, t.y)); this.shake(0.25, t.x, t.y); for (let i = 0; i < 20; i++) { const a = rand(TAU); this.spawnParticle(t.x, t.y - 8, { vx: Math.cos(a) * rand(30, 140), vy: Math.sin(a) * rand(30, 140), life: rand(0.4, 1), size: randi(1, 2), col: pick([t.look.skin.suit, '#ffffff']), grav: 60 }); }
    this.feedMsg(killer ? `${this.nameTag(killer)} <span class="fk">⌖</span> ${this.nameTag(t)}` : `${this.nameTag(t)} died`);
    if (killer && killer.isPlayer) { UI.banner('ELIMINATED', t.name, '#ff4a6a', 1.2); Sound.play('kill'); } else if (killer && killer.remote) this.tell(killer, 'banner', ['ELIMINATED', t.name, '#ff4a6a', 1.2]);
    if (t.isPlayer) UI.banner('YOU DIED', 'Back in 3 seconds…', '#ff4a6a', 2.5); else if (t.remote) this.tell(t, 'banner', ['YOU DIED', 'Back in 3 seconds…', '#ff4a6a', 2.5]);
  };
  const bDown = MP.down; MP.down = function (t, src, kind) { if (this.cm && this.cs && this.cs.respawn && !this.netClient) return this.eliminate(t, src, kind); return bDown.call(this, t, src, kind); };
  const bUpd = MP.update; MP.update = function (dt) { const out = bUpd.call(this, dt); if (this.cm && this.cs && !this.netClient && !this.attract) CustomMode.tick(this, dt); else if (this.cm && this.cs && this.netClient && this.cs.timeLeft > 0) this.cs.timeLeft -= dt; return out; };
  const bRender = MP.render; MP.render = function (g) { const out = bRender.call(this, g); if (this.cm && this.cs) { CustomMode.world(this, g); CustomMode.overlay(this, g); } return out; };
  const bUI = MP.renderUI; MP.renderUI = function (u) { const out = bUI.call(this, u); if (this.cm && this.cs && !this.attract) { const PS = Game.PS, sx = x => (x - this.cx) * PS, sy = y => (y - this.cy) * PS; CustomMode.hud(this, u, sx, sy); } return out; };
  // bots chase the objective when they aren't busy fighting, healing or reviving
  const bThink = BotAI.think; BotAI.think = function (c, M) { const out = bThink.call(this, c, M); const r = M.cm, cs = M.cs, A = c.ai; if (!r || !cs || r.base !== 'arena' || !A || c.knocked) return out;
    if (!['explore', 'idle', 'loot', 'hunt', 'regroup', 'hold', 'pod', 'obj'].includes(A.mode)) return out; const hasGun = c.inv.some(s => s && s.kind === 'gun'); if (!hasGun && A.mode === 'loot') return out;
    let goal = null; if (cs.zone) { const a = (c.id * 2.4) % TAU, rr = cs.zone.r * 0.5; goal = { x: cs.zone.x + Math.cos(a) * rr, y: cs.zone.y + Math.sin(a) * rr * 0.6 }; }
    else if (cs.cores.length) { const o = cs.cores.reduce((b, o) => !b || d2(o.x, o.y, c.x, c.y) < d2(b.x, b.y, c.x, c.y) ? o : b, null); if (o && (A.mode !== 'loot' || d2(o.x, o.y, c.x, c.y) < 260 * 260)) goal = { x: o.x, y: o.y }; }
    if (goal) { goal = M.I.nearestWalk(goal.x, goal.y) || goal; const key = 'obj:' + Math.round(goal.x / 24) + ',' + Math.round(goal.y / 24); if (key !== A.gotoKey) { A.gotoKey = key; A.path = null; A.repath = 0; } A.mode = 'obj'; A.goal = goal; }
    return out; };
  // Factions-based modes: building switched off
  const bCan = MP.facCanPlace; MP.facCanPlace = function (c, type, tx, ty) { if (FAC.NOBUILD) return 'Building is off in this mode'; return bCan.call(this, c, type, tx, ty); };
  const bPlan = FacBrain.planJob; FacBrain.planJob = function (c, M) { if (FAC.NOBUILD) { if (c.hunger < 70 && M.animals.some(a => a.alive)) { const a = this.nearest(M.animals.filter(a => a.alive && d2(a.x, a.y, c.x, c.y) < 500 * 500), c); if (a) return { type: 'hunt', a }; } const mate = c.team.members.find(m => m !== c && m.alive && (m.isPlayer || m.remote)); if (mate && d2(mate.x, mate.y, c.x, c.y) > 90 * 90) return { type: 'wander', x: mate.x + rand(-40, 40), y: mate.y + rand(-40, 40), until: M.t + 6 }; return this.gatherJob(c, M, pick(['leaves', 'wood', 'stone']), 20); } return bPlan.call(this, c, M); };
  const bObj = MP.facObjHTML; MP.facObjHTML = function () { if (!FAC.NOBUILD) return bObj.call(this); const fx = this.fx, P = this.player, row = (t, s) => `<div class="ob"><i>◻</i><span>${t}${s ? `<em>${s}</em>` : ''}</span></div>`;
    if (fx.stage === 'drop') return row('LANDING…'); if (this.crates.some(c => c.fac === P.team.id && !c.open) && !P.role) return row('OPEN YOUR SUPPLY CRATE', 'Walk to the glowing crate and hold E');
    return row(fx.nightOn ? `SURVIVE NIGHT ${fx.night}/${FAC.NIGHTS}` : `SURVIVE ${FAC.NIGHTS} NIGHTS`, fx.nightOn ? 'Stick together and keep shooting' : 'Find food and get ready — no building in this mode') + (P.hunger < 30 ? row('<b style="color:#ff8a5a">FIND FOOD</b>', 'Berry bushes, or hunt animals') : ''); };
  const bTB = FacUI.toggleBuild; FacUI.toggleBuild = function (M, force) { if (FAC.NOBUILD && force !== false) { UI.toast('Building is off in this mode', '#ff8a7a'); return; } return bTB.call(this, M, force); };
  // online: the host shares the scoreboard, zone and cores
  const bWS = Net.worldSnap; Net.worldSnap = function (m) { const w = bWS.call(this, m); if (m.cm && m.cs) w.cm = CustomMode.snap(m); return w; };
  const bAS = Net.applySnap; Net.applySnap = function (m, s) { const out = bAS.call(this, m, s); if (m.cm && s.w && s.w.cm) CustomMode.apply(m, s.w.cm); return out; };
})();
