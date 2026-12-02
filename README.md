# G1107 – Chronicle Theodolite

A mobile-first 2D illuminated medieval manuscript puzzle and resource-management game built with HTML5 Canvas, CSS3, ES6+ JavaScript, Pointer Events, Web Audio API, and LocalStorage.

## Core Mechanics

- **Parchment-Seal Theodolite Aiming**: Touch-and-drag the brass transit scope (or aiming handle) to sight straight golden laser lines across chasms, avoiding stone obstructions. Includes fine vernier buttons (`-5°`, `-0.5°`, `+0.5°`, `+5°`).
- **Straight Laser Viaduct Construction**: Aligning with an active anchor and tapping **ACTIVATE SEAL** consumes required resources and builds a permanent golden laser viaduct usable by travelling cargo carts.
- **Every 3rd Activation Conveyor Reversal**: Every 3rd successful theodolite activation automatically reverses all linked mechanical conveyors. Failed aiming attempts never count or trigger reversals.
- **Fading Marginalia Ink**: Ancient ink zones gradually fade over time; expired ink disables linked anchors until restored with **Restoration Ink**.
- **Resource Management**: Balance Golden Seals, Parchment Energy, Brass Components, Construction Materials, and Restoration Ink across 15 handcrafted folios (Levels 1–15).

## Mobile & Desktop Controls

- **Aim**: Drag the theodolite or its sight handle (or use `-5° / -0.5° / +0.5° / +5°` buttons).
- **Construct**: Tap **ACTIVATE SEAL** (or press `Space` / `Enter` on desktop).
- **Pan & Zoom**: Swipe empty parchment to pan, pinch with two fingers (or mouse wheel / `+` `-` `Fit`) to zoom.
- **Restore Ink**: Tap any fading ink zone on the parchment or tap **Restore Ink**.
- **Switch Instruments**: Tap another theodolite directly or tap **Switch Scope** (`Tab` on desktop).

## Project Structure

- `index.html` — Game structure, responsive HUD, menus, and modals
- `style.css` — Mobile-first illuminated manuscript styling & page-turn animations
- `game.js` — Main game loop, DPR canvas scaling, camera, and unified Pointer Events
- `renderer.js` — Procedural parchment texture, medieval stonework, instruments, beams, and particles
- `theodolite.js` — Theodolite instrument physics, angle clamping, and vernier assist
- `laser.js` — Raycasting, obstacle/endpoint intersection, and `LaserViaduct` construction
- `conveyor.js` — Mechanical conveyors, 3rd-activation reversal, and cargo transport physics
- `resources.js` — Five-resource inventory manager and physical cargo parcels
- `puzzle.js` — Fading marginalia ink zones, objective evaluator, and scoring breakdown
- `levels.js` — 15 progressive, verified puzzle folios
- `ui.js` — Menus, level selection grid, live HUD, settings, and modals
- `audio.js` — Procedural Web Audio API medieval sound effects and ambient harp/drone
- `save.js` — LocalStorage persistence for unlocked levels, best scores, stars, and settings

## Running Locally

Serve the directory over HTTP (required for ES modules):

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` on desktop or your local network IP on a mobile device.
