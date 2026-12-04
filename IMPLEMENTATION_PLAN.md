# 3D Momentum‑CTF — Implementation Plan

*Working title TBD · Plan v1 · 2026‑12‑04 · Status: Phase 1 (feel prototype) built; see README*

*Companion research: [reports/TagPro feel and design reference.md](reports/TagPro%20feel%20and%20design%20reference.md)*

---

## 0. What we're building (and the one big decision)

A browser‑first, 3D‑rendered, team capture‑the‑flag game in the TagPro mould: you are a ball, you steer with the arrow keys, momentum is everything, 4v4, grab the enemy flag and bring it home while your own flag sits at base, touch an enemy carrier to pop them.

**Faithful to the feel, original in everything you can see and hear.** We match TagPro's *mechanics and tuning* (movement model, rules, element behaviours, timers) because that's where the feel lives. We make our own name, art, sounds, maps and code. TagPro's name, textures, sounds, maps and client code are not ours to use, and that includes the official files bundled inside the `tagpro-local` repo: read it for behaviour, never copy from it.

**The big architectural decision: gameplay stays on a 2D plane; 3D is presentation.**
The research is clear that TagPro's depth comes from *position + velocity on a flat plane with only directional input*. Real verticality (jumping, ramps you leave the ground on, a free camera) would add inputs, add camera problems, and fight the simplicity pillar. So the simulation is a 2D top‑down physics world, identical in spirit to the original. The renderer turns it into a lit, shadowed, 3D world with rolling spheres, raised walls, and real depth. 3D terrain is a later, opt‑in experiment (§12) that must pass the same feel tests.

---

## 1. Pillars

Every feature, PR and tuning change names the pillar it serves and must not cost another pillar. Simplicity is the guardrail under all three.

| Pillar | What it means here | How we measure it | What it rules out |
|---|---|---|---|
| **Faithful** | Movement, collisions, rules and timers produce the same decisions and the same "ice‑rink" feel as the original | Automated conformance tests against the feel spec (§2) within ±2%; blind playtests with experienced players | Retuning physics for "3D excitement"; analog/mouse steering; camera‑relative controls |
| **Fun** | Constant action, readable chaos, team drama, satisfying feedback, works with few players online | Playtest "one more game" rate; time spent idle; new‑player first‑game survey; bot‑filled matches feel alive | Long respawns, menus before play, cluttered HUD, modes that need 8 humans |
| **Responsive** | Your ball reacts on the next tick, everyone is where your screen says they are, no hitches | Input‑to‑photon latency, correction rate under simulated lag, frame‑time p99 (§6, §7) | Camera smoothing/lag, render‑thread hitches, unpredicted own movement |
| **Simplicity** *(guardrail)* | Arrow keys (or WASD) only; "Play" → in a match in seconds; every element readable at a glance | Input count; HUD element budget; can a new player state the goal after one match? | New buttons for new features; accounts before play; minimaps; ability bars |

**Test for any new feature:** *does it add a decision without adding a button?* If it adds a button, it needs an overwhelming case.

---

## 2. The feel spec (source of truth)

These numbers go into one `feel.ts` constants file in the sim package. Nothing else in the codebase hard‑codes movement values. Confidence: **RE** = reverse‑engineered from two independent code sources that agree; **M** = measured/derived; **W** = weak or single‑source, so treat it as a tuning start point.

### 2.1 Units
| Quantity | Value | Conf. |
|---|---|---|
| Sim unit | 1 m (Box2D metre) = 100 px = **2.5 tiles** | RE |
| Tile | **0.4 m** (40 px) | RE |
| Ball radius | **0.19 m** (19 px), so a ball (0.38 m) *just* fits a 1‑tile gap | RE |
| Physics step | **60 Hz fixed** | RE |
| Default view area | 12.8 × 8 m = **32 × 20 tiles** (1280×800 px originally) | RE |

### 2.2 Movement rule (per player, per tick, before the world step)
```ts
const A    = 0.025 * accelMult;     // m/s added per tick  → 1.5 m/s² base
const VMAX = 2.5   * topSpeedMult;  // per-axis threshold for ADDING speed (not a clamp)
for (const axis of ['x', 'y'] as const) {
  const dir = input[axis];          // -1 | 0 | +1. NO diagonal normalisation.
  if (dir !== 0 && v[axis] * dir < VMAX) v[axis] += dir * A;
}
// then: damping 0.5/s. We apply it ourselves for exactness (Box2D 2.1 form):
v *= 1 - 0.5 / 60;                  // 0.991667 per tick
```
- **Top speed is a condition, not a clamp.** Boosts and bombs push you far above it, and damping alone brings you back. This is a huge part of the feel. *(Sources conflict: one bot project clamps velocity instead. The replay‑fitted source uses "stop accelerating", so that's our default; keep the clamp as a debug toggle for the Phase‑1 feel review.)*
- **Per‑axis, unnormalised:** diagonal top speed = 2.5·√2 ≈ **3.54 m/s**. Do not "fix" this.
- We set the engine's own linear damping to 0 and apply the line above ourselves. Planck.js uses the newer Box2D formula `1/(1+h·d)`; the gap is under 1%, but owning it makes it exact.

### 2.3 What those numbers feel like (derived; our conformance tests assert these)
Values come from the exact per‑tick model (the sim steps in 1/60 s increments), which is what `SPEC` in `feel.ts` holds and the conformance suite checks.

| Behaviour | Value |
|---|---|
| Rest → 50% top speed | ≈ 1.09 s |
| Rest → 90% | ≈ 2.81 s |
| Rest → top speed (2.5 m/s) | ≈ 3.65 s (slow build: the "ice" feel). Outside check: the community physics wiki says ≈ 3.67 s |
| Coast speed half‑life | ≈ 1.38 s |
| Glide from top speed to rest | ≈ 4.96 m ≈ **12.4 tiles** |
| Hold the opposite key, top speed → 0 | ≈ 1.22 s |
| Full reversal to 90% speed the other way | ≈ 4.03 s. Don't "fix" this to feel snappier: it's the character of the game |
| Boost (sets speed to 3× top = 7.5 m/s along current heading) | decays to normal in ≈ 2.19 s over ≈ 24.8 tiles (W) |

### 2.4 Bodies and collisions
| Property | Value | Conf. |
|---|---|---|
| Ball density / friction / restitution | 1 / 0.5 / 0.2 | RE |
| Restitution mixing | max of the pair, so walls bounce at about 0.2 too | RE |
| Restitution threshold | impacts under ~1 m/s don't bounce at all (Box2D default) | RE (engine default) |
| Spin | friction makes balls spin and "hug" walls on glancing contact | RE |
| Walls | square tiles plus 45° diagonal half‑tiles | RE |
| Spikes | solid static circles, ~28 px (check whether that's radius or diameter) | W |
| Flags / boosts / pickups | ~30 px sensors | W |

### 2.5 Modifiers
| Modifier | Effect | Conf. |
|---|---|---|
| **Grip** *(our juke‑juice equivalent)* | accel +0.006 m/s per tick (×1.24; one source says ×1.25), same top speed; reaches top speed in ≈ 2.26 s vs 3.65 s | RE (small conflict) |
| Team tiles (your colour) | top speed ×2, accel +0.012 m/s per tick (×1.48; one source says ×1.5); **not while carrying a flag**. Damping holds you near 4.4 m/s, so the 5 m/s cap is never reached | RE (small conflict) |
| Explosions (force / range, relative) | bomb 5/7 · shockwave 3/5 · pop 1/3.5 · portal exit 1/4 | ratios RE, units W |

### 2.6 Rules and timers
| Rule | Value |
|---|---|
| Team size | 4v4 (support 1v1–4v4 for low population) |
| Pop triggers | enemy touches you while you carry; spikes; hostile gate; enemy with **Stinger** powerup touches you; two carriers touching both pop |
| On pop | flag returns to its base instantly; **respawn 3 s** at team spawn |
| Grab invulnerability | 250 ms after grabbing |
| Capture | touch your own flag *at its base* while carrying; **can't cap while your own flag is held** |
| Match length | **Varies by queue:** classic 12 min / cap limit 3 (2014–2016); current casual up to 6 min, ends on a 3‑cap lead (whether that's "first to 3" or "lead of 3" is unsettled); ranked 8 min with a 5‑cap mercy and golden‑cap overtime. All are server config; **recommend 6 min + 3‑cap mercy for public play** |
| Tie | sudden death; carriers get Grip automatically; respawn delay grows each pop (growth rate unknown, so tune) |
| Respawns | boost 10 s · bomb 30 s · powerup 60 s after pickup; powerup lasts 20 s |

Anything marked W, and any value not listed (gate/button timings, portal cooldown default, anchor‑ball mass), is a tuning parameter with a debug slider, not a guess baked into code.

---

## 3. Engine and stack decision

### 3.1 Options considered
| Option | Instant browser play | Shared client/server sim | Box2D‑faithful physics | 3D quality | Verdict |
|---|---|---|---|---|---|
| **TypeScript + Three.js + Planck.js + Node** | ✅ native web, small download | ✅ same sim code in both | ✅ Planck is a Box2D port, the same lineage as the original's Box2DWeb | Good, and plenty for this art style | **Chosen** |
| Godot 4 (web export) | ⚠️ large WASM, slow first load | ⚠️ needs a Godot server or a port | ❌ different solver | Very good | No |
| Unity 6 (WebGL/WebGPU) | ❌ heavy download | ⚠️ C# server possible | ❌ PhysX/Box2D variants, tuning drift | Very good | No |
| Unreal 5 | ❌ no practical web target | ✅ | ❌ | Best | No: kills "click and play" |
| Rust/Bevy + Rapier (WASM) | ⚠️ OK | ✅ | ⚠️ deterministic but a different solver, so the feel needs re‑derivation | Good | Strong alternative; more risk to fidelity |

**Why browser‑first:** zero‑download, no‑account, play‑in‑seconds is part of the original's simplicity and the reason it spread. A 3D engine's extra visual ceiling doesn't matter for a game whose visuals must stay readable and flat‑shaded.

### 3.2 Chosen stack
| Layer | Choice | Notes |
|---|---|---|
| Language | **TypeScript** (strict) everywhere | One sim codebase for client, server, bots and tests |
| Physics | **Planck.js** behind our own `PhysicsWorld` interface | Same algorithms as Box2D 2.x, so the constants port directly: restitution mixing, ~1 m/s bounce threshold, friction‑induced spin, contact solver behaviour when balls push each other. Sleeping off, continuous collision on for boosted balls. |
| Physics fallback | Custom circle‑vs‑tile‑grid solver (same interface) | Only if Planck shows divergence or performance problems. The conformance tests (§11) make swapping safe. The world is only circles, squares, 45° triangles and sensors, so this is feasible. |
| Rendering | **Three.js** `WebGPURenderer` (WebGPU, with automatic WebGL2 fallback) | Rendering only; no engine physics |
| Client build | Vite, plain DOM overlay for HUD/lobby (Preact if UI grows) | Keep the HUD tiny |
| Audio | Web Audio API directly | Lowest latency; pre‑decoded buffers |
| Server | **Node.js (current LTS)**, `ws` → `uWebSockets.js` if needed | Same V8 engine as most clients, so the same float behaviour |
| Transport | **Binary WebSocket** in v1; WebTransport datagrams later behind a `Transport` interface | The original proved 60 Hz over WebSocket works; WebTransport removes TCP head‑of‑line stalls |
| Tests | Vitest (sim and conformance), Playwright (client smoke), headless bot clients (load/soak) | |

### 3.3 Repo layout
```
/packages
  /sim        pure TS: feel.ts, PhysicsWorld, rules, map loader, step(), events. No DOM, no clocks.
  /protocol   binary message schemas, quantisation, versioning
  /maps       map schema, validator, our original maps
  /bots       input-producing bots (use the sim to look ahead)
/apps
  /server     authoritative game loop, rooms, matchmaking-lite, lag simulator (dev)
  /client     Three.js renderer, input, prediction/reconciliation, audio, HUD
  /editor     in-browser map editor with symmetry + one-click test
/tools        replay recorder/viewer, conformance runner, netgraph
```

---

## 4. Simulation design (Faithful)

- **Pure and fixed‑step.** `step(world, inputsForTick) → events[]`, run at exactly 1/60 s. No `Date.now()`, no randomness without a seeded RNG, no DOM. The same function runs on the server, inside client prediction, in bots and in tests.
- **Inputs are the only thing players send:** a 4‑bit direction mask (+1 reserved action bit) per tick.
- **Entities:** balls, flags, boosts (neutral/team), bombs, spikes, buttons, gates, portals, powerups, team tiles, spawn zones.
- **Events out of the step:** `grab`, `pop(cause)`, `return`, `cap`, `pickup`, `boost`, `bomb`, `portal`, `buttonOn/Off`, `respawn`. Rendering, audio and network all react to events; game logic never calls rendering.
- **Game state machine:** `lobby → countdown → live → (overtime) → ended`, all tick‑counted.
- **Snapshot / restore:** the world can serialise every body (pos, vel, angle, angVel) and every timer into a flat buffer and restore it. This powers reconciliation, replays and tests.
- **Units stay in metres** exactly as in §2. The renderer scales 1 tile = 1 render unit (×2.5).

---

## 5. Netcode (Responsive)

The original used an authoritative 60 Hz server, sent only key changes, broadcast every player's held keys, and sent full positions only ~4×/s (plus right after collisions). Clients re‑simulated everyone between snapshots. That's why it felt smooth on little bandwidth. We keep that core idea and upgrade it with the client‑ahead, input‑buffered model Rocket League has described publicly (GDC 2018), which is the best‑known approach for a physics ball game.

### 5.1 Model
1. **Server is authoritative** and runs the sim at 60 Hz.
2. **Client simulates the whole world in the present**, not just your ball. Other balls are predicted forward using their last known inputs, so collisions and tags happen where your screen shows them. (Interpolating others in the past, as shooters do, would make bumps and tags look wrong.)
3. **Client runs slightly ahead of the server.** Inputs are stamped with the tick they're meant for. The server keeps a small **input buffer** (target 1–2 ticks) and applies each input on its stamped tick, so your own ball almost never needs correcting.
4. **Time dilation:** if the server's buffer for you runs dry or overfills, it tells the client to run its sim a few percent faster or slower until the buffer is healthy. No hard resyncs.
5. **Late input:** the server reuses your last input for that tick and nudges you further ahead.

### 5.2 Messages
| Direction | Message | Rate | Content |
|---|---|---|---|
| C → S | `input` | every tick | tick#, direction mask; repeats the last ~8 ticks for redundancy (needed later on datagrams) |
| S → C | `keys` | every tick | input changes for every player in view (tiny) |
| S → C | `snapshot` | **20 Hz** (vs the original's ~4) + immediately on collisions and events | quantised pos/vel/angle/angVel for balls in view, plus changed timers. About 2 KB/s per client, trivial in 2026, and it cuts correction size |
| S → C | `events` | as they happen (reliable) | grab, pop, cap, pickup, score, chat, map state changes |
| S → C | `clock` | 1 Hz | server tick and RTT estimate for time sync |

**Interest management:** only send balls within the view area plus a margin (the original did about half a screen beyond view). That's also basic anti‑wallhack.

### 5.3 Reconciliation
On a snapshot for tick S: restore all bodies to the S state → re‑simulate S→now with your exact input history and others' known inputs → compare with what's on screen → hide the difference with **visual error smoothing**. The render position carries an offset that decays exponentially (τ ≈ 100 ms, tunable; the original eased others over ~6 frames). Snap only if the error exceeds ~1 tile. Physics state is corrected instantly; only the *drawing* eases.

### 5.4 Predict vs. confirm
| Predicted locally (instant) | Server‑confirmed only (one round trip) |
|---|---|
| All movement, wall and ball bumps, boost pads, bomb pushes, portal travel, team‑tile speed | Flag grab, pop, return, capture, powerup pickup, score, button/gate state |

A wrong prediction about *ownership or score* feels far worse than 50 ms of delay, so feedback for those (sound, flash) fires on confirmation.

### 5.5 Targets and tooling
- Great under 80 ms RTT, fully playable to 150 ms. Show ping on the scoreboard.
- **Lag simulator** in dev builds (per‑client delay, jitter and loss sliders) from day one of Phase 3.
- **Netgraph overlay:** RTT, jitter, loss, input‑buffer depth, corrections per second, correction magnitude.
- Regions: start with one central region and add more as players appear (the original runs NA East/Central/West, EU, OCE).

---

## 6. Rendering, camera and game feel (Responsive + Fun)

### 6.1 Camera: the make‑or‑break 3D decision
- **Fixed orientation, never rotates.** Up arrow always means up the screen. A rotating or chase camera breaks map reading and muscle memory.
- **Locked to your rendered ball:** no follow lag, no easing. Any camera smoothing is felt as input lag.
- **High pitch, narrow field of view:** start at ~65–70° pitch and ~30° vertical FOV. That keeps the perspective "trapezoid" small, so you see roughly as far ahead as behind and distances read evenly.
- **Fair, fixed view area:** every player sees the same ground footprint (≥ 32 × 20 tiles), whatever their window size or aspect ratio. Extra screen area is letterboxed or decorative, never extra vision.
- **Phase‑1 A/B:** tilted **orthographic** (no distance distortion, best for reading momentum) vs **narrow perspective** (more depth and drama). Decide by playtest, not by taste.
- **Two views, toggled with V (added after the first Phase‑1 build):** a close, low **third‑person** view (default: 12 tiles back, 50° pitch, 50° FOV, about 15–18 tiles wide) that leans toward where you're heading (0.4 s velocity look‑ahead, eased), and the wide **overhead** view above. Both keep fixed orientation, so the arrow keys never change meaning, and switching blends over 0.35 s. Open question for competitive play: the close view sees less than the overhead view, so ranked games may need one fixed view or a minimum view area for everyone.

### 6.2 World look: readability first
| Element | 3D treatment |
|---|---|
| Floor | flat, subtle grid texture so speed is readable |
| Walls / 45° walls | extruded **low** (~0.6 tile) blocks with bevels; at our pitch they hide only about a quarter tile behind them; dither them if they ever cover a ball |
| Team tiles | tinted floor with a slow scrolling pattern |
| Spikes | spiky meshes, clearly lethal, gently animated |
| Boost pads | glowing pad with chevrons; dims while recharging, with a fill ring for the timer |
| Bombs | pulsing orb; shockwave ring on detonation |
| Buttons | pad that physically depresses |
| Gates | translucent energy field: grey = off/passable, team colour = deadly to the other team, green = deadly to all |
| Portals | swirl; dims on cooldown |
| Flags | standing flag on a base; while carried it rides on top of the carrier |
| Balls | sphere with team colour **plus markings** so rolling is visible; name label billboard; ring under a carrier |

Flat‑shaded, high‑contrast, one directional light plus soft shadows, light bloom only on glowing elements. **Colour‑blind‑safe team palettes with a shape cue** (team icon on the ball), selectable.

### 6.3 Ball motion
- **Visual roll:** axis = up × velocity, angle = distance ÷ radius, integrated every frame. The physics spin from §2.4 is added as yaw so wall‑hugging spin is visible.
- **Squash on impact,** scaled by impact speed and capped small (the sim radius never changes).
- Speed streaks when over top speed (boost, bomb).

### 6.4 Feedback ("juice") map: all original assets
| Moment | Visual | Audio |
|---|---|---|
| Grab | flag snaps to the ball, team‑wide flash on the flag icon | sharp alert (different for "ours taken" vs "we grabbed") |
| Pop | burst particles plus a **persistent splat decal** in team colour where it happened | pop |
| Return | flag rises back on its base | short chime |
| Capture | team‑colour burst at the base, scoreboard pulse, brief light slow‑motion **only for spectators/replays** (never slow live input) | crowd swell |
| Boost | pad flash, streak trail | whoosh |
| Bomb | shockwave ring, small camera shake (togglable) | thump |
| Countdown / go / overtime | big centred numerals | ticks / horn |

### 6.5 Performance and latency budget
- **Input to photon ≤ ~35 ms locally at 60 Hz:** key events set input state immediately; the next sim tick consumes it; the very next frame draws it. Use a low‑latency canvas, avoid heavy post‑processing, no triple buffering.
- **Frame time:** p99 < 16.7 ms on an integrated‑GPU laptop at 1080p; support 120/144 Hz displays by drawing between sim ticks (≤ 1 tick of added latency, optional "latest‑state" mode).
- **Draw calls:** static map merged or instanced per tile type (< 50 calls for the world); one shadow map fitted to the view area.
- **Hitch‑free:** no allocations in the frame loop or sim step; pre‑warm shaders, decode audio and build the map before the countdown.

---

## 7. Game content v1 (Faithful + Simplicity)

| Element | v1 | Behaviour (see §2) |
|---|---|---|
| Floor, walls, 45° walls | ✅ | |
| Red/blue flags + bases | ✅ | two‑flag CTF |
| Team tiles | ✅ | speed/accel bonus for that team, not for carriers |
| Spikes | ✅ | pop on contact |
| Boost pads (neutral + team) | ✅ | 3× top speed along current heading; 10 s recharge |
| Bombs | ✅ | push (don't pop); 30 s |
| Buttons + gates | ✅ | button links in the map file; gate states off/red/blue/green |
| Portals | ✅ | linked pairs + optional cooldown |
| **Grip** powerup | ✅ | acceleration ×1.25 for 20 s |
| **Stinger** powerup | ✅ | touch any enemy to pop them, 20 s |
| **Shockwave** powerup | ✅ | blast on contact (original behaviour). The newer "press a key to detonate, absorbs one pop" variant waits until we decide to allow an action key |
| Neutral‑flag mode | later | single centre flag |
| Anchor ball (heavy neutral ball) | later | needs mass/size tuning |
| Racing / small minigames | later | for low population |

**Controls v1:** arrow keys or WASD. That's it. The action key is reserved and only arrives if a powerup earns it in playtests.

---

## 8. Maps and editor (Fun)

- **Our own map format:** JSON with a tile grid (string codes), entity list, links (button → gate/bomb targets with timers, portal pairs + cooldown), spawn zones (radius, weight), mode and metadata, and a declared symmetry. A validator checks reachability, symmetry, flag distance and gap widths (≥ 1 tile; remember a ball is 0.95 tile wide).
- **Editor (in‑browser):** 2D grid painting with symmetry modes (mirror H/V, 4‑way, rotational, which the original's editors had), link drawing, live 3D preview, **one‑click "test now"** in a private room with bots.
- **Design rules from the research:** keep open "juke space" to roughly a quarter of the map (more becomes "chasey", less becomes "chokey"); don't overload bases with escape tools; every boost/button/gate should create a decision; prefer rotational symmetry so neither team gets a better side.
- **Launch set: 4 original maps.** One small teaching map (few elements), two standard competitive maps, one boost‑heavy "fast" map. Later: neutral‑flag maps, community submissions with a trial → rotation pipeline (the original's like/meh/dislike voting worked).

---

## 9. Fun systems: pacing, onboarding, low population

- **Zero friction:** landing page = name field (optional, auto‑generated) + **Play**. In a match in < 10 s. No account to play.
- **Join in progress,** auto team balance, 3 s respawn, matches of ~6 minutes, the next match starts within seconds.
- **Bots from day one** (they share the sim and input interface). They fill empty slots so 2 humans can still play a real 4v4, which matters a lot: the research shows the original's small population is now its biggest problem.
- **Scales down:** 1v1, 2v2, 3v3 and 4v4 all valid; the map pool tags maps with a supported size.
- **Communication:** short chat plus a handful of one‑key macros ("enemy carrier at top", "need regrab", "flag is home"). Not voice.
- **Minimal HUD:** score, timer, flag status icons (home/taken/who), your powerup timer. That's the budget.
- **Groups (private rooms) and spectator mode** in v1; replays in v2.

---

## 10. Phased roadmap

Rough sizing assumes 1–2 engineers plus a part‑time artist/sound designer. Every phase ends with a **gate** checked against the pillars.

| Phase | Goal | Key deliverables | Gate (must pass) | Est. |
|---|---|---|---|---|
| **0. Foundations** | Repo ready | monorepo, CI, `feel.ts`, lint/test scaffolding | CI green | 3–5 days |
| **1. Feel prototype** *(most important)* | One ball on a test map that feels right | sim + Planck, movement rule, walls/diagonals, boosts, 3D render, **camera A/B**, tuning panel, speed graph, conformance tests | **Faithful:** all §2.3 numbers within ±2%. **Responsive:** input‑to‑photon ≤ 35 ms, p99 frame < 16.7 ms. **Feel review:** experienced players say the movement is right | 2 wks |
| **2. Rules offline** | A full match vs dummy bots, locally | flags, grab/pop/return/cap, respawn, all v1 elements, powerups, state machine, overtime, scoreboard | rules‑parity checklist; scripted scenario tests (cap blocked while own flag held, double‑carrier pop, etc.) | 2–3 wks |
| **3. Netcode** | 8 real clients on a server | server loop, protocol, input buffer + time dilation, whole‑world prediction, reconciliation + smoothing, interest management, lag simulator, netgraph | at 100 ms RTT, 20 ms jitter, 1% loss: own ball shows **no visible corrections** when not touching others; remote‑ball correction p95 < ¼ tile; bandwidth < 10 KB/s per client | 3–4 wks |
| **4. Juice and readability** | It looks and sounds great | VFX, splats, original SFX, HUD, macros, colour‑blind palettes | **Fun:** playtest of 8 people, the majority want "one more" | 2 wks (overlaps 5) |
| **5. Maps and editor** | Content pipeline | map schema + validator, editor, 4 launch maps | every map passes the validator and a playtest | 2–3 wks |
| **6. Lobby, bots, deploy** | Anyone can click and play | Play button flow, quick‑match, groups, spectator, smarter bots, 1 region deployed, monitoring | **Simplicity:** cold visitor in a match in < 10 s; new players can explain the goal after one match | 2 wks |
| **7. Closed playtest and tuning** | Find the fun gaps | weekly sessions, telemetry (idle time, pops, caps, holds), tuning passes | all pillar metrics hold; no stalemate‑heavy maps | 2–4 wks |
| **8. Beyond v1** | Grow | accounts (optional), ranked (OpenSkill, as the original now uses), replays, more regions, neutral flag, anchor ball, WebTransport, terrain experiment | | ongoing |

Rough total to a closed alpha: **~3–4 months.**

---

## 11. Testing and tuning (how we protect the feel)

1. **Conformance suite (CI, every commit):** spawns a ball in an empty world and asserts every §2.3 number; diagonal speed 3.54; full reversal ≈ 4.0 s; boost decay time and distance; Grip time‑to‑top ≈ 2.2 s; bounce under ~1 m/s doesn't rebound; a ball fits a 1‑tile gap and not a smaller one.
2. **Golden replays:** recorded input sequences on real maps whose trajectories must stay identical. Any change to movement feel becomes a deliberate, reviewed diff, never an accident.
3. **Scenario tests:** scripted rule checks (grab → pop → flag returns; cap refused while own flag is held; team‑tile bonus off while carrying; gate colours pop the right team).
4. **Net soak tests:** headless bot clients under the lag simulator for hours, checking divergence, bandwidth and server tick‑time p99.
5. **Performance runs:** automated frame‑time capture on a reference low‑end laptop.
6. **Playtests:** short feel questionnaire after each session (movement, readability, fairness, fun); tuning panel values exported to config so changes are tracked.

---

## 12. Later experiment: 3D terrain that keeps the feel

If we want the world to feel more 3D without breaking the flat sim: **slope tiles that act as acceleration fields.** A ramp or bowl is drawn in 3D, but in the sim it's a constant push down‑slope, similar to the original's old gravity‑well idea. Balls never leave the plane, inputs don't change, and it adds decisions without buttons. It ships only if it passes the conformance suite and a feel review.

---

## 13. Risks

| Risk | Pillar hit | Mitigation |
|---|---|---|
| 3D camera hurts readability or fairness | Faithful, Fun | Phase‑1 A/B, fixed view footprint, low walls, a near‑top‑down option |
| Physics drifts from the spec over time | Faithful | conformance suite + golden replays in CI |
| TCP stalls cause jitter spikes | Responsive | input redundancy, adaptive buffer, WebTransport later |
| Too few players online | Fun | bots, small modes, scales from 1v1, frictionless entry |
| Scope creep / feature bloat | Simplicity | "decision without a button" rule; HUD budget; v1 content list frozen |
| Browser/GPU variance | Responsive | WebGL2 fallback, quality presets, perf runs |
| IP | All | original name/art/audio/maps; never copy from TagPro or `tagpro-local` assets |

---

## 14. Decisions needed from you

1. **Game name** (and an art direction: clean neon, toy‑like, or minimal flat).
2. **Camera default:** decided by the Phase‑1 A/B, unless you already have a strong preference.
3. **Platform scope for v1:** desktop browser + keyboard only (recommended) vs also touch/mobile, which would change the controls and therefore the feel.
4. **Match default:** 6 min + 3‑cap mercy (recommended) vs 12 min / first to 3.
5. **Team and timeline:** who's building, and whether the ~3–4 month alpha estimate fits.
