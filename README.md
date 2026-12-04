# Momentum CTF (working title)

A browser-first, 3D-rendered team capture-the-flag game with momentum-ball movement.
Plan: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · Research: [reports/TagPro feel and design reference.md](reports/TagPro%20feel%20and%20design%20reference.md)

## Run it

```powershell
npm install
npm run dev        # Feel Lab at http://localhost:5173  (?view=overhead to start overhead, ?cam=ortho, ?webgl for the WebGL2 fallback)
npm run check      # typecheck + conformance tests
npm run build      # production bundle in apps/client/dist
```

**Trailer:** with `npm run dev` running, open http://localhost:5173/trailer.html. It renders the scripted 38 s trailer frame by frame through the real sim and renderer, encodes an H.264 MP4 in the browser, and shows a download link (add `?bitrate=1800000` for an email-sized file under 10 MB). The latest renders are in `media/`.

## Controls (Feel Lab)

| Key | Action |
|---|---|
| Arrows / WASD | move (the only gameplay input) |
| R / B | reset yourself / reset the practice balls |
| G | toggle Grip powerup |
| V | view: close third person (default) ↔ wide overhead |
| C | overhead projection: perspective ↔ orthographic (the Phase 1 A/B) |
| I | tick interpolation on/off |
| H | hide/show the HUD and tuning panel |

The tuning panel (top right) edits the live feel; **Copy feel JSON** exports values so a tuning session can become a reviewed change to `packages/sim/src/feel.ts`.

## Layout

```
packages/sim     pure TypeScript simulation: feel.ts (the spec), map parsing, Planck walls, Sim.step()
packages/maps    original maps (Feel Lab so far)
apps/client      Three.js (WebGPU → WebGL2 fallback) renderer, input, camera rig, HUD, tuning
```

## Phase 1 status (feel prototype)

| Gate item | Status |
|---|---|
| Movement matches the feel spec (§2.3) within tolerance | ✅ 18/18 conformance tests: acceleration curve, top-speed ceiling, diagonals, glide, stop, reversal, Grip, team tiles, boost, wall bounce + threshold, 45° walls, ball–ball split, 1-tile corridor, determinism |
| Walls / 45° walls / boosts / team tiles in 3D | ✅ |
| Camera A/B (perspective vs ortho), tuning panel, speed graph, latency + frame-time readouts | ✅ |
| WebGPU with WebGL2 fallback | ✅ both start with no console errors |
| Input→frame ≤ 35 ms, frame p99 < 16.7 ms | ⏳ measure in a visible window on target hardware (HUD shows both) |
| Feel review: experienced players say the movement is right | ⏳ needs people |
| Camera decision from the A/B | ⏳ needs playtest |
