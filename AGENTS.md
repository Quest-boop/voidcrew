# Rules for working on VOIDCREW ROYALE

These apply to every AI and person editing this repo (Claude, Astra, anyone).

## What this is
A pixel-art top-down space game in plain HTML5 canvas + JavaScript. No framework, no build step while developing.
- `public/` is the game. Open `public/index.html` through a local server (`npm run dev`, or `cd public && python3 -m http.server 8080`).
- `public/js/` holds the source, loaded in the order listed in `public/index.html`. Keep that order unless you have a real reason to change it.
- `build.js` (`npm run build` or `node build.js`) makes `dist/VOIDCREW-ROYALE.html` (one self-contained file) and `dist/voidcrew-royale-crazygames.zip`. `dist/` is generated and is not committed.
- `server/` is the Cloudflare party Worker. `test/` has Playwright checks (they expect Chrome at `/usr/bin/google-chrome`; change the paths for your machine).
- The README explains every game mode and which file each one lives in.

## Never break the game
- Change only what the task needs. Don't rewrite or reformat files you aren't working on.
- Edit the files in `public/`, never a built HTML file.
- Before calling anything done, run the game in a browser and check the console for errors. Verify; don't assume.

## Every change must work with both control types
- **Touch** (phones, landscape and portrait) — the floating sticks and the buttons in `#touch`.
- **Keyboard + mouse / trackpad** (PC).
Switching between them mid-game must show the right controls (`Input.usingTouch` in `core.js`).

## Online play must keep working
- The host runs the match; clients get snapshots and events (`net.js`, `party.js`).
- If you change anything the host sends (snapshot fields, events, map generation, a mode's rules), bump `NET_VER` in `party.js` so old and new versions don't join the same match.
- Test solo **and** online (host + client) when touching game logic. `?net=local` runs two tabs against each other.

## Performance
- It has to run on cheap phones. Don't add per-frame work over the whole map; draw and update only what's on screen, and keep pathfinding within the per-frame budget.

## Secrets and publishing
- Never commit API keys, tokens or passwords. The Cloudflare TURN key lives only in the Cloudflare Worker's settings.
- Don't publish, accept agreements or spend money on the owner's behalf. Ask the owner first.

## Working at the same time
- Work on your own branch and open a pull request. Don't push straight to `main`.
- Keep pull requests small and focused, so two AIs don't edit the same file at once. Say in the PR which files you touched.
- Pull `main` before you start, and again before you open the PR.

## Where the game is published
- CrazyGames: upload `dist/voidcrew-royale-crazygames.zip` (or the single HTML file) via "Submit new version".
- Friends at school play the single HTML file `dist/VOIDCREW-ROYALE.html`.
