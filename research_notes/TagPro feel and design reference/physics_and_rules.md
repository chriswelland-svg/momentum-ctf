# TagPro core movement physics, controls and game rules (numbers-first)

Source-quality legend used below:
- **OFFICIAL**: tagpro.koalabeast.com (homepage, release notes) or the game's own group-settings defaults as exposed in the client.
- **RE (reverse-engineered)**: values hard-coded by community bots or clones that read the client or server code, or fitted to replay data.
- **MEASURED**: players timing or measuring in game.
- **WEAK**: unofficial guide sites or encyclopedias with no cited source.

Unit conventions: TagPro runs on Box2D-style units. **1 TPU ("TagPro unit", a Box2D metre) = 100 px = 2.5 tiles. 1 tile = 40 px.** Physics is stepped at **60 frames/s**.

Note on access: the r/TagPro wiki "physics" page (https://www.reddit.com/r/TagPro/wiki/physics) is the community's canonical physics write-up. Reddit, its mirrors, the Wayback Machine and the TagPro Fandom wiki could not be fetched during this research, so that page is cited only through search-engine snippets and through code that links to it. The core numbers below come from source code that cites it.

## Controls and input mapping

### Takeaway
TagPro has only directional movement (arrow keys or WASD) plus one action key, Spacebar, which currently fires the Rolling Bomb powerup. There is no shooting, jumping, dashing or aiming in standard play. Input is 4-directional per axis (8 directions in total) and is **not normalized**: each axis gets the full acceleration and its own speed cap, so diagonal movement accelerates about 1.41x faster and tops out about 1.41x faster than straight movement.

### Cited Findings
- The official homepage key diagram lists **Movement: arrow keys; Scoreboard: Esc; All chat: Enter; Team chat: T; Activate Rolling Bomb: Spacebar**. Its key-remapping panel lists Space, Up, Left, Down, Right and Slash; Slash has a camera icon whose function the page doesn't explain. (OFFICIAL, current as of Dec 2026) — [TagPro homepage](https://tagpro.koalabeast.com/)
- Players steer with WASD or the arrow keys. (WEAK) — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- Movement is applied per axis with no normalization. Each frame, `if (left && vx > -maxSpeed) vx -= accel; if (right && vx < maxSpeed) vx += accel;` and likewise for up/down. The speed cap is checked **per axis**, and only as a condition for adding more acceleration; it is not a hard clamp on velocity. (RE, 2026 TagPro clone) — [BamBall shared/movement.js](https://github.com/BambiTP/BamBall/blob/HEAD/shared/movement.js)
- An independent bot model also computes acceleration separately per axis from the left/right and up/down key pairs (opposite keys cancel to 0) and clamps per axis. (RE) — [chauncy-crib/tagprobot-ml python/state/ball.py](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py)
- An unofficial guide says diagonal movement gives faster acceleration and a higher top speed. (WEAK, 2026) — [TagPro Nexus Hub physics guide](https://tagpro-nexus-hub.lovable.app/guides/physics)
- Spacebar has had other uses. A 2023 r/TagPro thread reported that Rolling Bomb could not be triggered with spacebar on Halloween event maps, and that a group setting toggles the RB behaviour in private games. A community update describes a group setting where spacebar with Juke Juice gives a small boost in the direction of travel and consumes the JJ. Both reached me only as search snippets, not full pages. (WEAK) — [r/TagPro thread via search, Apr 2023](https://www.reddit.com/r/TagPro/comments/12hyjvp/)
- Gravity mode (with a jump key) existed only as a group or test-server mode: "Jump Strength −0.5", "Gravity Force 4.9", "Jump Amount 2". It is not part of standard play. (OFFICIAL-adjacent: group settings scraped by a 2016 userscript for the test server) — [TagPro Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js)

### Inferences
- Deliberately absent: shooting, jumping, abilities on cooldown, sprint and mouse aim. The whole skill ceiling comes from momentum management, positioning and timing. The only discrete action is spending a Rolling Bomb, which in older versions was automatic.
- If your game normalizes diagonals, it will feel different from TagPro. The per-axis cap gives a diagonal top speed of 2.5·√2 ≈ **3.54 TPU/s (354 px/s)** against 2.5 TPU/s straight. "Go diagonal" is a real speed technique in the original.

### Gaps
- I could not confirm from an official source that WASD is enabled by default today. The homepage diagram shows only the arrow keys, while Wikipedia says both.
- The Slash key's function is not documented on the page (it might be a screenshot or camera toggle).

## Physics engine and core movement constants

### Takeaway
TagPro behaves like a Box2D circle on a frictionless floor with linear damping. **Ball radius 19 px (0.19 TPU), tile 40 px, 1 TPU = 100 px, 60 Hz step, acceleration 0.025 TPU per frame (1.5 TPU/s² = 150 px/s²), per-axis top speed 2.5 TPU/s (250 px/s), linear damping 0.5, density 1, restitution 0.2, friction 0.5.** Two independent reverse-engineering sources, years apart, agree on accel, top speed and damping.

### Cited Findings
- `maxSpeedMPS = 2.5` (metres per second), `accelerationMPF = 0.025` (metres per frame), `tilesPerMeter = 2.5`, `FPS = 60`. The code comments say "ACCEL = 3.75 tiles/second^2 = 150 pixels/second^2", "MAX_SPEED = 6.25 tiles/second = 250 pixels/second", and `DAMPING_FACTOR = 0.5`: "Every frame, current velocity is multiplied by (1 - step * damp) = (1 - (1/60) * 0.5) = 0.992". (RE, TagPro bot) — [chauncy-crib/tagprobot src/control/constants.js](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js)
- The same bot's simulator uses damping coefficient `b = 0.50`, with acceleration clipped to ±150 px/s² and velocity to ±250 px/s. (RE) — [tagprobot simulation/src/physics.py](https://github.com/chauncy-crib/tagprobot/blob/HEAD/simulation/src/physics.py)
- The bot's successor ML model hard-codes `max_speed = 250` px/s, `default_accel = 150` px/s², `damping_coefficient = 0.5` and `radius = 19` px. Its update rule is `v += (a − v·0.5)·dt`, and it points to the r/TagPro physics wiki for details. (RE) — [tagprobot-ml ball.py](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py)
- A 2026 clone states "TagPro values converted from TPU to tiles (1 TPU = 2.5 tiles)": `radius 0.475` tiles (= 19 px), `density 1` ("TagPro server fixture: { density: 1 }"), `friction 0.5`, `restitution 0.2`, `linearDamping 0.5`, `angularDamping 0.5`, `accel 0.0625` tiles/frame ("1.5 TPU/s^2 = 0.025 TPU/frame"), `maxSpeed 6.25` tiles/s ("2.5 TPU/s"), `playerRespawn 3000`. (RE) — [BamBall engine/gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js)
- The clone uses Box2DWeb 2.1a.3: `world.Step(1/60, 8 velocity iterations, 3 position iterations)`, zero gravity (top-down), `allowSleep = false`, and `bullet = true` (continuous collision, so fast balls don't tunnel into spikes). The authors note this is their implementation choice. (RE) — [BamBall shared/box2dBody.js](https://github.com/BambiTP/BamBall/blob/HEAD/shared/box2dBody.js); [BamBall engine/physicsWorld.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/physicsWorld.js)
- The r/TagPro physics wiki describes the game as a simulation of balls rolling on a floor, or pucks gliding on ice. It gives the Juke Juice acceleration as about **1.86 TPU/s²** and says max speed doubles on team tiles. (Community wiki; seen only as a search snippet) — [r/TagPro wiki: physics](https://www.reddit.com/r/TagPro/wiki/physics)
- Tile size is 40 px: the bot uses `PPTL` (pixels per tile length) with 6.25 tiles/s = 250 px/s, and the clone uses `TILE_SIZE` 40. (RE) — [tagprobot constants.js](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js); [BamBall engine/tiles/physicsData.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/physicsData.js)
- A student presentation reported acceleration of ".22 blocks/second^2", measured by holding a key until full speed. This **conflicts** with the 3.75 tiles/s² figure from the code-derived sources. It was an informal measurement and probably measured average speed gain over the whole slow approach to the cap, not the instantaneous acceleration. (MEASURED, low quality) — [Prezi: The Physics of TagPro](https://prezi.com/rkmy-gshwilc/the-physics-of-tagpro/)
- The group lobby exposes "Physics" multipliers **Acceleration (default 1)**, **Top Speed (default 1)** and **Bounciness (default 1)**. This confirms the three tunables are a single acceleration, a top speed and a restitution. (OFFICIAL defaults, as scraped in 2016) — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js)

### Inferences
- **Per-frame update to reproduce the feel** (synthesized from the sources above; 60 Hz, units TPU):
  ```
  for each axis:  if key_neg && v > -MAX: v -= ACC ;  if key_pos && v < MAX: v += ACC
  v *= (1 - 0.5/60)          // Box2D 2.1 linear damping, factor 0.991667
  then Box2D step (collisions, restitution 0.2, friction 0.5)
  ACC = 0.025 TPU/frame, MAX = 2.5 TPU/s, radius 0.19 TPU, density 1 (mass = π·0.19² ≈ 0.113)
  ```
- **Derived feel numbers.** I simulated the update above myself; these are not from a source.
  - From rest, holding one key: 50% of top speed in **1.10 s**, 90% in **2.82 s**, 99% in **3.57 s**. Distance covered is 0.65 TPU (≈1.6 tiles) in the first second and 2.2 TPU (≈5.5 tiles) in two seconds.
  - At "top speed" the ball oscillates between **2.48 and 2.50 TPU/s**, because the cap only gates when acceleration is added.
  - Without the cap, damping alone would allow a terminal speed of 0.025·k/(1−k) ≈ **2.98 TPU/s**, so the cap does bind.
  - Coasting with no keys: speed halves every **1.39 s**, and the ball glides about **4.9 TPU (≈12 tiles)** from full speed before effectively stopping.
  - Holding the opposite key at full speed: stops in **1.22 s** after sliding **≈3.4 tiles**. A full reversal to 90% speed the other way takes about **4.0 s**.
  - This long build-up, long glide and slow reversal is the "ice/puck" feel. A copy with snappier acceleration will not feel like TagPro.
- The angular damping of 0.5 and contact friction of 0.5 mean the ball spins up when it rubs walls or other balls, so part of the tangential speed becomes spin.

### Gaps
- No official developer statement of the constants was found. The values come from bots and clones that read the client or server code, and their mutual agreement is the main evidence.
- No source said whether the base values changed over TagPro's history (2013 to 2026). Physics changes would most likely appear in old release notes that weren't reachable.
- I could not confirm the exact Box2D version or port TagPro uses. The clone uses Box2DWeb 2.1a, and the bot's "(1 − dt·damping)" comment matches Box2D 2.1-style damping. Box2D 2.4+ uses 1/(1+dt·c) instead, which is nearly identical at these values.

## Speed and acceleration modifiers: powerups, team tiles, boosts, Mars Ball

### Takeaway
- **Juke Juice:** about +24 to 25% acceleration (0.031 TPU/frame, 1.86 TPU/s²), with the same top speed.
- **Team tiles:** top speed doubles to 5 TPU/s and acceleration rises about +48 to 50%, but only when you are not carrying a flag.
- **Boosts:** set your speed to about **3× top speed (7.5 TPU/s = 750 px/s)** along your current direction of travel.
- **Top Speed powerup:** retired.
- **Mars Ball:** a big, heavy, uncontrolled ball about twice the size of a player.

### Cited Findings
- **Juke Juice (JJ):** `jukeJuiceAccel 0.0775` tiles/frame against base 0.0625, which is ×1.24 (0.031 TPU/frame = 1.86 TPU/s²), with `jukeJuiceMaxSpeed 6.25` tiles/s, the same as base. (RE) — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js). This matches the r/TagPro wiki's "1.86 TPU/s²" (via [search snippet](https://www.reddit.com/r/TagPro/wiki/physics)).
- **Conflict:** tagprobot-ml uses ×1.25 for JJ, ×1.50 for a team tile, and ×1.75 for JJ plus a team tile. A physics write-up seen in search also says JJ "increases the acceleration with 25%". — [tagprobot-ml ball.py](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py). BamBall uses 1.24×, 1.48× and 1.72×, stacking the bonuses additively ("real TagPro sums percentage bonuses ... 1.24x + 1.48x − 1 = 1.72x") — [BamBall engine/playerLifecycle.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/playerLifecycle.js). The 1.24 figure matches the wiki's 1.86 exactly; 1.25 looks like a rounding.
- **Team tiles:** `teamTileAccel 0.0925` tiles/frame (×1.48, i.e. 0.037 TPU/frame) and `teamTileMaxSpeed 12.5` tiles/s (5 TPU/s, double the base) — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js). tagprobot-ml doubles max velocity on a team tile and applies the team-tile accel bonus only when `not self.has_flag`, so flag carriers get no team-tile bonus — [tagprobot-ml ball.py](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py). The unofficial guide agrees that team tiles double max speed and add acceleration, but not while carrying a flag — [Nexus Hub physics](https://tagpro-nexus-hub.lovable.app/guides/physics).
- **Boosts (speed pads):** the clone's `boostMultiplier: 3` is annotated "TagPro server: speedpadModifier". Its boost sets speed magnitude to `maxSpeed × 3` along the current velocity direction, and does nothing if the ball is already faster than that. Neutral boosts work for everyone; red and blue boosts work only for that team. — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js); [BamBall engine/physicsHelpers.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/physicsHelpers.js); [BamBall engine/tiles/tileLogic.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/tileLogic.js). The unofficial guide also says "About 3× normal speed along your current heading" — [Nexus Hub physics](https://tagpro-nexus-hub.lovable.app/guides/physics). The group setting "Boost Power" (`speedpadModifier`) defaults to "1", so the lobby value is probably a multiplier on the server's base — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js).
- **Top Speed powerup:** in the 2016 group settings, "Top Speed" is a selectable powerup that **defaults to false** (disabled), while Juke Juice, TagPro and Rolling Bomb default to true — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js). Wikipedia describes it in the past tense as raising the player's maximum velocity — [Wikipedia](https://en.wikipedia.org/wiki/TagPro). The clone still has a `PupSpeed` tile id (6.4) — [BamBall physicsData.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/physicsData.js).
- **Mars Ball:** "a large and heavy ball twice the size of the player", worth 3 points when pushed into the other team's flag (r/TagPro wiki "history/events", via search snippet; listed there as a former or rare mode) — [r/TagPro wiki history/events](https://www.reddit.com/r/TagPro/wiki/history/events). Wikipedia says no user controls it; it moves through game physics (bombs, buttons and so on) and players pushing it — [Wikipedia](https://en.wikipedia.org/wiki/TagPro). The Sept 30, 2026 release notes still mention Mars Ball: the siren was removed, the mechanic that let Mars Balls award returns was removed, and its behaviour was cleaned up. (OFFICIAL) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- **Explosion impulses**, as group-setting defaults (OFFICIAL defaults on the 2016 test server; ranges probably in tiles):

  | Explosion | Force | Range |
  |---|---|---|
  | Bomb | 5 | 7 |
  | Rolling Bomb | 3 | 5 |
  | Portal boost | 1 | 4 |
  | Red/Blue pop | 1 | 3.5 |

  — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js). The clone uses radius 7, 5, 4 and 3.5 tiles with strengths 1.25, 0.75, 0.25 and 0.6175. The bomb strength is annotated "TagPro server: explosionTypes.BOMB maxForce", and the pop-explosion values were fitted from real replay data (radius 3.509, R² ≈ 1.0). Each explosion adds `strength × (radius − distance)` to velocity, directed away from the centre — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js); [BamBall physicsHelpers.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/physicsHelpers.js).

### Inferences
- A boost to 7.5 TPU/s decays back to 2.5 TPU/s in about **2.2 s** and covers about **25 tiles** while doing so. It carries the ball across a large part of a map (simulated from the model above).
- Team tiles without JJ: with acceleration 0.037 TPU/frame and damping 0.5, the terminal speed is only about **4.40 TPU/s**, so the doubled 5 TPU/s cap is never actually reached (simulated). With JJ plus a team tile (0.043 TPU/frame) the ball reaches about 5.0 TPU/s, after roughly 4.2 s to 90%. Treat this as a model consequence that hasn't been checked in game.
- JJ cuts the time to 90% of top speed from 2.82 s to **1.88 s** (simulated). Its value is sharper jukes and reversals, not a higher top speed.
- The explosion force units are inconsistent between the group settings and the clone. The ratios agree (bomb : rolling bomb : portal = 5 : 3 : 1 = 1.25 : 0.75 : 0.25). The clone's fitted pop strength of 0.6175 is close to 0.25 TPU × 2.5 tiles/TPU = 0.625, which suggests the server's base strength is about 0.25 × force in TPU units. Treat the absolute magnitudes as uncertain.

### Gaps
- No source gave exact Mars Ball radius, density or mass. "Twice the size" suggests a radius of about 38 to 40 px.
- I could not confirm that a TagPro boost *sets* speed to 3× top speed rather than adding a fixed impulse. The evidence is the clone's code annotated with the server's variable name, plus a weak guide. No source covered how boosts behave when you hit them standing still; the clone does nothing below a near-zero speed.
- No current source covered Top Speed powerup values (new max speed, duration).

## Collisions and surfaces

### Takeaway
Ball-to-ball and ball-to-wall contacts are **low-bounce**. Ball restitution is 0.2, and Box2D combines restitution with max(), so wall bounces also return about 20% of normal speed. Friction 0.5 makes balls grip and spin against walls and each other. Walls are 40 px squares plus 45° diagonal half-tiles. Spikes are solid 28 px circles that pop you on touch.

### Cited Findings
- Ball fixture: `friction 0.5`, `restitution 0.2`, `density 1`. Walls use `wallRestitution 0`, `wallFriction 0.2` (Box2D defaults). Per the clone's comments, "Box2D combines restitution as max(ball, wall) and friction as sqrt(ball * wall)". (RE) — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js)
- Tile geometry, mirroring TagPro's numeric tile ids:
  - wall (1): a 40 px square
  - 45° diagonal walls (1.1–1.4): triangles
  - spike (7): a **solid** circle 28 px in diameter
  - flags, boosts, bombs and powerups: 30 px circular *sensors*
  - button (8): a 16 px sensor
  - gates (9.x) and team tiles (11, 12): 40 px square sensors

  (RE) — [BamBall engine/tiles/physicsData.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/physicsData.js)
- Group lobby "Bounciness" multiplier defaults to 1. (OFFICIAL defaults) — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js)
- **Conflict:** an unofficial guide claims "Balls collide elastically", with the faster ball shoving the slower one. This contradicts restitution 0.2. — [Nexus Hub physics](https://tagpro-nexus-hub.lovable.app/guides/physics)
- Popping a ball causes an invisible explosion at that spot that shoves nearby balls (the "poost"). (WEAK) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [Nexus Hub physics](https://tagpro-nexus-hub.lovable.app/guides/physics)
- Rolling Bomb change on Sept 30, 2026: when a rolling bomb is defused by contact, momentum now applies to players with no momentum, so a carrier standing still now moves from the bump. (OFFICIAL) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- In the clone, a tag between enemies is resolved *after* the physics step, so the bump impulse still applies before the pop. Popping inside the contact callback made tags look as if the balls passed straight through each other. (RE, implementation note) — [BamBall engine/tiles/tileHandlers.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/tileHandlers.js)

### Inferences
- With equal masses and restitution 0.2, a head-on bump mostly *transfers* momentum (the hit ball takes off, the hitter nearly stops) instead of both bouncing apart. This is what makes body-blocking and "pushing" the flag carrier meaningful.
- The combined wall friction is √(0.5 × 0.2) ≈ 0.32. Because the ball can rotate, sliding along a wall converts some tangential speed into spin. Hitting a wall at an angle loses most of the normal component (restitution 0.2) but keeps most of the tangential one, so the ball "hugs" walls. 45° tiles redirect speed smoothly instead of killing it.
- No source showed separate sticky or slippery floor surfaces in standard TagPro. The floor has no friction beyond global linear damping; the clone's `floorFriction` (default 0) is its own addition.

### Gaps
- No primary source (only the clone) gives the server's wall fixture friction or restitution, and the TagPro team never published collision tuning.
- No source documented corner-case behaviour such as balls getting stuck in 1-tile gaps or "wall pops".

## Tagging, popping, respawn and flag return

### Takeaway
You pop when an enemy touches you while you carry a flag, when you touch a spike, when you hit an enemy-coloured or green gate, or when an enemy with the TagPro powerup touches you. Popping returns the flag to its base, creates a small explosion, and **respawns you after 3 s**. A fresh flag carrier gets **250 ms of invulnerability**. Two carriers touching both pop.

### Cited Findings
- Touching a flag carrier pops them. The flag goes back to its base, an invisible explosion happens where the ball popped, and the popped ball respawns. If both flag carriers touch, both pop and both flags reset (unless one has a Rolling Bomb). In Neutral Flag mode, the popper takes the flag; if an element (spike, gate) pops the carrier, the flag resets to the centre. (WEAK but consistent with the code) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- Enemy-contact rules in the clone:
  - One player has TagPro: the other pops (`tagproPop`).
  - Both have TagPro: nothing happens, unless either is carrying a flag, in which case both pop.
  - Both carry flags: both pop.
  - Only one carries a flag: the carrier pops.
  - Same-team contact never pops.

  (RE) — [BamBall engine/tiles/tileLogic.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/tileLogic.js). **Possible conflict:** Wikipedia says "A TagPro carrier touched by an enemy causes both players to pop" — [Wikipedia](https://en.wikipedia.org/wiki/TagPro). This may refer to two TagPro holders, which would match the clone.
- Spikes and gates pop the player. A gate takes the colour of whichever team has more players on its button(s) and reverts to its default state a set time (`switchTimer`) after the last player leaves. A button can also set off linked bombs. (RE) — [BamBall engine/gateLogic.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gateLogic.js); [BamBall tileHandlers.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/tileHandlers.js)
- **Respawn time 3000 ms** (group default "Players: 3000"). (OFFICIAL defaults) — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js); the clone matches with `playerRespawn: 3000` — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js)
- **Flag-carrier invulnerability after grab: 250 ms** (group setting "FC Invulnerability", `afterPickupInvulnerability`, default '250'). (OFFICIAL defaults) — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js). The clone applies the same 250 ms against every pop cause — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js)
- In the clone, respawn is "a dead stop: no carried momentum, no spin", at a random point from the team's spawn pool. (RE) — [BamBall engine/playerLifecycle.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/playerLifecycle.js)
- The default respawn timer display ("Pizza" instead of "Blink" for new users) changed on Oct 14, 2026; this is cosmetic. (OFFICIAL) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Rolling Bomb: when its holder touches an enemy, the enemy and all other nearby players, friend or foe, are pushed away, with no effect on the holder; it detonates to save the holder from death. Today it is **activated with Spacebar**. (WEAK and OFFICIAL respectively) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [TagPro homepage](https://tagpro.koalabeast.com/)

### Inferences
- Regrabbing is a core tactic because popping a carrier immediately returns the flag to base: a teammate parked on the enemy flag tile grabs it again at once. Wikipedia and community material describe this.
- A design that copies TagPro needs a short grab-invulnerability window (250 ms), or defenders sitting on the flag will instantly pop every grabber.

### Gaps
- I could not confirm official respawn-location rules (designated spawn tiles versus "near own flag").
- I found no invulnerability window after respawning.
- No current official description of the TagPro powerup's exact interaction rules was found.

## Match rules and modes

### Takeaway
The standard format is **4v4** capture-the-flag on tile maps. You score by bringing the enemy flag to your own flag's base, and you **cannot cap while your own flag is held**. Classic lobby defaults are a **12-minute limit and first to 3 caps**. Wikipedia currently describes **6-minute games ending at a 3-cap lead** (this conflicts; see below). Ties go to **sudden-death overtime**, where the first cap wins, flag carriers get Juke Juice automatically, and respawn penalties grow.

### Cited Findings
- Up to 4 players per team, 8 per game. You score by returning to your own flag's home location; a team cannot score while the enemy holds its flag and must pop the enemy carrier first. (WEAK) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- Wikipedia: "Games last up to 6 minutes", won by reaching a 3-point differential. If time expires tied, sudden death begins: one cap wins, flag carriers automatically get Juke Juice, and all players face increasing death penalties (longer spawn times). Undated. (WEAK) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- **Conflict:** group lobby defaults are **Time Limit 12** (minutes) and **Cap Limit 3**. (OFFICIAL defaults as of Jan 2016) — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js). The 2026 clone defaults to 5 minutes, score limit 3, overtime on and mercy rule off — [BamBall engine/matchSettings.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/matchSettings.js). A TagPro Future Group community update says map-testing games default to 10 minutes with no mercy rule (search snippet). The Sept 30, 2026 release notes say turning off Map Testing Mode restores the duration and mercy-rule settings to defaults, which confirms a "mercy rule" setting exists today (OFFICIAL) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Since 2024–2026, public play is split into **Casual** and **Ranked** queues with their own match generation and team balancing. There are Tagcoin rewards (for example +50 for switching teams to balance), and replay filters separate Ranked, Casual and minigames. (OFFICIAL release notes and TPFG community updates) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes); [TPFG community update #27, Jul 2024 (via search)](https://www.reddit.com/r/TagPro/comments/1duh16n/)
- **Neutral Flag:** one contested flag, carried to your team's coloured end zone, usually on the far side of the map. The popper takes the flag; an element pop resets it to the centre. (WEAK) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro). Nov 24, 2026: refreshing the page while in a neutral-flag end zone awards a capture to the enemy team; hold-time calculations are now exact (OFFICIAL) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- **Mars Ball:** push the Mars Ball into the other team's flag for 3 points, which was enough to win a public game. It is listed as a former or rare mode but was still being patched in Sept 2026. (Community wiki via search; OFFICIAL notes) — [r/TagPro wiki history/events](https://www.reddit.com/r/TagPro/wiki/history/events); [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Other lobby or test modes: Gravity, Weird Shapes, Free-for-All/Deathmatch, Ghost Mode, Potato (a timer setting) and selectable powerups. These are not standard play. — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js)

### Inferences
- The time limit seems to have shifted from the classic 12 minutes / first to 3 to shorter, mercy-rule public games (Wikipedia's 6 minutes / 3-cap lead). Treat 12 min / 3 caps as the historical "classic" and roughly 6 min with a 3-cap mercy rule as a plausible current public setting. Confirm before quoting it as current.
- Ties without overtime appear impossible in public play; sudden death settles them.

### Gaps
- No current official public-game time limit or mercy-rule value was found; the release notes reached cover only Sept–Nov 2026.
- No numbers were found for how fast overtime respawn penalties grow.
- No authoritative rule was found on whether Neutral Flag end zones are on the far side for both teams.

## Timers

### Takeaway
- Player respawn: **3 s**.
- Boost respawn: **10 s**.
- Bomb respawn: **30 s**.
- Powerups: respawn **60 s after pickup** and last **20 s**.
- Flag-grab invulnerability: **250 ms**.
- Gates revert a set time after their button is released (value not found).

### Cited Findings
- Group defaults (OFFICIAL defaults as of 2016): Players respawn 3000 ms, Boosts 10000 ms, Bombs 30000 ms, Powerups 60000 ms, Pup Duration (`powerupExpiration`) 20000 ms, FC Invulnerability 250 ms. — [Group Enhancements userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js)
- The 2026 clone matches: `boostCooldown 10000`, `bombCooldown 30000`, `tagproTimer/rollingBombTimer/jukeJuiceTimer 20000`, `playerRespawn 3000`, `flagGrabInvulnMs 250`. Its `powerupRespawn 5000` differs, since the clone uses its own spawn logic. (RE) — [BamBall gameConfig.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js)
- "The powerups last 20 seconds after you get them" (community proposal doc by "Syn", undated). It proposed shorter TagPro (about 10–15 s) and Rolling Bomb (15–17 s) durations for competitive play. (Community opinion) — [Say NO to No Kiss (Google Doc)](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)
- Community quick guide: powerups respawn exactly 1 minute after they are grabbed (search snippet). Unofficial guide: 20 s duration, 60 s respawn. (WEAK) — [r/TagPro wiki quickguide](https://www.reddit.com/r/TagPro/wiki/quickguide-getting-better-at-tagpro); [Nexus Hub power-ups](https://tagpro-nexus-hub.lovable.app/guides/power-ups)
- Gates have a `switchTimer` after the last player leaves a button before reverting (clone). (RE) — [BamBall engine/gateLogic.js](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gateLogic.js)

### Inferences
- The 60 s powerup cycle against a 12-minute (or 6-minute) game produces recurring "pup timing" moments, which the "Syn" doc notes, where players leave their positions 5–10 s before spawns. That is a strong pacing lever for your design.

### Gaps
- No source gave the default gate switch delay or button timings.
- No source gave the Top Speed powerup's duration.
- No source said whether the current Casual or Ranked queues use different timers from the 2016 group defaults.

## Netcode feel

### Takeaway
The server is authoritative and the physics is a fixed **60 Hz** step. The client predicts its own ball and smooths corrections for other players over a short window, with tagpro.js reportedly using **6 frames / 100 ms**. Players pick nearby servers (TagPro has run in about 14 locations, and Chicago runs 5 load-balanced servers as of Oct 2026), so "ping culture" centres on server choice. I found no official tick or broadcast rate.

### Cited Findings
- Physics constants are defined per frame at `FPS = 60`. (RE) — [tagprobot constants.js](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js)
- The clone's reconciliation code cites the real client: it eases corrections over at most "~tagpro.js's fixed 6-frame/100ms window, tagpro.js:15069" and says this is what makes tagpro.js's remote-player motion look smoother. Velocity from the server applies immediately while position eases in. The clone itself sends snapshots about every 250 ms and steps the local simulation at a fixed 1/60 s with render interpolation for high-refresh displays. (RE; the 250 ms is the clone's own design, not TagPro's) — [BamBall client/entityReconciler.js](https://github.com/BambiTP/BamBall/blob/HEAD/client/entityReconciler.js); [BamBall client/loop.js](https://github.com/BambiTP/BamBall/blob/HEAD/client/loop.js)
- Community userscripts read live game state from the socket's `'p'` (player update) event, which shows that player positions and velocities stream over socket.io. Nick Riggs (LuckySpammer, TagPro's creator) has a collector script using it. (RE) — [Nick-Riggs/tagpro-addons game/noScript/collector.js](https://github.com/Nick-Riggs/tagpro-addons/blob/HEAD/game/noScript/collector.js)
- TagPro runs on HTML, JavaScript, Node.js and Pixi.js, and operates in 14 locations including Chicago, London, Amsterdam, Sydney and Toronto. The first version was released in Feb 2013 by Nick Riggs. (WEAK) — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- Oct 14, 2026: load balancing across the 5 Chicago servers. Sept 30, 2026: lag-out improvement for reconnecting players, and rejoining from a second tab now kicks the original tab. Oct 14, 2026: a collision-related memory leak was fixed. (OFFICIAL) — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- An unofficial help page attributes "snap backwards" to the server correcting a browser prediction, and most lag to distance from the server. (WEAK, unverified) — [Nexus Hub lag help](https://tagpro-nexus-hub.lovable.app/help/lag)

### Inferences
- Because the movement model is very deterministic and low-acceleration, client-side prediction of your own ball is easy and accurate. Remote balls are also predictable between packets because they glide. This is part of why the game "feels good" even at moderate ping. A recreation should predict the local ball with the same 60 Hz model and correct remote balls over about 100 ms.
- Contact outcomes (tags, grabs, pops) are decided on the server, so at high ping you can see yourself "miss" a tag that the server counted, or the reverse. This underlies the community's focus on ping and server choice.

### Gaps
- No source gave TagPro's server physics tick, network send rate, or interpolation delay. The 6-frame / 100 ms figure is second-hand, from a clone citing a line number in tagpro.js.
- No source covered lag compensation for tags (rewinding) or how inputs are timestamped. The official client code (tagpro.js) and the r/TagPro wiki would be the next sources to read; neither could be accessed here.
