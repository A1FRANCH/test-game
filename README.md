# Sky Egg Rescue

Diego's first game. Catch eggs in the meadow, walk through the gap in the fence, and bring them to the nest. Gold rings turn mint when the spoon is lined up. Press E near the nest and wait 5.5 seconds.

- WASD walks. Mouse looks around. If the pointer stays visible, hold the left mouse button and drag. Arrow keys turn and tilt in either mode.
- Escape pauses. Leaving the window also pauses the game.
- The last twelve animals stay in the pen. The hatch count lasts for the current session.

## Developing

Use Node 22.12+ or Node 24 LTS. Run `npm ci` once and `npm run dev` to open the local Vite preview. Save changes to refresh. Gameplay code changes may reset the session. Run `npm run build` for strict type checking and a portable dist/index.html that can be opened directly. Vite's development server alone does not type-check.

## Reusing the project

Start a separate repository from this source. Rename the package and title, update the lockfile with npm install, and replace src/meadow and the UI. Keep the core modules independently as needed. There are no imports from core to meadow.

- src/core/viewport.ts owns the Three.js renderer, frame timing and resize handling.
- src/core/firstPerson.ts binds a single canvas and camera for the page lifetime. Start from a user gesture. Pass pause, interaction and control-mode callbacks. Call move each active frame.
- src/main.ts connects the DOM, controls and current game. A new game can implement tick(dt) and interact(), then supply its own HUD.
- src/meadow/config.ts holds tuning values. Times are in seconds and distances in world units. The spoon layout is designed for three eggs.
- src/meadow/world.ts builds scenery. src/meadow/models.ts builds held objects and animals. src/meadow/game.ts owns spawning, catching and incubation.
- Simple distance checks handle catching. Scenery is decorative, with no solid fence or building collisions. Add physics only when gameplay requires it.

The single-file build supports inline models and bundled assets. If you add large external assets later, serve the build over HTTP and revisit the single-file setting.
