# Catch Egg or Bomb

Sky Egg Rescue now starts with one Cube Chick in a five-slot pen. Walk through the striped arch, line up the spoon with an egg ring until it turns mint (Godly rings pulse in rainbow colors), then return to an open nest. Each egg reserves one pet slot until it hatches. The small timer follows the egg. Every pet pays once a second, including duplicates. Menus pause the game. Use Save to store a checkpoint in this browser for the current site. Reloading restores the latest manual save. M opens music and individual rare egg alerts. Settings persist separately.

- WASD or arrows walk. Space jumps. Move the mouse to look. If the browser releases mouse lock, click the game to recapture it. In embedded previews that deny lock, select Play fullscreen to keep chat out of the way. Move a short distance from center to look, return to center to stop, use I/J/K/L to look with the keyboard, or press R for a free cursor. R switches between mouse capture and a visible cursor with drag look. Escape pauses or releases capture.
- 1 stows or equips the spoon without dropping its egg. Q discards your carried egg anywhere, even with the spoon stowed. E places one egg at the closest free unlocked nest within reach.
- C opens Upgrades Shop. Buy walk speed (5 upgrades), pet capacity (5–12), reach, hatch speed, luck and extra nests (1–4). Hatch speed applies to active nests. Luck weights each successive tier by another factor of 1 + 0.06 × level, then normalizes the odds.
- F opens Pets Manager to see individual earnings. Face a pet within 2.5 meters and press T to pick it up, even with an egg on your spoon. Pickup equips the pet in both hands. Press 2 to stow or equip it and 1 to switch to the spoon without losing its egg. Hold the pet at the stand by the right fence and press E to talk to Tom. Choose **Sell this animal** to sell for 30 seconds of earnings, or use T to put it back. A carried pet keeps its slot and pauses earning. G opens the Pet Index with current rarity odds, hatch durations and discovered pets. Undiscovered names and earnings stay hidden behind question marks until the first hatch.
- B opens the Bomb Index. It records actual hits, not avoided explosions, starting with this version. These counts and discovered species persist across reloads when browser storage is available. Super Bombs are 1% of bombs. Eggs already falling continue, but new eggs pause until the last Super Bomb detonates. Outside warnings, one in five egg rolls is skipped.
- Red rings mark bombs. A regular hit wipes your cash and sends you to the gate without your carried egg. A banner tracks falling Legendary, Mythic and Godly eggs until caught or landed. Evacuate the yellow floor before a Super Bomb detonates to keep your cash and highest earner.

## Developing

Use Node 22.12+ or Node 24 LTS. Run `npm ci` once and `npm run dev` to open the local Vite preview. Save changes to refresh. Gameplay code changes may reset the session. Run `npm run build` for strict type checking and a portable dist/index.html that can be opened directly. Vite's development server alone does not type-check.

## Cloud development and publishing

- On GitHub, open **Code → Codespaces → Create codespace on main** (subject to your Codespaces quota). The dev container installs dependencies and starts Vite automatically on port 5173. Open the forwarded **Sky Egg Rescue – live preview** port in the browser. Keep the port private.
- If Vite is not running after the codespace starts, run `npm exec -- vite --host 0.0.0.0 --port 5173 --strictPort` in the cloud terminal and leave it running. Open port 5173 from the Ports panel.
- Make edits in the same running codespace for immediate preview updates. After each completed iteration, run `npm run build`, commit the intended changes, push to `origin main`, and verify the remote.
- Edits saved inside the running codespace refresh the preview automatically. Remote commits made elsewhere must first be pulled into that codespace; Pages is the permanent link for published commits.
- Every push to `main` runs the TypeScript checks and production build in GitHub Actions and uploads a downloadable single-file game.
- Once GitHub Pages is enabled with **GitHub Actions** as its publishing source, the workflow deploys successful builds from public `main` to https://a1franch.github.io/test-game/. The workflow can also be run manually from the Actions tab.
- The downloaded HTML file remains a snapshot; use the hosted link for the latest deployed version.

## Modules and checks

Run npm run build for strict TypeScript and single-file production packaging. Run node tests/tycoon.mjs for the deterministic simulation. It loads the game using Vite in Node and requires no browser or live account.

- src/core provides the renderer, camera, controls and movement.
- src/meadow/config.ts defines odds, species, rates and upgrade pricing. game.ts owns the pen, cash, hatching, damage and purchases. drops.ts handles the falling items and impact tests.
- world.ts builds the arena and collision bounds. models.ts and pets.ts contain reusable geometry, materials and animation.
- src/main.ts maps the simulation to the HUD, world labels and dialogs. src/audio.ts generates music and short effects after a user gesture.
