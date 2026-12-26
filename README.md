<p align="center"><a href="https://galasulin.github.io/galstrike/"><img src="docs/showcase/hero.png" alt="GalStrike, an open-world 3D web-swinging game running in the browser" width="100%"></a></p>

<div align="center">

# GalStrike

**An open-world 3D web-swinging game that runs in a browser tab, built on Three.js and WebGL2.**

🇬🇧 [English](README.md) · 🇮🇱 [עברית](README.he.md)

<a href="https://galasulin.github.io/galstrike/"><img src="https://img.shields.io/badge/▶%20PLAY%20NOW-live%20in%20the%20browser-e3262f?style=for-the-badge" alt="Play now"/></a>

![Three.js](https://img.shields.io/badge/Three.js-r186-000000?style=flat-square&logo=threedotjs&logoColor=white)
![WebGL2](https://img.shields.io/badge/WebGL2-990000?style=flat-square&logo=webgl&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![AI agents](https://img.shields.io/badge/Built%20with-AI%20coding%20agents-D97757?style=flat-square)
![Deploy](https://img.shields.io/github/actions/workflow/status/galasulin/galstrike/pages.yml?style=flat-square&label=GitHub%20Pages)

[**Live demo**](https://galasulin.github.io/galstrike/) · [Screens](#screens) · [Architecture](#architecture) · [Tech](#technical-parameters)

<img src="docs/screenshots/swing.webp" alt="Web-swinging down a Manhattan avenue in the GalStrike suit (real-time capture)" width="100%"/>
<sub>Real-time gameplay capture · GalStrike suit</sub>

</div>

---

## At a glance

| | |
|---|---|
| **Type** | Real-time 3D action game, open world, runs in the browser |
| **Status** | Live on GitHub Pages, deployed on every push to `main` |
| **Stack** | JavaScript (ES modules) · Three.js r186 · WebGL2 · N8AO · Vite 8 |
| **My role** | Product owner and director; code written with AI coding agents under my direction |
| **Live demo** | [galasulin.github.io/galstrike](https://galasulin.github.io/galstrike/) |
| **Languages** | English and Hebrew (full RTL interface) |

## Screens

<table>
  <tr>
    <td width="33%"><a href="public/assets/loading/01.webp"><img src="public/assets/loading/01.webp" width="100%"></a><br><sub><b>Midtown</b> · golden hour</sub></td>
    <td width="33%"><a href="docs/screenshots/galstrike-rooftop-night.jpg"><img src="docs/screenshots/galstrike-rooftop-night.jpg" width="100%"></a><br><sub><b>Rooftop at night</b> · GalStrike suit, in-game capture</sub></td>
    <td width="33%"><a href="docs/screenshots/gameplay-street.jpg"><img src="docs/screenshots/gameplay-street.jpg" width="100%"></a><br><sub><b>Street level</b> · live traffic and crowds</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="public/assets/loading/02.webp"><img src="public/assets/loading/02.webp" width="100%"></a><br><sub><b>Times Square</b> · night, LED screens</sub></td>
    <td width="33%"><a href="public/assets/loading/03.webp"><img src="public/assets/loading/03.webp" width="100%"></a><br><sub><b>Brooklyn Bridge</b> · sunrise</sub></td>
    <td width="33%"><a href="public/assets/loading/04.webp"><img src="public/assets/loading/04.webp" width="100%"></a><br><sub><b>Central Park</b> · morning</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="public/assets/loading/05.webp"><img src="public/assets/loading/05.webp" width="100%"></a><br><sub><b>Midtown</b> · noon</sub></td>
    <td width="33%"><a href="public/assets/loading/06.webp"><img src="public/assets/loading/06.webp" width="100%"></a><br><sub><b>East River</b> · dusk</sub></td>
    <td width="33%"><a href="docs/screenshots/galstrike-rooftop.jpg"><img src="docs/screenshots/galstrike-rooftop.jpg" width="100%"></a><br><sub><b>Midtown rooftop</b> · day, GalStrike suit</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="docs/screenshots/galstrike-street.jpg"><img src="docs/screenshots/galstrike-street.jpg" width="100%"></a><br><sub><b>Avenue crossing</b> · buses, trucks, shop fronts</sub></td>
    <td width="33%" colspan="2"><a href="docs/screenshots/suits-lineup.jpg"><img src="docs/screenshots/suits-lineup.jpg" width="100%"></a><br><sub><b>Suit line-up</b> · 8 of the 10 suits, in-game captures</sub></td>
  </tr>
</table>

## What it is

GalStrike is a real-time 3D action game in the browser. You traverse a Manhattan-style island that is generated on your machine at load time: thousands of buildings, dressed rooftops, parks, Times Square, bridges, traffic and crowds. On top of the traversal sits an open-world layer (research towers, districts, fast travel, collectibles, XP, a skill tree), a melee combat system, 8 story missions and 21 achievements.

There is no install and no plugin. The project is also a demonstration of agentic AI development: the code was written by **AI coding agents** under human direction, on a large, performance-critical codebase of about 53,500 lines.

> [!TIP]
> **Best experience:** desktop Chrome or Edge with a dedicated GPU. On a laptop with two GPUs, set Chrome to the high-performance GPU (NVIDIA Control Panel → *Manage 3D settings* → *Program Settings* → Chrome → *High-performance NVIDIA processor*). The first load takes about a minute: the city is generated on your machine.

## Key capabilities

**Traversal**
- Physics-based web-swinging with release-and-launch, chained swings and momentum carried between them.
- Wall-running, perching and parkour: stick to any facade, run up it, hop off it into a swing.
- Web-zip and point-launch to highlighted anchor points, plus air web-dash, quick web boost and head-first dives.
- Web tightrope (walk a strand between two perches) and web slingshot.
- A custom animation system (skeleton, gait, clips and pose layers) drives a fully rigged character.

**A procedural city**
- A Manhattan-style island with an authored street grid: Broadway, Greenwich Village, the Financial District, Central Park and Harlem.
- Thousands of buildings with facades, dressed rooftops (water towers, HVAC, gardens, antennas), shop fronts, awnings and signage.
- Landmarks: Times Square with LED screens and billboards, Grand Central, bridges, and a waterfront with far shores.
- Living streets: traffic with junction logic, pedestrian crowds and pigeons.

**Open-world gameplay**
- 9 districts, each with a research tower to activate. Activating one reveals the district on the map and unlocks its subway station for fast travel.
- Street crimes (muggings, bank alarms, car chases) spawn around the player.
- Melee combat against three enemy types (melee, gunman, brute), with combos, dodges, web attacks, throws and finishers.
- Progression: XP, levels, a skill tree, collectibles (backpacks), landmarks and a photo mode with filters and stickers.
- Saved progress in the browser, a full pause menu (map, suits, skills, collectibles, settings) and a developer menu (`~`).

**Story missions, achievements and records**
- 8 story missions against the *Static Crew*, a gang jamming the city's research towers, across Midtown, Hell's Kitchen, Chinatown, the Upper East Side, the Financial District and Harlem.
- Objective types: reach a landmark, activate or sync a tower, stop crimes, defeat enemies, recover backpacks, photograph a landmark, and timed races through glowing rings above the avenues.
- Scoring: objective points, time bonus, no-damage bonus and style points (combo and air time), then an S / A / B / C rank. Best score, rank and time are saved per mission; a live HUD shows timer, points and the current objective.
- 21 achievements (two hidden) with a gold unlock toast, a sound and an XP reward.
- Records: longest air time, top speed, best combo, best race times, distance swung, crimes stopped, enemies defeated and play time.

**Suits**
- 10 suits recoloured live by a GPU shader: no extra textures, and switching never recompiles.
- New emblems (lightning bolt, five-point star, Star of David, arc reactor) are signed-distance-field shapes drawn by the shader on the body, so they stay sharp at any resolution. Full list in [Suits](#suits).

**Rendering**
- Custom post-processing pipeline: cascaded shadow maps (up to 5 cascades), SSAO, screen-space GI, screen-space reflections, bloom, TAA, depth of field, motion blur and light shafts.
- Time-of-day presets (morning, sunrise, day, sunset, dusk, night, overcast) plus rain, with wet streets and puddles.
- Procedural sky and clouds, aerial-perspective fog out to the horizon, and facade glass that mirrors the player, cars and pedestrians.
- Night city: thousands of real local lights (street lamps, cars, shop windows), neon signs, light spilling from billboards and screens, and the city's light on the hero's suit.

**Platform and performance**
- Auto quality: on load the game reads the GPU name and the memory the browser reports. A computer with a strong GPU and 8 GB or more gets the full version, other computers get Lite mode, and phones always get the phone tier. Where the browser does not report memory (Firefox, Safari), the GPU name alone decides. It re-checks on every load until a preset is chosen by hand.
- Dynamic resolution: if frames stay slow for 2 seconds, internal resolution drops in 10% steps (down to 55%) and climbs back when there is headroom.
- Shader warm-up: every program the game can draw is queued before the first frame, so materials do not stall the game the first time they come into view.
- Smooth mouse look: raw, unaccelerated input (`unadjustedMovement`) plus a filter for the spurious pointer-lock spikes Chrome sometimes sends on Windows, and a *Smooth Camera* setting (off / low / medium / high) that eases the look.
- Lean first load: city textures are WebP (colour maps q90, normal and data maps lossless), about 81 MB per first visit instead of 102 MB. The loading screen shows live download progress, offers a reload after a long stall, and recovers on its own when a cached page points at files from an older deploy.
- GPUs with 16 fragment texture units (Chrome / Edge on Windows through ANGLE D3D11, Apple Metal) start the night-lighting shaders on the variant that fits, instead of failing the link and recompiling (shader stage 27 s → 18 s on an RTX 4060 laptop).
- Gamepad support (Xbox / PlayStation standard mapping), including D-pad interact.
- Touch and tablets: on-screen controls switch on with the first touch (floating joystick, drag-to-look, Swing, Jump, Zip, Boost, Dive and Parkour buttons, a context Use button near towers, a separate combat set). Pinch-zoom and scrolling are blocked, safe areas are respected, and the start screen works in both orientations, and a phone held upright gets a *rotate your device* hint once play starts. Desktop is untouched.
- Lite mode, on by default on tablets and on computers without a strong GPU: textures capped at 1024 px, render resolution capped at 1x instead of 1.5x, the Low preset and 40% lower crowd and traffic density. The city, missions and collision stay the same. Every phone gets a lighter tier of its own: smaller textures, no small wall and roof details, and fewer people and cars. Change it under Settings → Graphics.
- Offline cache: after the first full load the game starts with no connection. In a local test the first visit transferred 87 MB and the second one no game files at all, with loading down from 45 s to 27 s. After a deploy only the files that changed are downloaded again.

**Language, sound and setup**
- A complete Hebrew interface with right-to-left layout and bundled Hebrew fonts (Secular One for headings, Heebo for text). Switch live with the EN / עב toggle on the start screen or in Settings. Hebrew is picked automatically for Hebrew-language browsers; `?lang=he` / `?lang=en` forces a language.
- An original score: ambient day and night beds plus orchestral swing, hero and combat themes that follow the action, footsteps synced to the animated feet, and positional sirens and alarms.
- A start screen with a slow cinematic orbit around the hero, a sound panel (master, music and effects sliders, mute; <kbd>N</kbd> mutes in game) and a time and weather picker: day, morning, sunset, dusk, night or rain.

## Architecture

![Architecture](docs/showcase/architecture.png)

`src/main.js` creates the WebGL2 renderer, scene and camera, then wires five module groups through small contracts written at the top of the file. `world/` builds the city procedurally at load and exposes `raycast` and `groundHeight` queries backed by a collision grid that mirrors the rendered geometry. `player/` runs the traversal state machine at 120 Hz substeps and feeds the animation layer. `render/` owns lighting, cascaded shadows, sky and the post-processing chain. `game/systems/` and `game/combat/` load lazily after the first frames and plug into the loop through `ctx.systems`; `ui/` draws the HUD, menus and touch controls on top.

### Flow

```mermaid
flowchart LR
  subgraph Boot
    HTML[index.html<br/>loading screen] --> MAIN[src/main.js]
  end
  MAIN --> WORLD[world/<br/>procedural city · traffic · crowds]
  MAIN --> PLAYER[player/<br/>traversal · animation · webs]
  MAIN --> RENDER[render/<br/>pipeline · shadows · sky · lighting]
  MAIN --> SYS[game/systems/<br/>towers · crimes · suits · save · audio]
  MAIN --> COMBAT[game/combat/<br/>enemies · moves · FX]
  SYS --> UI[ui/<br/>HUD · pause menu · start screen]
  MAIN -. each frame .-> LOOP((player → world → lighting<br/>→ HUD → systems → render))
```

**Frame pipeline** (from `src/render/pipeline.js`): scene (HDR, jittered) → sky (½ res) → AO (N8AO) → composite (sky + aerial perspective) → TAA → depth of field → motion blur → bloom → final (chromatic aberration, sharpen, ACES, grade, vignette, dither) → screen.

| Module | Files | Lines | What it does |
|---|---:|---:|---|
| `src/world/` | 52 | 32,057 | City layout, buildings, facades, rooftops, Times Square, parks, bridges, waterfront, signage, collision, traffic and crowds |
| `src/player/` | 21 | 8,611 | Traversal state machine, rope physics, web visuals, camera, input, animation rig and gait |
| `src/game/` | 29 | 6,763 | Open-world systems (towers, crimes, missions, achievements, suits, progression, save, audio, photo mode) and combat |
| `src/ui/` | 20 | 4,011 | HUD, minimap, pause-menu pages, start screen, i18n, touch controls |
| `src/render/` | 14 | 4,875 | Post-processing pipeline, cascaded shadows, sky and clouds, time of day, quality presets, shader warm-up |
| `src/` (root) | 3 | 491 | `main.js` (renderer, loop, dynamic resolution), `shots.js` (deterministic capture poses) and `sw.template.js` (offline cache) |

## Technical parameters

| Parameter | Value |
|---|---|
| Source | 139 files in `src/` (137 JavaScript ES modules, 2 CSS), 56,808 lines |
| Runtime dependencies | `three` ^0.186.0, `n8ao` ^2.0.1, `@fontsource/secular-one`, `@fontsource-variable/heebo` |
| Build | Vite ^8.3.0, `build.target: esnext`; base path `/galstrike/` when `GH_PAGES=1` |
| Node.js (local build) | 20.19+ or 22.12+; CI builds on Node 22 |
| Graphics API | WebGL2, reversed depth buffer, camera far plane 150 km, pixel ratio capped at 1.5 (1 in Lite mode) |
| World size | Island about 6.8 km × 1.45 km, axes in metres |
| Traversal physics | 120 Hz substeps, gravity 24 m/s², speed cap 45 m/s; tightrope length 6 to 120 m, max incline 30° |
| Collision | Box, cylinder/frustum, ramp and height-field primitives in a uniform XZ grid, traversed with a 2D DDA; matches rendered geometry to under 2 cm |
| Shadow presets | Low: 2 cascades, 1024², 500 m · Medium: 3 cascades, 2048², 900 m · High: 5 cascades, 2048², 3,000 m plus a 2048² character cascade |
| Quality presets | 3 (`low`, `med`, `high`), auto-selected from the GPU renderer string; overridable with `?q=` |
| Dynamic resolution | 2 s averaging window, 10% steps between 55% and 100%, 4 s cooldown between resizes |
| Draw-call batching | Static per-tile meshes merged into 512 m super-tiles sharing one buffer set |
| Assets | 88 files, about 121 MB: city textures 47 MB (45 files, WebP / JPEG), NPC data 12 MB, `vehicles.glb` 8.1 MB, character model 9.9 MB, enemy model 3.5 MB, character textures 29 MB, audio 8.0 MB, loading stills 1.2 MB |
| Audio | Web Audio API; 4 synchronised music stems (72 BPM × 64 bars, 213 s each, 44.1 kHz OGG), 4 SFX sprites with 41 sound definitions, HRTF positional loops |
| Persistence | One JSON blob in `localStorage`, debounced writes; game files in CacheStorage through a service worker |
| Input | Keyboard + mouse (Pointer Lock), Gamepad API (standard mapping), touch |
| Hosting | GitHub Pages via GitHub Actions (`actions/deploy-pages@v4`) on every push to `main` |
| Browser support | Any WebGL2 browser; desktop Chrome or Edge with a dedicated GPU recommended |

## Engineering decisions

- **City generated at load, not shipped as a mesh** → the island, buildings and rooftops come from code and a seeded layout, so the download stays at textures and a few models. Trade-off: the first load takes about a minute on the player's machine.
- **Collision built from the same calls that emit triangles** → every solid is registered as an exact primitive when its geometry is created, so web anchors, wall-runs and footing agree with the screen. Trade-off: every new world element must register its own collision.
- **Cascaded shadows through global shader-chunk overrides** → all built-in lit materials get CSM without per-material setup. Trade-off: no other shadow-casting directional light may be added before the CSM lights.
- **Super-tile merging instead of `BatchedMesh`** → `BatchedMesh` multi-draws stalled the GPU process under Chrome/ANGLE (about 2 fps), so tiles share merged buffers and draw in one call when their state matches. Trade-off: the largest geometries stay per-tile to keep peak memory down.
- **Shader warm-up before the first frame** → programs link in parallel on driver threads (`KHR_parallel_shader_compile`) instead of freezing the game for 0.2 to 6 s on first use. Trade-off: a longer loading screen.
- **Fitted shader variant on 16-unit GPUs** → the night city adds three samplers per lit material; on GPUs that expose only 16 fragment units the city-light shadow sampler is dropped up front instead of after a failed link. Trade-off: no city-light shadows on those GPUs (the lights themselves stay).
- **Lazy-loaded game systems and combat** → the open world and combat load after the first frames, and a failure there never blocks traversal. Trade-off: the loading screen waits for them before it fades out.

## Suits

Pick suits in **Pause → Suits** or from the start screen.

| Suit | Look | Emblem / detail |
|---|---|---|
| ⚡ **GalStrike Suit** | Matte black with glowing neon-turquoise web lines | Glowing lightning bolt, the signature suit |
| 🇮🇱 **Israel Suit** | Flag white and deep blue | Star of David on chest and back |
| ⭐ **Captain America Suit** | Navy and red | White star |
| 🔴 **Iron Man Suit** | Hot-rod red and gold metal | Glowing arc reactor |
| **Classic Suit** | Bright red and royal blue | Bold black web |
| **Stealth Suit** | Matte graphite | Lenses glow green |
| **Scarlet Suit** | Deep scarlet with black panels | Black spider emblem |
| **Advanced Suit** | Red / navy / white | The default suit |
| **Iron Spider** | Crimson and gold armour | Unlocks at level 5 |
| **Symbiote Suit** | Wet black with a white emblem | Procedural veins, heavy black webs |

## Controls

<table>
<tr><th>Action</th><th>⌨️ Keyboard and mouse</th><th>🎮 Gamepad (Xbox / PlayStation)</th></tr>
<tr><td>Move</td><td><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></td><td>Left stick</td></tr>
<tr><td>Camera</td><td>Mouse (click the game to capture it)</td><td>Right stick</td></tr>
<tr><td>Web-swing (hold)</td><td>Right mouse button</td><td><kbd>R2</kbd> / <kbd>RT</kbd> (in the air)</td></tr>
<tr><td>Jump (hold = charged jump)</td><td><kbd>Space</kbd></td><td><kbd>A</kbd> / <kbd>✕</kbd></td></tr>
<tr><td>Parkour and wall-run</td><td><kbd>Shift</kbd></td><td><kbd>R2</kbd> on the ground or on walls</td></tr>
<tr><td>Web-zip / point-launch</td><td><kbd>E</kbd> or middle mouse button</td><td><kbd>L2</kbd> + <kbd>R2</kbd>, or <kbd>Y</kbd> / <kbd>△</kbd></td></tr>
<tr><td>Quick web boost (air)</td><td><kbd>Q</kbd></td><td><kbd>L1</kbd> / <kbd>LB</kbd></td></tr>
<tr><td>Dive / drop</td><td><kbd>C</kbd> or <kbd>Ctrl</kbd></td><td><kbd>B</kbd> / <kbd>◯</kbd></td></tr>
<tr><td>Web tightrope (while perched)</td><td><kbd>T</kbd></td><td>—</td></tr>
<tr><td>Interact (activate tower, hold)</td><td><kbd>F</kbd></td><td>D-pad <kbd>▲</kbd>, or <kbd>X</kbd> / <kbd>▢</kbd> outside combat</td></tr>
<tr><td>Pause menu / map</td><td><kbd>Esc</kbd> / <kbd>M</kbd></td><td><kbd>Start</kbd> / <kbd>Select</kbd></td></tr>
<tr><td>Help overlay</td><td><kbd>H</kbd></td><td>—</td></tr>
<tr><td>Mute / unmute</td><td><kbd>N</kbd></td><td>—</td></tr>
</table>

> [!NOTE]
> **Gamepad:** connect it before opening the game, then press any button. Browsers only expose a controller after its first input.

## Run locally

**Requirements:** [Node.js](https://nodejs.org) 20.19+ or 22.12+, and a WebGL2 browser (desktop Chrome or Edge recommended).

```bash
git clone https://github.com/galasulin/galstrike.git
cd galstrike
npm install
npm run dev        # http://127.0.0.1:5173
```

```bash
npm run build      # production build in dist/
npm run preview    # serve the build on http://127.0.0.1:4173
```

<details>
<summary><b>Useful URL parameters</b></summary>

| Parameter | Effect |
|---|---|
| `?q=low` · `?q=med` · `?q=high` | Force a graphics preset |
| `?notitle` | Skip the start screen |
| `?lang=he` · `?lang=en` | Force the interface language |
| `?nodynres` | Turn off dynamic resolution |
| `?lite=1` · `?lite=2` · `?lite=0` | Force Lite mode, the phone tier, or neither |
| `?nosw` | Remove the offline cache and load from the network |
| `?newgame` | Wipe the saved progress |
| `?fresh` | Don't restore the last player position |
| `?dev` | Enable the developer menu (`~`) on a production build |

</details>

<details>
<summary><b>Troubleshooting</b></summary>

- **Black screen or very low FPS:** open `chrome://gpu` and check `GL_RENDERER`. If it says Intel on a laptop with an NVIDIA or AMD GPU, switch Chrome to the high-performance GPU (see the tip above), then fully restart Chrome.
- **Camera too fast:** Pause → Settings → Mouse Sensitivity, or lower your mouse DPI to 800–1600.
- **Stutters:** lower Pause → Settings → Render Resolution, or pick the Low preset.
- **The game closes or the tab crashes:** turn on Pause → Settings → Graphics → Lite Mode. A laptop with 8 GB of memory and a strong GPU starts in full quality, which can be too much for it.

</details>

## Roadmap

- [x] Gamepad binding for *interact* (tower activation)
- [x] Touch controls for phones and tablets
- [ ] More suits and suit abilities
- [x] Story missions with objectives and scoring
- [x] Achievements and records
- [x] Full Hebrew interface (RTL, Secular One + Heebo)
- [ ] Leaderboards

## Repository layout

```text
galstrike/
├─ index.html                 # loading screen + entry
├─ vite.config.js             # base path for GitHub Pages, offline-cache build step
├─ package.json
├─ public/assets/             # character / enemy models, city textures, NPC data, audio, fonts, loading stills
├─ src/
│  ├─ main.js                 # renderer, scene, main loop, dynamic resolution
│  ├─ sw.template.js          # offline cache (service worker)
│  ├─ shots.js                # deterministic camera poses for captures
│  ├─ world/                  # procedural Manhattan (layout, city, buildings, rooftops, collision, npc/ …)
│  ├─ player/                 # traversal/, anim/, input, camera, webs
│  ├─ render/                 # pipeline, csm, sky, lighting, quality, warmup
│  ├─ game/systems/           # towers, crimes, missions, achievements, suits, progression, save, audio …
│  ├─ game/combat/            # combat loop, enemies, moves, FX
│  └─ ui/                     # hud, i18n, touch, menus/ (pause, map, suits, settings, title …)
├─ docs/screenshots/          # README captures and the swing animation
└─ .github/workflows/pages.yml
```

## Privacy & scope

- The game runs entirely in the browser. There is no backend and no account; progress and settings are stored only in the player's own `localStorage`, and the game files are cached in the browser.
- All assets, including fonts, are served from the same origin. The Hebrew fonts are bundled from npm, never fetched from a CDN.
- The deployed build is a non-commercial technical demonstration.

## License and disclaimer

Source-available, view-only. See [LICENSE](LICENSE). No commercial use or redistribution without written permission.

This is an **unofficial, non-commercial fan project**, made only as a technical demonstration. It is not affiliated with, endorsed by or sponsored by Marvel, Disney, Sony or Insomniac Games. Spider-Man, Captain America, Iron Man and all related names, characters and likenesses are trademarks and copyrighted material of their respective owners, and no rights to them are claimed. The bundled fonts are licensed under the SIL Open Font License (see `public/assets/ui/fonts/`).

---

<div align="center"><b>Built by <a href="https://github.com/galasulin">Gal Asulin</a>, IT Manager</b></div>
