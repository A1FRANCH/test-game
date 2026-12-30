# Sky Egg Rescue

Diego's first game. Catch eggs in the meadow, walk through the gap in the fence, and bring them to the nest. Gold rings turn mint when the spoon is lined up. Press E near the empty nest. The timer shows 5 seconds for common eggs, 10 for rare and 15 for epic. Carry the next egg while you wait.

- WASD walks. Move the mouse to look around, even when the pointer stays visible. The cursor hides while playing. No mouse button is needed to look around. Arrow keys also turn and tilt.
- Click the top Pet income counter or press F to check earnings by species, including duplicates. Clicking the meadow also toggles the panel during mouse capture. Play continues with the panel open. A pop signals a catch and chirps signal a hatch.
- Press 1 to stow or equip the spoon. Carried eggs stay safe, but catching and placing require the spoon. Each animal shows its own coins per second. Stand near the pen to hear the animals. A gold amount floats above each nearby pet when coins are credited each second. Payouts are silent.
- Escape pauses. Leaving the window also pauses the game.
- The last twelve animals stay in the pen. Press I or choose Pet Index on the menu to see your collection. Close it and select Resume to continue.
- White eggs (65%) hatch common chicks earning 1 coin/s, blue eggs (25%) hatch rare ducks earning 5 coins/s, and purple eggs (10%) hatch epic bunnies earning 15 coins/s. Every hatch adds income, including duplicates and pets beyond the twelve displayed. Coins and discoveries last for the session. Pausing stops income.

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

## Reusing the project

Start a separate repository from this source. Rename the package and title, update the lockfile with npm install, and replace src/meadow and the UI. Keep the core modules independently as needed. There are no imports from core to meadow.

- src/core/viewport.ts owns the Three.js renderer, frame timing and resize handling.
- src/core/firstPerson.ts binds a single canvas and camera for the page lifetime. Start from a user gesture. Pass pause, interaction and control-mode callbacks. Call move each active frame.
- src/main.ts connects the DOM, controls and current game. A new game can implement tick(dt) and interact(), then supply its own HUD.
- src/meadow/config.ts holds tuning values. Times are in seconds and distances in world units. The spoon and nest each hold one egg.
- src/meadow/world.ts builds scenery. src/meadow/models.ts builds held objects and animals. src/meadow/game.ts owns spawning, catching and incubation.
- Simple distance checks handle catching. Scenery is decorative, with no solid fence or building collisions. Add physics only when gameplay requires it.

The single-file build supports inline models and bundled assets. If you add large external assets later, serve the build over HTTP and revisit the single-file setting.
