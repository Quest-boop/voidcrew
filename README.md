# VOIDCREW ROYALE

A top-down pixel-art battle royale on an alien island. Jump out of the dropship, loot guns and attachments, survive the closing Void, and be the last crew standing.

- **Modes:** Solos, Duos, Trios, Quads (offline, with bots filling every slot). Casual or Ranked.
- **Engine:** plain HTML5 Canvas + JavaScript. No build step, no dependencies.
- **CrazyGames SDK v3:** built in. **Cloudflare:** ready for the website and for online parties later.

## Project layout

```
public/                 <- the game website (this is what you deploy)
  index.html            page, menus, HUD, CrazyGames SDK tag
  style.css             all interface styling
  media/menu-bg.mp4     menu background video (recorded from real gameplay)
  _headers              Cloudflare caching/security headers
  js/core.js            utilities, synthesized sound + music, input, CrazyGames SDK wrapper
  js/data.js            guns, rarities, attachments, items, cosmetics (shop), ranks, bot personas, save data
  js/art.js, art2.js    procedural pixel art: astronauts with skins, aliens-era props, loot, dropship
  js/island.js          the island generator: 11 named locations, roads, rivers, ridges, buildings, A* pathfinding
  js/paint.js           turns the island into pixel-art tiles, water/lava animation, minimap
  js/royale.js          the match: drop, loot, combat, storm, knock/revive, reboot cards and stations
  js/bots.js            bot brains (Noob, Casual, Stealthy, Sniper, Sweat personalities)
  js/render.js          renderer: row-sorted 3/4 view, dynamic lighting, bloom, storm, sky layer
  js/party.js           parties + invite links, ready to connect to the Cloudflare party server
  js/menu.js            sidebar menu, play flow, item shop, locker, career/ranks, settings, results, touch controls
  js/roadworld.js       A Long Road: the 11,800-tile strip of road (forks, stations, biomes, Grandma's), painted in chunks
  js/roadtruck.js       A Long Road: the truck (driving, seats, sprite-stacked model, engine sound)
  js/roadmobs.js        A Long Road: the 7 road monsters and HE
  js/roadart.js         A Long Road: roadside props, the TV message, Grandma, the menu card
  js/road.js            A Long Road: the mode itself (story beats, workshop, map, checkpoints, HUD, online sync)
  js/heistworld.js      Dropship Heist: the four decks of the DSV-9 Cerberus (maze of halls and little rooms, the vault)
  js/heistboss.js       Dropship Heist: ship guards (sentry, drone, enforcer, turret) and the Vault Wyrm boss
  js/heistspace.js      Dropship Heist: outside — the dropship's hull, the shuttle, debris, patrol drones, docking
  js/heistart.js        Dropship Heist: ship props, the vaultcore, the menu card
  js/heist.js           Dropship Heist: the mode itself (cutscenes, vote, decks, lifts, boss beats, escape, HUD, online sync)
  js/roadfix.js         A Long Road: breakdowns (spare parts to find), getting out of the truck at speed
  js/mobart.js          Every road and heist creature redrawn with springs, ropes and planted feet (secondary motion)
server/                 <- the online party server (Cloudflare Worker + Durable Object), for later
  party-worker.js
  wrangler.jsonc
wrangler.jsonc          Cloudflare config for the website
build.js                makes the CrazyGames upload zip
```

## Deploy the game to Cloudflare

**Easiest (no tools):**
1. Log in at dash.cloudflare.com and open **Workers & Pages**.
2. Select **Create application**, then **Get started** next to "Drag and drop your files".
3. Name the project (e.g. `voidcrew-royale`), drag in the **`public`** folder, and select **Deploy site**.
4. You get a link like `voidcrew-royale.pages.dev`. To update later: open the project → **Create a new deployment** → upload `public` again.

**Auto-deploy from GitHub:** push this folder to a GitHub repo → Workers & Pages → Create application → Pages → **Import an existing Git repository** → leave the build command empty, set the output directory to `public` → **Save and Deploy**.

**Command line:** `npx wrangler login`, then `npm run deploy`.

## Turning on online parties later (Cloudflare)

Everything for parties is already wired; it just needs the server switched on:
1. `npx wrangler login`, then `npm run deploy:party`. This deploys `server/` as a Worker called `voidcrew-party` with a Durable Object that holds each party (up to 4 people, first person is leader, leader picks the mode and starts).
2. Copy the Worker address it prints (like `voidcrew-party.yourname.workers.dev`).
3. In `public/js/party.js`, set `PARTY_SERVER = 'wss://voidcrew-party.yourname.workers.dev'`, then redeploy the website.
4. Invite links (CrazyGames invite links on CrazyGames, `?party=CODE` links elsewhere) now put friends in the same party.

What's left after that for full online matches is the match netcode itself (players' positions and shots synced in real time). The party server is where that would plug in. Durable Objects can run the match too.

## CrazyGames

The SDK wrapper is `CG` in `js/core.js`; the game runs normally without it.

| SDK feature | Where |
|---|---|
| `init`, `loadingStart/Stop` | boot |
| `gameplayStart/Stop` | match start/end, pause/resume |
| `happytime()` | winning a match |
| `ad.requestAd('midgame')` | returning to the lobby after a match |
| `ad.requestAd('rewarded')` | "Double Star Shards" on the results screen |
| `data.setItem/getItem` | saves (falls back to localStorage) |
| `game.inviteLink / getInviteParam / showInviteButton` | party invites (`js/party.js`) |
| `game.settings.muteAudio` | respected; audio is muted during ads |

Run `node build.js` and upload `dist/voidcrew-royale-crazygames.zip`.

## Game modes

PLAY opens the game mode screen. **A Long Road** is the big card at the top (the main story mode); the others sit underneath.

- **Factions** (`js/facworld.js`, `fac.js`, `facai.js`, `facart.js`, `facui.js`): a penal ship drops you on a big wild planet ("This is for your crime scum!") and drops a supply crate. Open it for a role and a kit:
  - **Builder** carries twice as much and builds/repairs 2× faster; **Gatherer** harvests faster and gets more per hit; **Hunter** does more damage to monsters and animals; **Medic** heals nearby faction mates and crafts meds for half; **Guardian** takes less damage and speeds up turrets near them.
  - Chop trees for wood, mine rocks for stone, pick bushes for leaves (and berries); caves have glowing ore (metal) — and monsters even in the day.
  - Build a **Manufacture Table**, craft a **Colony Claim** (25 wood, 20 stone, 15 leaves), plant your flag on unowned land. Then walls, gates, spike traps, torches, campfires, beds, storage, berry patches; upgrade the flag for stone walls, iron gates, sentry turrets, floodlights (level 2) and mortars (level 3). You can also build defences without a colony.
  - Days are calm. At dusk you get a warning; at night waves of monsters come for anyone outside walls and bash at bases. Survive 5 nights (the last is a blood moon). Score = nights, colony level, buildings and members.
  - Your party lands together as one faction. Anyone else can be recruited: walk up and hold E to invite them. Up to 16 convicts; NPCs fill the rest, start alone, gather, craft, claim land, build planned fortresses (ring of walls with gates, turrets at the corners, spikes outside the gates), recruit each other and defend at night.
  - If your flag falls, your claim is given back so you can replant it.
- **Player-made modes** (`js/custom.js`): the purple bar at the top of the mode screen. Players describe a mode in their own words ("zombie horde in a blizzard, shotguns only, 3 nights") and the built-in Mode Designer AI builds it. It runs on the player's device: no AI service, no key, no cost.
  - It works by scoring preset "tools" against the description (typos and "no …" are understood): World (island battle, monster horde, colony builder, hunted in the dark, stealth sector, road trip, ship heist), Goal (last crew standing, kill race, king of the hill, core hunt), Theme (sunset, night, blood moon, blizzard, toxic, inferno, thunderstorm, neon, void — with tinted light and weather), Weapons (one type or a mix), Rules (fast/slow, one-shot kills, tough players, double damage, regen, infinite ammo, rich/scarce loot, storm off/fast, no building, huge/small waves, endless night), Monsters, Bots, Difficulty, Teams. It also reads numbers like "first to 20 kills", "10 minutes", "3 nights", "12 bots" and a name ("called …").
  - It shows each tool it used and why, names the mode, and says which words it had no preset for. INSTALL keeps it (up to 24), SHARE gives a code (`VC-…`) friends can paste in to add it. Codes are plain data and are checked before use.
  - Custom modes work solo and with a party (the host sends the recipe to everyone).
  - Adding a preset: add an option to `CM_TOOLS` with keywords, then make it do something in `CustomMode.pre/post/tick` or the hooks at the bottom of the file.
- **Battle Royale**: pick Solos, Duos, Trios or Quads (Casual or Ranked). Bots fill the lobby.
- **Survive the Night** (`js/night.js`): a bigger, pitch-black island, 28 astronauts, a light on every gun (**F** toggles it, LIGHT button on touch). 30 seconds in, a meteor crashes onto a random spot, shakes the whole map and releases the monster. For now the monster is always the Fleshweaver (Carrion-inspired); the other four from the design doc can be added as new classes next to it.
  - It hears loud gunfire and explosions from far away, suppressed shots only nearby, and sprinting, reloading and healing close up. It sees flashlights pointed at it and swept across open ground, and it tracks wounded players.
  - It slithers through walls and water, lunges, grabs players with a tendril and drags them into the dark (shoot the tendril to break free), and eats knocked players to grow bigger.
  - Shoot it enough (a bar shows how close it is) and it shatters into crawling chunks for 25 seconds, then reforms somewhere dark. It drops a rare attachment when it shatters.
  - New loot: Signal Flares (light a wide area and drive it away) and Noise Decoys (lure it somewhere else).
  - In the last circles it becomes enraged. The last crew alive wins.

- **Dead Sector** (`js/sector.js`): solo or co-op (Solo/Duo/Trio/Squad, bots fill your crew) stealth horror in a ruined colony city with no rival squads. The Fleshweaver patrols the streets and travels through the vents. It ambushes by bursting out of floor grates, dropping from the ceiling, slithering under jammed doors or waiting around blind corners, and rattling vents warn you just before it does. Four objectives call extraction:
  1. Restore power: read the breaker panel for the cable order, then reroute the 4 junctions in that order. A wrong cable makes a loud spark and resets them.
  2. Send the rescue ping: hold the comms terminal while it decrypts. It's loud. Needs power.
  3. Find the keycards (they beep, and there's a signal meter), then open the transit gate with your whole crew present. Needs power.
  4. Seal the fuel leak: hold the valve. It's noisy, so throw flares, which lure the monster away in this mode.
  Then the dropship lands on the pad; get every living crewmate onto it to escape.

- **A Long Road** (`js/road*.js`): solo or co-op story mode (up to 4, no bots). Grandma Gene's holo-message plays on the TV: *"Honey, come home for Christmas this year!"* Then:
  1. **Patch up the car to leave:** carry the 4 glowing wheels in the garage to the truck and bolt them on.
  2. **Drive to Grandma Gene's house:** about 17 minutes for a speedrun (14 of them flat-out driving), through Hollow Pines, the Rustbelt Flats, Frostwood (with a frozen lake), the Neon Necropolis and Silverpeak Pass (with a tunnel).
  - Seats: the **driver** drives. The **navigator** rides shotgun with the map and calls LEFT / STRAIGHT / RIGHT / STOP / TURN AROUND to the driver; the road forks six times and the wrong branch ends at a collapsed bridge. Up to two people ride in the **back**, shoot, and use the **workshop**. Alone, you can read the map while driving.
  - Workshop: salvage wrecks, scrap heaps and dumpsters, open crates, and collect what monsters drop for scrap, wire and chems (a shared crew stash). Build flares, ammo, patches, pipe bombs, a pipe pistol, SMG, shotgun, rail rifle, arc lance, truck repairs and spike plating.
  - The truck runs on energy: stop at **Volt-N-Go** stations and hold E at a pump. Stopping draws monsters out of the dark.
  - Monsters: **Fleshlings** (mini carrion that latch onto you or the truck), **Bloated** (big zombies that smash and stop the truck), **Handless runners** (they sway, crouch shaking for 5 seconds, then sprint screaming and launch you into the air, even out of the truck bed), the **Lantern Widow** (a street lamp that isn't), **Rustjaw** scrap-hounds (they chase the truck and shred tyres), the **Wailer** (its scream makes you dizzy and calls the others), and the **Gravemaw** (it swims under the snow and erupts beneath you).
  - **HE:** every 8 minutes of driving, a 10-second "He's coming..." countdown starts. When it ends, a giant antlered thing tangled in Christmas lights lands behind the truck. He runs just under the truck's top speed, so get in and floor it. Shooting him slows him a little. He gives up once you're far enough ahead, after about 80 seconds, or when you reach Grandma's valley.
  - If the whole crew goes down, you continue from the last checkpoint (energy stations and the end of each fork).
  - Out of energy, the truck limps on at half speed. If its health hits zero it **breaks down**, rolls to a stop, and three glowing spare parts land in the scrub nearby: carry each one to the front of the truck to fit it.
  - Press E once to get out at low speed; at high speed press E twice to bail out (you tumble).
  - 15 forks now (each with a dead end) and a much more winding road.
- **Dropship Heist** (`js/heist*.js`): solo or co-op (up to 4, no bots).
  1. **Intro:** quick flash cuts over the dropship while green text types *"This is the dropship."* Black bars say *"Vote next:"* with everyone's name; each player votes with SPACE (or the VOTE NEXT button on phones). Then the camera pulls back over the whole ship, *STEAL THE VAULTCORE* slams in, and the vaultcore is shown.
  2. **Flight (~40 s):** one player takes the pilot seat (E / USE) and flies the shuttle through a debris field to the dropship; the others shoot debris. Patrol drones sweep searchlights — get caught and they open fire. Dock **slowly** at an airlock with **no one inside** (dark windows, green light). Manned airlocks push you away.
  3. **Four decks** (Hangar, Crew, Engineering, Vault), each a different level of narrow halls and little rooms with sliding doors, crates, weapon racks and guards. Every lift needs the whole crew on it.
  4. **The vault:** override the vault door, then hold E on the pedestal. At about 60% the Vault Wyrm bursts out of the vent — black bars, the camera snaps to it, **KILL IT!!!**
  5. **Boss (~80 s with perfect play):** phase 1 — armored; bait its charge into a pillar to stun it and crack the armor, then shoot the three glowing sacs. Phase 2 — it hides in the vents and lunges out of rattling ones; hold E on the 3 vent consoles to seal them and flush it out. Phase 3 — enraged, faster, triple acid spits; finish it.
  6. **Escape:** grab the core (whoever carries it can't shoot and drops it when downed), take the express lift up to the hangar deck through alarms and reinforcements, and get everyone into your airlock to undock.
  - If the whole crew goes down you restart from the last lift (or the start of the boss fight).
  - Ammo: you start with plenty, guards always drop ammo, and **ammo caches** (cyan on the minimap) by every lift and in the vault refill you every 22 s. Lifts and respawns top you up.
  - Doors fill the whole hall and stay shut until someone walks up; guards can't shoot through them. Airlocks and arrival lifts are **safe zones**.
  - The vault door slams shut when the wyrm comes out; anyone outside is pulled in to a crewmate. It opens again once the wyrm is dead.

## Playing online with friends

Online works the same way as Stickman Royale: there's no game server.
- Players find each other through the free PeerJS service and connect directly (WebRTC).
- When a school or phone network blocks a direct connection, the game uses your Cloudflare relay Worker (`stickman-turn`, set in `js/party.js` as `CF_TURN_URL`). It has backup relays if that one doesn't answer.

**How to play together**
1. Send everyone `dist/VOIDCREW-ROYALE.html` (one file with everything inside). It also works on CrazyGames or your own site.
2. The main menu shows "Online + N others". Click **+ START PARTY** to see who's online, change your name, and press **INVITE** next to your friends.
3. Your friends get a popup and press **JOIN**.
4. The party leader presses PLAY and picks any mode. The match fills the empty slots with bots.
   - Battle Royale and Survive the Night: friends go on the leader's team first, as many as fit.
   - Dead Sector: the whole party is one crew (up to 4).
   - A Long Road: the whole party rides one truck (up to 4, no bots).
   - Dropship Heist: the whole party flies one shuttle (up to 4, no bots).

The leader's device runs the match, so the leader should have the best connection. If the leader leaves, the match ends. If a friend leaves, a bot takes over their astronaut.

The relay Worker only answers the sites in its `ALLOWED` list (CrazyGames, downloaded files (`null`), `voidcrew-royale.pages.dev`, itch.io). If you host somewhere else, add that address to the list.

Testing: open the game with `?net=local` in several tabs of one browser to play against yourself without the internet.

## Squad orders (Duos, Trios, Quads)

Press **T** (or the **SQUAD** button on mobile) to open the orders menu, then pick with a number or a tap:

1. **Follow me**: teammates stay right next to you.
2. **Stay close (default)**: teammates loot, explore and fight on their own but keep within about 11 tiles of you, and regroup if you move away.
3. **Hold this spot**: they guard where they're standing.
4. **Loot on your own**: no leash; they play like solo players.
5. **Attack my target**: they hunt the enemy nearest your crosshair for 25 seconds.
6. **Need heals!**: the nearest teammate drops you half a stack of heals.
7. **Need ammo!**: the nearest teammate drops you half their ammo for the gun you're holding.

Teammates answer in speech bubbles and call out enemies they spot.

## Controls

**PC:** T squad orders · WASD move · mouse aim · left click fire/use · right click aim down sights · Shift sprint · E interact (pick up, open, revive, reboot) · R reload · 1–5 / wheel / Q switch · H heal · G grenade · M map · Esc pause · Space jump from the dropship.

**A Long Road (PC):** driver W/S gas & brake, A/D steer, Space handbrake, H honk · navigator M map, 1–5 call directions · back seat C workshop · E gets in or out (when the truck is slow).

**A Long Road (mobile):** as the driver, point the left stick the way you want to go (pull back to reverse), BRAKE to stop. MAP opens the map; the navigator taps the direction buttons under it. In the back, use CRAFT for the workshop. USE gets in or out.

**Mobile:** touch anywhere on the left side to move (the stick appears under your thumb and follows it), touch the right side to aim — drag past the edge to fire, or quick-tap to snap a shot at the nearest enemy; buttons for Jump, Use, Aim, Reload, Heal, Grenade, Squad; tap hotbar slots to switch, tap the minimap for the full map.

**Everywhere:** Space (DASH on phones) dashes — a short thruster burst with a ~1 s cooldown. Settings are in the pause menu during a match.

**Factions (PC):** B opens the build menu, click to place, right-click or Esc to stop · hold E on trees, rocks, bushes, blueprints (to build them), the table, the flag and storage · Y / N answer an invite.

**Factions (mobile):** BUILD opens the build menu; aim with the right stick, tap PLACE · hold USE to gather, build and open the table, flag or storage.

**Dropship Heist (PC):** vote SPACE · pilot E to take the controls, W thrust, A/D turn, S or Space brake · gunners aim and shoot with the mouse · inside the ship it plays like the other modes (hold E for consoles, lifts and the core).

**Dropship Heist (mobile):** tap VOTE NEXT · tap USE to pilot, point the left stick where to fly, BRAKE to slow down · gunners shoot with the right stick.
