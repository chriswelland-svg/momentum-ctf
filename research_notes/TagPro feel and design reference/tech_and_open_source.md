# TagPro technical implementation and open-source ecosystem (as of December 2026)

Scope note for the report writer: the official TagPro server is closed source. The most detailed public look at its internals in 2026 comes from **BambiTP/tagpro-local**, a community project last pushed in October 2026. It runs the real TagPro web client against a rewritten Node.js server, and its code comments say its physics, packet order and timings were copied from the official client bundle (`global-game.js`) and fitted to real replays. Unless a finding says otherwise, statements below about "the real server" come from that project's code and comments. That makes them strong reverse-engineering evidence, not official documentation. Official replay files (`.ndjson`) and the long-running tagpro.eu stats format back up several of these claims independently.

Caution: tagpro-local appears to redistribute official client files and art: the `global-game.js` bundle, a Box2DWeb build "extracted" from that bundle, about 60 texture-pack folders and the sound files. For an original game, use it to study behaviour only. Do not copy code or assets from it.

---

## 1. Tech stack (server runtime, transport, physics library, rendering)

### Takeaway
TagPro is a Node.js plus Socket.IO game. Its physics is **Box2DWeb**, the JavaScript port of Box2D 2.1a that came from Box2DFlash. The same Box2D build ships inside the client bundle for client-side prediction. Rendering uses Pixi.js on a fixed 1280×800 `<canvas id="viewport">`. I found no source for when the renderer moved from plain canvas to Pixi.

### Cited Findings
- TagPro was created by Nick Riggs ("LuckySpammer"). Its first version came out in February 2013, after Riggs began experimenting with Node.js. Wikipedia's infobox lists it as written in HTML, JavaScript, Node.js and Pixi.js. The game was still listed as "Online", and the page was last edited 13 Nov 2026. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- The community API wiki describes `tagpro.socket` as a wrapper around the main game socket, which carries game-state changes and player actions. It exposes only the `on` and `emit` functions of the underlying Socket.IO socket. (Seen through a search snippet of a mirror; the page itself returned 403.) — [r/TagPro wiki "api" (mirror)](https://reddit.birdcat.cafe/r/TagPro/wiki/api)
- tagpro-local's `engine/box2d.js` (about 330 KB) starts with the comment that it is "Box2DWeb exactly as bundled in the official TagPro client (global-game.js), extracted by tools/". The code uses Box2DWeb namespaces such as `Box2D.Collision.Shapes.b2CircleShape` and the helpers `Box2D.inherit` and `Box2D.postDefs`, which fits the ActionScript-to-JS Box2DFlash port. — [tagpro-local engine/box2d.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/box2d.js)
- tagpro-local's constants file labels its PHYSICS block as "straight from the client's prediction code (tagpro.world)". So the official client runs its own Box2D world, `tagpro.world`. — [tagpro-local engine/constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)
- The game page loads one main bundle, `/R-<hash>-z/compact/global-game.js`, plus `/socket.io/socket.io.min.js`. There is no separate Pixi or jQuery script tag, so Pixi is presumably inside the bundle. The page has `<canvas id="viewport" width="1280" height="800">` and an inline config flag `enableShaders = false`. — [tagpro-local public/game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)
- tagpro-local's server dependencies are express ^5.2.1, socket.io ^4.8.4, socket.io-client ^4.8.4, pngjs ^7.0.0 (map PNG decoding), multer and compression. There is no npm physics package because Box2DWeb is vendored. It starts with `node server/index.js`. — [tagpro-local package.json](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/package.json)
- Userscripts hook Pixi-era renderer functions such as `tagpro.renderer.createBallSprite`, `updatePlayerSpritePosition`, `drawMarsball` and `render` (see section 3). That shows the client renderer is a scene-graph/sprite renderer rather than immediate-mode canvas drawing. — [keratagpro/tagpro-balls-3d init_3d.js](https://raw.githubusercontent.com/keratagpro/tagpro-balls-3d/master/src/lib/init_3d.js)

### Inferences
- Because the client and server share the same Box2D port and constants, client prediction can match the server step for step on the same inputs. This looks like a deliberate design choice behind TagPro's responsive feel.
- Box2DWeb is an old port (2.1a era) with known quirks. Any recreation that wants the same feel needs either that build or careful retuning. Constants will not carry over one-to-one to a different Box2D version, such as Planck.js (2.3-based) or Box2D v3. That is my inference, not a sourced claim.

### Gaps
- I found no developer post that dates the switch from Canvas2D to Pixi or WebGL, or says which Pixi version is bundled. Searches of r/TagPro mirrors gave nothing, and reddit pages returned 403.
- I found no official statement of the server language or runtime beyond Wikipedia's "Node.js". No official architecture write-up (for example, how many games per process) turned up.

---

## 2. Networking model (authority, tick and update rates, events, prediction, latency, regions)

### Takeaway
The server is authoritative and simulates at a fixed 60 Hz. Clients send only key-down and key-up events. The server broadcasts player state changes, including every player's held keys, as they happen. It sends full position snapshots only every 15 ticks (about 4 Hz), plus an immediate position right after collisions. Clients fill the gaps by running the same Box2D simulation locally. Network traffic stays very small, and motion still feels smooth and immediate.

### Cited Findings
**Tick and loop (tagpro-local reconstruction):**
- `PHYSICS.STEP = 1/60` (60 ticks/s), `VELOCITY_ITERATIONS = 8`, `POSITION_ITERATIONS = 3`, `SCALE = 100` px per metre, `TILE = 0.4` m. — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)
- The server loop uses a time accumulator. Each pass adds elapsed real time and runs `step()` while `acc >= 1000/60`, capped at 10 steps per pass, then reschedules with `setTimeout(loop, 4)` rather than `setInterval`. Each tick updates the clock, runs tile interactions and gravity wells, calls `world.Step`, applies key movement, then handles contacts, AFK checks and potato timers. Every 60 ticks a `secondTick` updates playtime and stats. — [tagpro-local engine/game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- `TUNING.SNAPSHOT_TICKS = 15` gives "a full position update every 250 ms". `CLOCKSYNC_MS = 15000`. `COUNTDOWN_MS = 20000`. `END_LINGER_MS = 60000`. — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)
- Independent check: replay-to-CSV tooling run on official replay files finds per-player positions "about 4 times a second". — [BambiTP/tagpro-timeline README](https://github.com/BambiTP/tagpro-timeline)
- tagpro.eu's match format counts time in frames: "Each second consists of 60 frames." — [tagpro.eu "science" format page](https://tagpro.eu/?science)

**What the server sends (three cadences):**
- Every tick, `flushDirty()` sends queued per-player field changes. `updateViews()` sends balls entering or leaving each player's view. Every `SNAPSHOT_TICKS`, `snapshot()` sends position deltas. Everything else is sent when it happens. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- Events the server emits: `map`, `clientInfo`, `teamNames`, `time`, `clocksync`, `spectators`, `id`, `arrivedInGame`, `p`, `pr`, `score`, `chat`, `tips`, `preferredServer`, `playerLeft`, `spawn`, `splat`, `sound`, `bomb`, `boat`, `mapupdate`, `end`, `disconnectReason`, `ltVel`, `ltKick`, `eggBall`, `object`, `remove-egg`. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- `p` payload shape is `{ u: [ ...updates ], t: tick }`. Each update has an `id` plus only the fields that changed:
  - Identity and state: `name`, `team`, `dead`, `draw`, `flag`, `potatoFlag`, `selfDestructSoon`, `tagpro`, `bomb`, `jukeJuice`, `grip`, `speed`.
  - Motion: `rx`, `ry` (position), `lx`, `ly` (linear velocity), `a`, `ra` (angle-related).
  - Inputs: `up`, `down`, `left`, `right`. Each holds a sequence number when pressed and its negative when released.
  - Movement parameters: `ms` (max speed), `ac` (acceleration).
  - Scoring: `score`, `oscore`, `dscore`, `playTime`, and `s-*` stat counters.

  — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- Field meanings conflict between sources. tagpro-local labels `a` as angular velocity and `ra` as angle. tagpro-timeline's parser treats `a` as an angle in radians and `ra` as spin. Both agree that `rx/ry/lx/ly` are in Box2D metres, where one unit is 100 px and 2.5 units is one tile. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js); [tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)
- Positions are delta-compressed against what was last sent (`posDelta` vs `p.sent`). Other fields are sent as field-level dirty updates. A joining player receives a full player record. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- Interest management: other balls' positions are sent only inside `VIEW_HALF_W`×`VIEW_HALF_H` (about 680×440 px half-extents) plus a margin. Spectators and the replay "recorder" see everything. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- Code comments say the real server sends a ball's position right after it hits something, to correct client prediction. They also say key acceleration is applied after the world step because only that order lines up with replays. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)

**What the client sends:**
- `keydown` and `keyup` with `{ k, t }`, where `k` is one of `up`, `down`, `left`, `right`, `space` and `t` is a counter. Other client events: `click` (`{x,y}` map pixels, used in an egg event mode), `chat`, `switch`, `name`, `lt`, `mark`, `resetMap`, `mapRating`, `rankedContinue`. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- Movement is velocity-based. Each tick, `applyMovement()` adds `ac` to the velocity axis being pushed, capped at `ms` per axis. Jumps set velocity directly. Gravity wells use `ApplyImpulse`. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- tagpro-local has a "local trust" (`lt`) mode, where clients report their own positions. Its docs limit it to ghost modes in which balls don't collide, "since collisions between two client-owned balls can't be resolved fairly". It is unclear whether this mirrors an official feature. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)

**Regions and latency:**
- Wikipedia's infobox lists 14 server locations: Amsterdam, Atlanta, Chicago, Dallas, Frankfurt, London, Los Angeles, Miami, New York, Paris, San Francisco, Seattle, Sydney, Toronto. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- The client's `tagproConfig.regionConfig` groups these into five matchmaking regions: US East, US Central, US West, Europe, Oceanic, each with `ranked` flags. — [tagpro-local public/game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)
- An unofficial help page says ball "snapping" and ignored inputs come mainly from server distance, and that VPN or Wi-Fi jitter hurts more than raw ping. Low reliability: unofficial site, no data. — [tagpro-nexus-hub "Fixing Lag in TagPro"](https://tagpro-nexus-hub.lovable.app/help/lag)

### Inferences
- The key-state broadcast is what makes the netcode work. Each `p` update carries every player's held keys plus `ac` and `ms`. So every client can dead-reckon all balls with the same Box2D step between the 4 Hz snapshots, and gets corrected immediately on collisions. This explains how the game can look smooth on very little bandwidth. (Inference from the event shapes and comments above.)
- The sequence counters on key events (`t`, and the signed numbers in `up/down/left/right`) let a client match server echoes to its own inputs and order several key changes inside one update, which is standard for reconciling predictions.
- The 680×440 px half-extent cull is slightly larger than a 1280×800 canvas (640×400 half). So other players are sent about one tile (40 px) before they come on screen.

### Gaps
- I could not confirm from an official source whether the client interpolates or extrapolates remote balls, or how it smooths corrections (snap vs. blend). The client code (`global-game.js`) was not read.
- No sourced figure for how much latency players tolerate. Community lore about acceptable ping exists on reddit, which I could not reach (403).
- No official source for the 60 Hz tick or the 250 ms snapshot. Both come from tagpro-local and are supported by tagpro.eu's 60 frames/s timeline and the roughly 4 Hz position sampling in replays.

---

## 3. Client API and modding (global `tagpro` object, hooks, texture packs)

### Takeaway
Userscripts run inside the game page and hook a global `tagpro` object. They use `tagpro.ready(fn)` for lifecycle, `tagpro.socket.on/emit` for network events, `tagpro.players` (keyed by integer id) for state, and wrap `tagpro.renderer.*` methods to change drawing. Texture packs swap a fixed set of PNG sprite sheets: tiles, splats, three speedpad colours and three portal colours. Flair, indicators and particles are separate images.

### Cited Findings
- `tagpro.socket` exposes only `on` and `emit`. The `players` object holds player objects accessed by integer IDs. — [r/TagPro wiki "api" (mirror snippet)](https://reddit.birdcat.cafe/r/TagPro/wiki/api)
- A 2019 userscript (gist "last active July 15, 2019", v0.3.2) shows typical use:
  - `tagpro.ready(function(){...})` wraps everything.
  - `tagpro.socket.on('map'|'time'|'chat'|'end', ...)`. `chat` payloads have `data.from` and `data.message`; `end` payloads have `data.winner` (`'red'`, `'blue'`, `'tie'`).
  - It reads `tagpro.playerId`, `tagpro.state` (3 and 1 used for countdown and active), `tagpro.spectator`, `tagpro.gameEndsAt` and `tagpro.group.socket`.
  - Player fields read: `name`, `id`, `team` (1 red, 2 blue), `auth`, `score`, `points`, and stats `"s-tags"`, `"s-pops"`, `"s-grabs"`, `"s-drops"`, `"s-hold"`, `"s-captures"`, `"s-prevent"`, `"s-returns"`, `"s-support"`, `"s-powerups"`.
  - Matching rule: `@include https://tagpro.koalabeast.com*`.

  — [nabbynz gist](https://gist.github.com/nabbynz/11f2a4a74723c7cb33cc)
- Game state enum, per tagpro-local: `ACTIVE 1, ENDED 2, COUNTDOWN 3, INACTIVE 4, OVERTIME 5, EXITED 6, CLUTCH 7`. This fits the gist's use of `tagpro.state` 3 and 1. — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)
- Renderer hooks, from the 3D-balls userscript:
  - It wraps `tagpro.renderer.render` (before), and `drawMarsball`, `updateMarsBall`, `createBallSprite(player)`, `destroyPlayer(player)` and `updatePlayerSpritePosition(player)` (after).
  - It replaces `updatePlayerColor(player)`. That method sets `player.sprites.actualBall.tileId` to `'redball'` or `'blueball'`, which shows ball sprites are named entries in the tile atlas.
  - The script uses only `tagpro.ready` as its lifecycle hook.

  — [tagpro-balls-3d init_3d.js](https://raw.githubusercontent.com/keratagpro/tagpro-balls-3d/master/src/lib/init_3d.js); [index.js](https://raw.githubusercontent.com/keratagpro/tagpro-balls-3d/master/src/index.js)
- Official-ish client mod repository: "Modifications to the TagPro client maintained by the TagPro community" under Nick Riggs' account. Folders are `findGame`, `game`, `global`, `group`, `home`, `profile`. It has 29 commits; the GitHub API reports last push 2021-04-02. — [Nick-Riggs/tagpro-addons](https://github.com/Nick-Riggs/tagpro-addons); push date from [GitHub search API](https://api.github.com/search/repositories?q=tagpro&sort=stars&order=desc&per_page=60)
- Competitive play has kept a whitelist of allowed scripts. — [TagproMLTP/TagproScriptsWhitelist](https://github.com/TagproMLTP/TagproScriptsWhitelist)
- Texture assets the game page loads:
  - `#tiles` → `/textures/<pack>/tiles.png`
  - `#splats` → `splats.png`
  - `#speedpad`, `#speedpadred`, `#speedpadblue` → `speedpad*.png`
  - `#portal`, `#portalred`, `#portalblue` → `portal*.png`
  - Global images outside the pack folder: `flair.png`, `indicators.png`, `particle.png`, `particle-fire.png`, `gravitywell.png`, `champion.png`

  — [game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)
- tagpro-local ships about 60 texture-pack folders, for example `classic`, `24k`, `flat`, `isometric`, `pastelpro`, `tagpronextclassic`. That shows packs are swapped as directories with fixed file names. — [tagpro-local public/textures](https://github.com/BambiTP/tagpro-local/tree/main/public/textures)
- 2013–14 community packs describe a full install as six images: tiles, three speedpad colours, splats and portals. Flair was customisable but "virtually useless" to most players. Pack authors shipped "pixel perfect" alternate `tiles.png` files. One 2013 author said spikes and buttons have a 12 px radius but was unsure. — [Moosen's Texture Packs wiki (mirror)](https://axebps-redlib.hf.space/r/TagProMoosen/wiki/texturepacks); [Element texture pack thread, Dec 2013 (mirror)](https://axebps-redlib.hf.space/r/TagPro/comments/1sg4fi/element_texture_pack) (search snippets only)
- Touch radii from tagpro-local: spike 0.14 m (14 px) and button 0.08 m (8 px). This conflicts with the 12 px figure the 2013 pack author gave. — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)

### Inferences
- The modding model is "monkey-patch a global object". It is simple and powerful, but it makes script whitelisting necessary for competitive play. An original game could offer a deliberate, versioned plugin API instead (my suggestion).
- Fixed file names and a fixed atlas layout let a community art scene grow (60+ packs) with no tooling beyond image editing. That is a cheap but high-value feature to copy in spirit.

### Gaps
- I could not verify the pixel dimensions or grid layout of `tiles.png`, `speedpad*.png` (animation frame strip), `portal*.png`, `splats.png` or `flair.png`. The wiki and reddit pages were unreachable and I did not download the images. Unverified recollection only, which the writer should verify or omit: tiles.png is a 40 px grid of roughly 16×11 cells, and speedpad and portal sheets are horizontal strips of 40 px frames.
- The full list of `tagpro.renderer` methods and layer names (for example `tagpro.renderer.layers`) was not confirmed. The r/TagPro wiki "api" page holds it but returned 403.
- The `tagpro.TILE_SIZE` property was not confirmed by a source I could read.

---

## 4. Rendering details (tiles, ball sprites, camera, splats, HUD, smoothing)

### Takeaway
The world is a 40 px tile grid. Balls have a 19 px radius (38 px diameter), drawn as atlas sprites (`redball`/`blueball`) and rotated by the physics angle. The play view is a 1280×800 canvas. Splats are permanent marks at pop locations, sent as `splat` events with pixel coordinates. Most of the HUD (chat, scoreboard, options) is HTML layered over the canvas.

### Cited Findings
- Scale: `SCALE = 100` px/m and `TILE = 0.4` m, so a tile is 40 px. `BALL_RADIUS = 0.19` m (19 px). `MARSBALL_RADIUS = 0.39` m. Wall tiles are static boxes `SetAsBox(0.2, 0.2)`, and 45° walls (tiles 1.1–1.4) are triangle polygons. Spikes are static circles. — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js); [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- tagpro.eu also states "Each tile is 40 pixels", with splat coordinates in pixels from the centre of the top-left tile. — [tagpro.eu science](https://tagpro.eu/?science)
- `splat` events carry `t` (team), `x`, `y` in pixels; parsers divide by 40 to get tiles. `bomb` events carry `type`, `x`, `y`. — [tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)
- Ball sprites are atlas tiles keyed `'redball'` / `'blueball'` via `player.sprites.actualBall.tileId`. Rotation-related userscripts exist: the 3D-balls script warns to "disable ball spin userscripts". — [tagpro-balls-3d init_3d.js](https://raw.githubusercontent.com/keratagpro/tagpro-balls-3d/master/src/lib/init_3d.js); [tagpro-balls-3d README](https://github.com/keratagpro/tagpro-balls-3d)
- Viewport `<canvas id="viewport" width="1280" height="800">`. HTML HUD elements include `#chatHistory` and `<input id="chat" maxlength="70">`, a post-game `#stats` table, `#options`, `#mapInfo`, `#flairInfo`, `#musicInfo` and a `#volumeSlider`. Ranked overlays include `#rankedPostGameOverlay` and `#rankedReady`. Particle textures exist for effects (`particle.png`, `particle-fire.png`, `champion.png`, `gravitywell.png`). — [game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)
- A respawn warning animation is modelled as `WARNING_FRAMES = 12` × `WARNING_FRAME_MS = 250`, which is 3 s and equals the default 3000 ms respawn. — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js); [PRESETS.md](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/docs/PRESETS.md)
- The in-game timer can be modded to show tenths of a second, which suggests the stock timer shows whole seconds. — [wilcooo/TagPro-Deciseconds](https://github.com/wilcooo/TagPro-Deciseconds)

### Inferences
- Since the server culls to a view about the size of the canvas, the camera is almost certainly centred on the player's own ball at 1:1 scale during play. Zooming out would show unsynchronised areas. (Inference; not confirmed by a source.)
- Splats are cheap "history" decals that make the map tell a story of the match. They are a low-cost feel feature worth copying.

### Gaps
- No source found for camera behaviour (strict centring, lerped follow, spectator zoom keys) or render smoothing and interpolation settings.
- No source found for the HUD's in-canvas elements (score, timer, flag indicators drawn with `indicators.png`), apart from the asset names.

---

## 5. Sound design assets

### Takeaway
TagPro uses a small set of about 20 short sound effects, each shipped as mp3, m4a and ogg. The server triggers them with `sound` events, and a looping "wind" ambience ramps with speed or motion. Sound packs swap these files by name.

### Cited Findings
- `<audio>` elements in the game page are `#burst`, `#alert`, `#cheering`, `#drop`, `#sigh`, `#powerup`, `#pop`, `#click`, `#explosion`, `#countdown`, `#friendlydrop`, `#friendlyalert`, `#alertlong`, `#go`, `#degreeup`, `#teleport`, `#bing` and `#mark`. There is also `#wind`, which loops with `data-ramp="true"`, and `#overtime` (mp3 only). Volume is controlled by `#volumeSlider` (range −50 to 0). — [game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)
- The sounds folder also has `ranked-ready.mp3` and `ranked-reminder.mp3`. Most effects are 2–90 KB. `wind` is about 590 KB as mp3, which is consistent with a long loop. — [tagpro-local public/sounds](https://github.com/BambiTP/tagpro-local/tree/main/public/sounds)
- Sound-pack userscript (TPSP): core names are burst, alert, cheering, drop, sigh, powerup, pop, click, explosion, countdown, friendlydrop, friendlyalert, alertlong, go, degreeup, teleport ("when a portal gets used"), wind and bing. Extras are chat, join, leave and switch sounds, afk and honk. Packs are JSON `.tpsp` files, and missing sounds fall back to defaults. — [wilcooo/TagPro-SoundPacks](https://github.com/wilcooo/TagPro-SoundPacks)
- In official replays, sounds show up as `replayPlayerMessage` records with `type: 'sound'`, `data.s` (the sound name) and `for` (the player who caused it). — [tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)
- Custom in-game music is also modded by the community. — [Hjalpa/music](https://github.com/Hjalpa/music); `music.json` exists in the client public folder. — [tagpro-local public](https://github.com/BambiTP/tagpro-local/tree/main/public)

### Inferences
- The names suggest a deliberate split between positive and negative cues for the same event (`drop` vs `friendlydrop`, `alert` vs `friendlyalert`, `cheering` vs `sigh`). That pairing is a cheap way to give instant feedback on team good or bad news. The exact trigger mapping (for example, cheering on your team's capture) is my reading of the names, not sourced.

### Gaps
- No authoritative mapping of which game event triggers which sound, or of the exact `sound` socket payload shape beyond `s` (the name).

---

## 6. Replays (how they are captured and stored)

### Takeaway
There are three generations of replay and recording.
1. tagpro.eu (2010s to now): a compact JSON file with base64 bit-packed event streams, collected by a userscript at 60 frames/s.
2. chrahunt's TagProReplays Chrome extension: a rolling 30-second buffer of client state, rendered locally.
3. Official TagPro replays, now the main source: newline-delimited JSON (`.ndjson`, often gzipped), where each line is `[ms, eventName, payload]`. These are essentially a log of the same socket events a client receives, recorded with full visibility.

### Cited Findings
- Official replay format: each line is a JSON array `[ms, type, payload]`, timestamps in milliseconds. Game start is the first `time` record with `state === 1`. Record types handled:
  - `recorder-metadata`: `ranked`, `private`, `mapName`, `mapType`, `serverName`, `uuid`.
  - `time`, `end`.
  - `map`: `tiles`, column-major.
  - `mapupdate`: `{x, y, v}`.
  - `p`: player updates, including signed key counters.
  - `score` (`r`, `b`), `teamNames`, `chat` (`from`, `to`, `message`), `playerLeft`, `splat` (`t`, `x`, `y`), `bomb`, `replayPlayerMessage` (sounds).

  — [tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)
- Replay files are `.ndjson` or `.ndjson.gz`, downloaded from the TagPro replay page. The tool's event times are within 2 frames of tagpro.eu. — [tagpro-timeline README](https://github.com/BambiTP/tagpro-timeline)
- The server has a "recorder" view that, like spectators, receives all positions without view culling. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- The client page has `#replayInfo` / `#replayLink` in the post-game UI and a `replay` flag in its inline config, so replays are linked after each game. — [game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)
- tagpro.eu format:
  - Per-match JSON: `server`, `port`, `official`, `uuid`, `group`, `date`, `timeLimit`, `duration` (frames), `finished`.
  - `map` object: `name`, `author`, `type`, `marsballs`, `width`, `tiles` blob.
  - `players[]`: `auth`, `name`, `flair`, `degree`, `score`, `points`, `team`, `events` blob.
  - `teams[]`: `name`, `score`, `splats` blob.
  - Blobs are base64 bit streams read with `readBool`, `readFixed`, `readTally` and `readFooter`. Time is in 60 fps frames.
  - Event types: join, quit, switch, grab, capture, flaglessCapture, powerup and powerdown (bits: juke juice 1, rolling bomb 2, tagpro 4, top speed 8), return, tag, drop, pop, plus prevent, button and block start/stop.
  - Data comes from a "userscript" that collects match data.

  — [tagpro.eu science](https://tagpro.eu/?science)
- tagpro.eu says raw data of all matches is openly available. A Python reader exists (arfie/tagpro-eu-python). — [tagpro.eu FAQ (search snippet)](https://tagpro.eu/?faq); [libraries.io tagpro-eu](https://libraries.io/pypi/tagpro-eu)
- TagProReplays (chrahunt) is a Chrome extension that keeps a replay buffer of the last N seconds (default 30) so a play can be saved after it happens. It has JSON schemas for replay files in `src/schemas/1/` and is built with Browserify, gulp and Karma. GPL-3.0, 20 stars, 468 commits, last push 2023-02-27. — [chrahunt/TagProReplays](https://github.com/chrahunt/TagProReplays); push date from [GitHub search API](https://api.github.com/search/repositories?q=tagpro&sort=stars&order=desc&per_page=60)
- Other replay tools (GitHub search, sorted by updated):
  - psychfan5/Tagpro-Replays-Auto-Recorder: auto-starts recording on report, mod call, ban or mute. Last push 2021-03-28.
  - behindthehoop/tagpro-analytics: replay files to JSON and stats. Last push 2026-08-17.
  - BambiTP/tagpro-replay-archive: catalogue of ranked replays. Last push 2026-12-03.

  — [GitHub search API](https://api.github.com/search/repositories?q=tagpro&sort=updated&order=desc&per_page=100)

### Inferences
- Because official replays are just timestamped socket events, a replay viewer can reuse the live client's event handlers. Record the server-to-client stream once with no view culling, then play it back. This is the cheapest replay design for an event-driven netcode, and worth copying.
- A fixed 60 Hz tick and the sparse snapshot design mean replays stay small: roughly 4 Hz positions plus key-state changes. Faithful playback then depends on re-simulating physics between snapshots, the same way the live client does (inference).

### Gaps
- No official documentation of the `.ndjson` format exists that I could find. The above comes from parsing code.
- The contents of TagProReplays' JSON schema (`src/schemas/1/`) were not read, and its capture method (polling `tagpro.players` vs. hooking the socket) was not confirmed.

---

## 7. Map format (engineering view)

### Takeaway
A TagPro map is a PNG, one pixel per tile with fixed RGB colour codes, plus a JSON sidecar. The JSON holds anything a colour can't express: gate/field states, portal destinations, button-to-gate links (`switches`), marsballs, spawn points, gravity flag and info. The server sends the grid to clients as a column-major `tiles[x][y]` array of numeric IDs. Fractional IDs encode tile state (for example 9.1 for a gate that is on), and later changes stream as `mapupdate {x, y, v}`.

### Cited Findings
- PNG colour to tile ID (tagpro-local `COLOR_TO_TILE`):
  - Structure: `000000` → 0 (empty), `787878` → 1 (wall), `807040` → 1.1, `408050` → 1.2, `405080` → 1.3, `804070` → 1.4 (diagonal walls), `d4d4d4` → 2 (floor).
  - Flags: `ff0000` → 3 (red flag), `0000ff` → 4 (blue flag), `808000` → 16 (yellow flag).
  - Pickups and hazards: `ffff00` → 5 (boost), `00ff00` → 6 (powerup), `373737` → 7 (spike), `ff8000` → 10 (bomb).
  - Buttons and gates: `b97a57` → 8 (button), `007500` → 9 (gate).
  - Team tiles: `dcbaba` → 11 (red), `bbb8dd` → 12 (blue), `dcdcba` → 23 (yellow).
  - Portals: `cac000` → 13 (portal), `cc3300` → 24 (red portal), `0066cc` → 25 (blue portal).
  - Team boosts: `ff7373` → 14 (red), `7373ff` → 15 (blue).
  - Endzones: `b90000` → 17 (red), `190094` → 18 (blue).
  - Potato flags: `ff8080` → 19 (red), `8080ff` → 20 (blue), `656500` → 21 (yellow).
  - `202020` → 22 (gravity well).

  Transparent or unknown pixels become 0. — [tagpro-local engine/mapLoader.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/mapLoader.js)
- JSON sidecar:
  - `fields["x,y"].defaultState` with values `off` → 9, `on` → 9.1, `red` → 9.2, `blue` → 9.3.
  - `portals["x,y"].destination`. Exit-only portals become `"13.1"`, `"24.1"` or `"25.1"`.
  - `switches`, `marsballs`, `spawnPoints` and `gravity` are passed through.
  - `info` holds `{name, author}`.
  - Keys use `"x,y"` tile coordinates with the origin at the top left.

  — [mapLoader.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/mapLoader.js)
- The `map` packet is column-major (`tiles[x][y]`), "matching the real server packet". In replays `mapupdate` is `{x, y, v}` (or an array of them), where the fractional part of `v` encodes state. — [mapLoader.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/mapLoader.js); [tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)
- tagpro.eu uses its own 6-bit tile codes with run-length counts, remapped to constants such as `squareWallTile = 10`, `redFlagTile = 30`, `blueFlagTile = 40`, `spikeTile = 70` and `bombTile = 100`. These differ from the client's IDs. — [tagpro.eu science](https://tagpro.eu/?science)
- Community tools: PeterReid/tagpro-map-editor (JavaScript, last push 2015-04-22) and HammeringThor/MazeKraze (random PNG map generator). — [GitHub search API](https://api.github.com/search/repositories?q=tagpro&sort=stars&order=desc&per_page=60)
- Group "presets" (compact codes starting `gZ`) store custom physics and rule multipliers: acceleration, top speed, bounce, rolling bomb force and distance, gravity well force, juke juice boost %, jump limit, respawn timers and so on. This shows the official server exposes physics scaling per game. — [tagpro-local docs/PRESETS.md](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/docs/PRESETS.md)

### Inferences
- PNG plus JSON means maps can be drawn in any paint program and diffed as images, which is a big part of why TagPro grew a large map-making community. The JSON keeps the logic links (buttons to gates, portal pairs) out of the image. This is a good, simple pattern for an original game.

### Gaps
- The official in-browser map editor's internals and its export format version were not researched (the official editor is not open source as far as I found).

---

## 8. Open-source clones, recreations and tools

### Takeaway
There is **one** substantial open recreation: BambiTP/tagpro-local, active in 2026. It is a reverse-engineered server for the real client and the richest single technical reference, but it bundles official assets. Everything else is tooling: dormant bots (2014–2019), replay and stats tools (several active in 2026), userscripts, and a 2015 map editor. No standalone "TagPro-like" open-source game with original assets turned up. The closest comparable open projects are HaxBall clones.

### Cited Findings
TagPro-specific repositories. Push dates come from the GitHub search API on 2026-12-04 ([by stars](https://api.github.com/search/repositories?q=tagpro&sort=stars&order=desc&per_page=60), [by updated](https://api.github.com/search/repositories?q=tagpro&sort=updated&order=desc&per_page=100), [clone/physics query](https://api.github.com/search/repositories?q=tagpro+clone+OR+tagpro-like+OR+tagpro+physics+OR+tagpro+game&sort=updated&order=desc&per_page=50)).

| Repo | Stack | Last push | Status | What it reveals / usefulness |
|---|---|---|---|---|
| [BambiTP/tagpro-local](https://github.com/BambiTP/tagpro-local) | Node, Express 5, socket.io 4.8, vendored Box2DWeb | 2026-10-22 (65 commits) | Active | Real client plus a rewritten server. Physics constants "from the client's prediction code", the 60 Hz accumulator loop, the full socket event list, `p` packet shape, view culling, map loader, presets. Physics values refitted Oct 2026 against 16 ranked replays (residual SD about 0.02 m/s). **Highest value for netcode and physics. Do not reuse its assets.** |
| [BambiTP/tagpro-timeline](https://github.com/BambiTP/tagpro-timeline) | Node 20+, browser page | 2026-10-29 | Active | Parses official `.ndjson` replays into events, keypresses and positions. **Best documentation of the replay format.** |
| [BambiTP/tagpro-replay-archive](https://github.com/BambiTP/tagpro-replay-archive) | HTML | 2026-12-03 | Active | Catalogue of ranked replays, a source of test data. |
| [behindthehoop/tagpro-analytics](https://github.com/behindthehoop/tagpro-analytics) | HTML/JS | 2026-08-17 | Active | Replay to JSON and stats. |
| [chrahunt/TagProReplays](https://github.com/chrahunt/TagProReplays) | JS (Browserify, gulp) Chrome extension | 2023-02-27 | Dormant | Client-side rolling replay buffer and JSON schema. Useful as a design for client-side clip capture. |
| [chrahunt/tagpro-navmesh](https://github.com/chrahunt/tagpro-navmesh) | JS | 2015-06-06 | Dead | Navmesh generation from TagPro maps for bots. |
| [ylambda/tagpro-bot](https://github.com/ylambda/tagpro-bot) | Node, socket.io-client | 2014-07-02 | Dead | Headless bot library: gets a session, connects via socket.io (`connect(uri, session)`), emits `name` and `chat`. Shows early headless socket access. |
| [chauncy-crib/tagprobot](https://github.com/chauncy-crib/tagprobot) | JS, webpack | 2019-04-16 (754 commits) | Dead | AI bot with a `simulation` folder. Internals not read. |
| [sflem1993/tagpro-bot](https://github.com/sflem1993/tagpro-bot) | JS | 2023-01-07 | Dormant | 4v4 bot. |
| [steppin/some_bot](https://github.com/steppin/some_bot) | Python | 2021-10-04 | Dormant | Helper bot. |
| [Nick-Riggs/tagpro-addons](https://github.com/Nick-Riggs/tagpro-addons) | JS | 2021-04-02 | Dormant | Community client mods under the creator's account. |
| [PeterReid/tagpro-map-editor](https://github.com/PeterReid/tagpro-map-editor) | JS | 2015-04-22 | Dead | Map editor (PNG and JSON). |
| [HammeringThor/MazeKraze](https://github.com/HammeringThor/MazeKraze) | — | — | — | Random PNG map generator. |
| [keratagpro/tagpro-balls-3d](https://github.com/keratagpro/tagpro-balls-3d) | JS, THREE.js | 2016-02-22 | Dead | Shows renderer hook points (`createBallSprite` and so on). |
| [wilcooo/TagPro-SoundPacks](https://github.com/wilcooo/TagPro-SoundPacks) and other wilcooo scripts (Deciseconds, SlimeSpotter, Komacro) | JS | 2018–2019 | Dead | Sound names, userscript patterns. |
| [JJJollyjim/tagpro-mod-manager](https://github.com/JJJollyjim/tagpro-mod-manager), [JJJollyjim/SpectaBot](https://github.com/JJJollyjim/SpectaBot) | CSS, CoffeeScript | 2014 | Dead | Texture and mod manager; auto-spectating bot for scripting. |
| [TagproMLTP/TagproScriptsWhitelist](https://github.com/TagproMLTP/TagproScriptsWhitelist) | JS | 2016-01-21 | Dead | Competitive script policy. |
| tagpro.eu ([format](https://tagpro.eu/?science)) + [tagpro-eu-python](https://libraries.io/pypi/tagpro-eu) | PHP site, Python reader | (site live) | Active site | 60 fps event format, open match data. |
| 2026 community tools: [Tumblewood/tagpro-reference](https://github.com/Tumblewood/tagpro-reference) (stats site, 2026-10-30), [notevenmex/tagpro-matchmaking](https://github.com/notevenmex/tagpro-matchmaking) (2026-10-28), [erikasdratini/capcast-tagpro-scoreboard](https://github.com/erikasdratini/capcast-tagpro-scoreboard) (OBS overlay, 2026-11-12), [OneCalledSyn/Tagpro-Research](https://github.com/OneCalledSyn/Tagpro-Research) (2026-11-17), [BambiTP/GLTP](https://github.com/BambiTP/GLTP) (gravity leaderboard, 2026-11-11), [gryff6/Tagpro-AI-Slop-Userscripts](https://github.com/gryff6/Tagpro-AI-Slop-Userscripts) (2026-10-13) | various | 2026 | Active | Show the community is still active in late 2026. Low value for engine design. |
| [BambiTP/TagproOpen](https://github.com/BambiTP/TagproOpen) | JS | 2026-11-11 | Unknown | No description. Has a Pages site; contents not checked. |

Comparable open-source browser ball games (HaxBall family):
- HaxBall itself is written in Haxe (closed source). — [haxball.com/about](https://haxball.com/about) (via search snippet)
- kinetic_ball: Rust, Bevy, **Rapier2D** physics, **Matchbox (WebRTC P2P)** networking. MIT, "inspired by HaxBall". — [ecosyste.ms: anibalanto/kinetic_ball](https://awesome.ecosyste.ms/projects/github.com%2Fanibalanto%2Fkinetic_ball)
- haxhtml5: open-source HaxBall implementation; Node server, clients over WebSockets. — [dugokontov/haxhtml5](https://github.com/dugokontov/haxhtml5)
- Soccer.js: open-source HaxBall clone in ES6. — [Mati365/Soccer.js](https://github.com/Mati365/Soccer.js)
- open-hax: HaxBall open-source clone. — [relatedrepos: erasmo-marin/open-hax](https://relatedrepos.com/gh/erasmo-marin/open-hax)

### Inferences
- For "feel" research, the most useful pair is tagpro-local's `engine/constants.js` and `engine/game.js` (to read, not copy) together with real `.ndjson` replays parsed by tagpro-timeline. With those, a developer can measure their own game's acceleration curves and collision response against real TagPro motion data.
- The bot projects are mostly dead, and none surfaced documented physics constants on their landing pages.

### Gaps
- No standalone open-source TagPro-like game with original assets was found. The GitHub "clone" queries returned only tagpro-local. The full truncated search results (300k+ characters) were not read past the first 100k, so smaller repos may have been missed.
- HaxBall clones' netcode details (tick rates, interpolation) were not read; only stack-level facts are given.

---

## 9. Engineering choices a 2026 developer would likely make to recreate this feel

### Takeaway
The evidence points to a deliberately simple design: an authoritative server at a fixed 60 Hz, a shared deterministic-ish Box2D on client and server, and key-state broadcast with sparse snapshots plus collision-triggered corrections. A modern recreation would most likely keep that structure and swap in current libraries. The library choices below are partly my inference and are labelled.

### Cited Findings
- A 2026 recreation (tagpro-local) kept Node, Socket.IO 4 and the original Box2DWeb build, using a fixed 1/60 accumulator with a 10-step catch-up cap and `setTimeout(…, 4)` scheduling. It tuned values against real replays with in-repo tools (`tools/repro`). — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js); [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)
- The same project restricts client-authoritative "local trust" to modes without ball-to-ball collisions, because shared collisions can't be resolved fairly when clients own positions. That is an argument for staying server-authoritative in a contact game. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- A comparable modern HaxBall-like project chose Rust, Bevy, Rapier2D and WebRTC P2P (Matchbox). — [kinetic_ball](https://awesome.ecosyste.ms/projects/github.com%2Fanibalanto%2Fkinetic_ball)
- Movement in TagPro is velocity-added-per-tick with a per-axis cap, not force-based. Applying the movement after the world step matters for matching replays. — [game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)
- Key constants for the physics researcher (from tagpro-local, Box2D metres, 1 m = 100 px):
  - Ball: `MAX_SPEED 2.5` (250 px/s per axis), `ACCEL 0.025` per tick, `LINEAR_DAMPING 0.5`, `ANGULAR_DAMPING 0.5`, `BALL_RESTITUTION 0.2`, `BALL_FRICTION 0.5`, `BALL_DENSITY 1`. Walls: restitution 0.2, friction 0.5.
  - Speed modifiers: `JUKE_JUICE_BONUS 0.006`, `TEAM_TILE_BONUS 0.012`, `TEAM_TILE_MAX_SPEED 5`, `BOOST_SPEED 7.5`, `TOP_SPEED_MAX 3.5`.
  - Explosions and pushes: `BOMB_RADIUS 2.8` / `STRENGTH 3.90`, `ROLLING_BOMB_RADIUS 1.70` / `3.31`, `POP_RADIUS 1.4` / `1.56`, `PORTAL_RADIUS 1.6` / `1.36`, `GRAVITY_WELL_RANGE 2.6` / `FORCE 0.06`.
  - Gravity mode: `GRAVITY_Y 4.9`, `JUMP_SPEED 4.4`.
  - Timing: `GRAB_INVINCIBLE_MS 250`.
  - Defaults: player respawn 3000 ms, boost respawn 10000 ms, bomb 30000 ms, powerup 60000 ms, powerup duration 20000 ms, time limit 6 min.

  — [constants.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js); [PRESETS.md](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/docs/PRESETS.md)

### Inferences
These are my own inferences, not sourced claims:
- **Physics:** use a fixed 60 Hz step in a Box2D-family engine shared by client and server. Planck.js (JS rewrite of Box2D) or Box2D v3 via WASM are the natural modern successors to Box2DWeb. Rapier2D (WASM) is also an option, as kinetic_ball shows. Expect to retune constants, because solver differences change how bounces and wall slides feel.
- **Netcode:** keep TagPro's pattern. Clients send key edges with sequence numbers. The server broadcasts key states plus sparse snapshots (about 4 Hz) and immediate corrections on collisions. Clients predict all balls locally and blend corrections. Plain WebSockets, or Socket.IO, or a framework such as Colyseus, are enough. WebTransport or WebRTC data channels could cut head-of-line blocking on lossy links, but TagPro shows a TCP WebSocket is acceptable for this genre.
- **Rendering:** a 2D sprite renderer (PixiJS v8, whose v8.16 added an experimental Canvas fallback; [PixiJS blog](https://pixijs.com/blog/8.16.0)) on a fixed logical viewport about 1280×800. Use 40 px tiles, atlas-based skins so texture packs work, and splat decals.
- **Replays:** log the server-to-client event stream as `[ms, event, payload]` NDJSON from an un-culled "recorder" view, and replay it through the normal client.
- **Maps:** PNG plus JSON sidecar with fixed colour codes.

### Gaps
- I found no first-hand community discussion (r/TagPro, HTML5GameDevs) recommending specific 2026 libraries for a TagPro-like game. Reddit pages were unreachable (403). The library suggestions above are inference only.
- No measured data on how much client-side prediction error or latency the original tolerates before the feel degrades.
