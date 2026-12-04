# Slippery inertia and one verb power TagPro

TagPro's feel comes from one heavy, slippery movement model and one verb, touch. Each player is a 19 px Box2D ball. A held key adds **1.5 m/s² on that axis**, up to a **2.5 m/s cap that each axis checks on its own** (1 m = 100 px = 2.5 tiles). Speed bleeds away through **linear damping of 0.5**, and the ball barely bounces (**restitution 0.2**). In play that means about **2.8 s to reach 90% of top speed** and roughly **12 tiles of glide** after you let go. Every keypress therefore commits the ball to a future that both players can read. All of the game's depth comes from predicting those futures under three interlocking rules. Touching an enemy flag carrier pops them and sends the flag home. Anyone can grab a returned flag the instant it lands. And you cannot score while your own flag is held. Nick Riggs ("LuckySpammer") released TagPro in the browser in February 2013. It grew through Reddit, then stalled during a rewrite that never shipped. Since late 2020 a volunteer TagPro Future Group has run it, adding ranked play, seasons and a cosmetic shop while leaving the physics and tile set essentially untouched. As of 4 December 2026 the game is alive but small: **39–47 players in 5–7 games** at the moments sampled, against 124 players in 15 games in July 2020. For a developer, the lesson is that the simplicity is load-bearing. The movement constants, contact rules, flag rules and map scale are tuned to each other. Copying the arrow-key controls without the slow ramp, the long glide and the flag-state rules will not reproduce the feel. Two caveats run through everything below. Every physics number comes from community reverse-engineering, not an official statement. And Reddit, the Fandom wiki and archive.org could not be read directly, so player testimony and community guides reached this report mostly through search-engine snippets.

## The feel spec: 1.5 m/s² toward a 2.5 m/s per-axis cap

TagPro simulates each player as a Box2D circle on a frictionless floor with no gravity. Every number below is in Box2D metres, which the community calls TagPro units (TPU): **1 m = 100 px = 2.5 tiles, so a tile is 40 px** ([tagprobot constants](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js); [tagpro.eu format notes](https://tagpro.eu/?science)).

No developer has ever published these constants. They come from three codebases that read the real game's code or fitted their values to its recorded matches. The first is **tagprobot** and its machine-learning successor **tagprobot-ml** (2019), written by chauncy-crib independently of the other two. The second is **BamBall**, a 2026 clone. The third is **tagpro-local**, a 2026 server rewrite that runs the official client; its authors say its physics block is copied from the client's own prediction code and was refit in October 2026 against 16 ranked replays, to a remaining error of about 0.02 m/s ([tagpro-local constants](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js); [tagpro-local repo](https://github.com/BambiTP/tagpro-local)). BamBall and tagpro-local are both published under the BambiTP account, so they count as one witness, not two. The independent 2019 bot is what makes acceleration, top speed and damping high-confidence.

Confidence levels follow a simple scale. **High** means an official default, or agreement between independent sources. **Medium** means a single strong reverse-engineered source, or an official 2016 lobby default not confirmed as current. **Low** means an unofficial guide, a search snippet, or an unresolved conflict.

### Movement constants

| Parameter | Value (m, per 60 Hz tick) | In pixels / tiles | Confidence | Evidence |
|---|---|---|---|---|
| Scale | 1 m = 100 px; tile = 0.4 m | 40 px tiles; 2.5 tiles per m | High | [tagprobot](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js), [tagpro.eu](https://tagpro.eu/?science) |
| Physics step | fixed 1/60 s; Box2D 8 velocity / 3 position iterations | 60 Hz | High (60 Hz); Medium (iterations) | [tagprobot](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js), [tagpro.eu](https://tagpro.eu/?science), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Ball | radius 0.19 m, density 1 | 19 px radius (38 px across) | High (radius); Medium (density) | [tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py), [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js) |
| Acceleration per held key | +0.025 m/s per tick, per axis (1.5 m/s²) | 150 px/s²; 3.75 tiles/s² | High | [tagprobot](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js), [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js) |
| Top speed | 2.5 m/s, checked per axis | 250 px/s; 6.25 tiles/s | High (value); Medium (the cap stops further acceleration rather than clamping speed) | [BamBall movement](https://github.com/BambiTP/BamBall/blob/HEAD/shared/movement.js), [tagprobot](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js) |
| Diagonals | not normalised; each axis accelerates and caps on its own | diagonal top ≈ 3.54 m/s (354 px/s) | Medium-High | [BamBall movement](https://github.com/BambiTP/BamBall/blob/HEAD/shared/movement.js), [tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py), [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/physics) |
| Linear damping | 0.5 (velocity × (1 − 0.5/60) ≈ 0.99167 each tick) | — | High | [tagprobot](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Angular damping | 0.5 | — | Medium | [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Restitution | ball 0.2; walls effectively 0.2 because Box2D uses the higher of the two values | — | Medium | [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Friction | ball 0.5; wall 0.2 (BamBall) **or** 0.5 (tagpro-local) | — | Low (conflict) | same |
| Order of key step | key acceleration applied *after* `world.Step` | — | Medium | [tagpro-local game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js) |
| Boost | sets speed to 3× top speed (7.5 m/s) along current heading; no effect if already faster | 750 px/s | Medium-High | [Wikipedia](https://en.wikipedia.org/wiki/TagPro), [BamBall helpers](https://github.com/BambiTP/BamBall/blob/HEAD/engine/physicsHelpers.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Juke Juice (JJ) | acceleration +0.006, total 0.031 per tick (**×1.24**); same top speed | 1.86 m/s² | Medium (conflicts with ×1.25) | [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js), [tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py) |
| Own-colour team tile | acceleration +0.012, total 0.037 (**×1.48**); cap 5 m/s; no bonus while carrying a flag | 500 px/s cap | Medium (conflicts with ×1.50) | [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js), [tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py) |
| JJ + team tile | ×1.72 (bonuses added together) or ×1.75 | — | Low-Medium | [BamBall lifecycle](https://github.com/BambiTP/BamBall/blob/HEAD/engine/playerLifecycle.js), [tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py) |
| Top Speed power-up (retired) | max speed 3.5 m/s | — | Low | [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |

The private-game lobby shows how small the model is. It offers exactly three physics multipliers, **Acceleration, Top Speed and Bounciness, each defaulting to 1** ([2016 group-settings userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js)). One acceleration, one speed cap and one restitution describe the entire feel.

### The update loop that reproduces the motion

The loop below combines the sources above. The key detail is how the speed cap works. The cap only stops further acceleration; it never clamps velocity ([BamBall movement](https://github.com/BambiTP/BamBall/blob/HEAD/shared/movement.js)). Boosts, bombs and collisions can therefore throw a ball well past top speed, and only damping brings it back. tagprobot-ml clamps velocity instead ([tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml/blob/HEAD/python/state/ball.py)), the one disagreement about how the cap behaves. The non-clamping version is the one fitted to replays.

```
// fixed 60 Hz; units m (1 m = 100 px); per tick, per ball
world.Step(1/60, 8, 3)          // Box2D: linearDamping 0.5 -> v *= (1 - 0.5/60); restitution 0.2; friction 0.5
for axis in (x, y):             // tagpro-local applies keys after the step to match replays
    if negKey and v[axis] > -MAX: v[axis] -= ACC
    if posKey and v[axis] <  MAX: v[axis] += ACC
// ACC = 0.025 (+0.006 Juke Juice, +0.012 own team tile when not carrying)
// MAX = 2.5 (5.0 on own team tile when not carrying); opposite keys cancel; no diagonal normalisation
```

### What those numbers feel like in play

The table below comes from re-running the model above. These are model outputs, not in-game measurements. The one outside check is a snippet of the community physics wiki, which puts time to top speed at about 3.67 s, close to the model's 3.6 s to 99% ([r/TagPro physics wiki, mirror snippet](https://red.127.pp.ua/r/TagPro/wiki/physics)).

| Situation | Model result |
|---|---|
| From rest, one key held: 50% / 90% / 99% of top speed | **1.1 s / 2.8 s / 3.6 s** |
| Same with Juke Juice | 0.8 s / **1.9 s** / 2.2 s |
| Distance covered from rest after 1 s / 2 s | 1.6 tiles / 5.5 tiles |
| Speed while holding at "top speed" | wobbles between 2.48 and 2.50 m/s, because the cap only stops further acceleration |
| Speed the ball would settle at with no cap (base) | 2.98 m/s, so the 2.5 cap is what limits you |
| Coasting from top speed, no keys | speed **halves every 1.38 s**; about **12 tiles** of glide before dropping below 0.05 m/s (≈7.8 s) |
| Braking by holding the opposite key | stops in **1.2 s** after sliding **3.4 tiles** |
| Full reversal to 90% speed the other way | **≈4.0 s** |
| Leaving a boost at 7.5 m/s | slows to 2.5 m/s in **2.2 s**, covering **≈25 tiles** |
| On own team tile: speed the ball settles at, without / with JJ | 4.40 m/s (the 5 m/s cap is never reached) / 5.12 m/s (cap reached) |
| Diagonal top speed | 3.54 m/s, reached on the same 2.8 s ramp, so diagonal acceleration is ≈2.1 m/s² |

In the hands this is a puck on ice. The first second barely moves the ball (1.6 tiles), so intent is visible long before speed arrives. Letting go of the keys is itself a move, because the ball glides. And a committed direction takes over a second just to cancel, long enough for an opponent to read it and punish it.

One research pass suggested tuning a similar game for reversals of 0.5–1 s. The model shows that TagPro takes 1.2 s merely to stop and about 4 s to fully reverse, so that target describes a snappier game than TagPro. Raising acceleration to get there would change the character of the game, not refine it.

The team-tile result has a consequence nobody has tested in game. With acceleration of 0.037 per tick, damping holds the ball to about 4.4 m/s, so the "doubled" 5 m/s cap only comes into play when Juke Juice is also active.

### Timers and grace windows

| Timer | Default | Confidence | Evidence |
|---|---|---|---|
| Player respawn after a pop | **3 s** (respawn warning = 12 frames × 250 ms) | High | [2016 lobby defaults](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Invulnerability right after grabbing a flag | **250 ms** | High | [2016 lobby defaults](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js) |
| Boost respawn | **10 s** | High | lobby defaults; [quickguide snippet](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) |
| Bomb respawn | **30 s** | High | lobby defaults; [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js) |
| Power-up respawn | **60 s after pickup** | Medium-High | lobby defaults; [quickguide snippet](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) |
| Power-up duration | **20 s** | Medium-High | lobby defaults; [player essay "Say NO to No Kiss"](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE) |
| Portal cooldown | **conflict:** 0 ms editor default vs 20 s per an unofficial guide | Low | [tagpro.eu editor](https://tagpro.eu/map-editor/), [Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements) |
| Button hold | set per button: 0 = released as you roll off; positive = held that long; negative = permanent | Medium | [tagpro.eu editor](https://tagpro.eu/map-editor/) |
| Gate revert after button release | exists (`switchTimer`); value not found | Low | [BamBall gate logic](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gateLogic.js) |
| Overtime respawn growth | rate not found | — | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |

The lobby defaults are official values exposed by the client and captured by a userscript in January 2016. In August 2024 the game added visible "pizza" countdowns for boosts, bombs, power-ups *and portals*, which shows portals do run a visible respawn timer in live play ([release notes](https://tagpro.koalabeast.com/releasenotes)).

### Pushes, bumps and walls

| Push source | Radius | Strength | Confidence |
|---|---|---|---|
| Bomb | **7 tiles** (2.8 m) in all three sources | lobby "force 5"; BamBall 1.25; tagpro-local 3.90 (units differ) | Medium-High radius; Low absolute force |
| Rolling Bomb | **5 tiles** (lobby, BamBall) **vs 4.25 tiles** (1.70 m, tagpro-local) | lobby "force 3" | Low (conflict) |
| Pop explosion ("poost") | **3.5 tiles** (1.4 m), fitted to replay data | BamBall 0.6175; tagpro-local 1.56 | Medium |
| Portal arrival | **4 tiles** (1.6 m) | lobby "force 1" | Medium |
| Gravity well (retired element) | 6.5 tiles (2.6 m) | 0.06 | Low |

Sources: [lobby defaults](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js), [BamBall config](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gameConfig.js), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js).

The ratios agree across sources: bomb, rolling bomb and portal pushes stand at 5 : 3 : 1. The clone models each push as added velocity equal to strength × (radius − distance), directed away from the centre ([BamBall helpers](https://github.com/BambiTP/BamBall/blob/HEAD/engine/physicsHelpers.js)).

Collisions are low-bounce. At restitution 0.2, a head-on bump between equal balls mostly *transfers* momentum: the struck ball takes off and the hitter nearly stops. That is what makes body-blocking and pushing a carrier meaningful. An angled wall hit loses most of the speed into the wall but keeps most of the speed along it, so balls hug walls. Friction turns some of that sliding into spin, and 45° tiles redirect a ball smoothly instead of stopping it. These are interpretations of the constants.

Spikes are *solid* circles of 14 px radius that pop on contact. Flags, boosts, bombs and power-ups, by contrast, are pass-through trigger zones ([BamBall tile geometry](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/physicsData.js); [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)).

One implementation detail matters for feel. The clone resolves tags *after* the physics step, so the bump still lands visibly. Popping inside the collision callback instead made tagged balls look as if they had passed through each other ([BamBall tile handlers](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/tileHandlers.js)).

## Why it feels good: every keypress commits the ball to a future

This is the heart of the question, so sourced observation is kept apart from interpretation. The richest player testimony, in r/TagPro threads, could not be read.

### What critics, players and the community reported

The press record is small and clusters in 2013–2014, but it keeps returning to the same idea. **PC Gamer**'s Tom Sykes (June 2013) judged the game tactical and apparently well balanced while objecting to its heavy advertising ([Wikipedia citing PC Gamer](https://en.wikipedia.org/wiki/TagPro)). **Gameverse** (June 2014) called it fiercely addictive, credited the browser with making it playable nearly anywhere, put the tension in the hunt for the flag carrier, and said the best players stay "two squares ahead of danger" ([Gameverse, 2014](https://gameverse.com/2014/06/25/tagpro-capture-the-flag-has-never-been-so-much-fun/)). **Max Mallory of Indie Game Insider** (May 2014) argued that a player's real arsenal is not boosts or power-ups but the ability to predict where opponents will be; that article now survives only through Wikipedia's summary ([Wikipedia](https://en.wikipedia.org/wiki/TagPro)). **TV Tropes** describes a simple capture-the-flag game with surprising skill in managing momentum ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro)). **Kongregate reviewers** (2021–2024) repeat the familiar easy-to-learn, hard-to-master and simple-but-deep framings; one compares its competitiveness to CS:GO and laments the small player base ([Kongregate](https://www.kongregate.com/en/games/koalabeast/tagpro)). The developers' own **itch.io pitch** concedes that the premise sounds silly and simply asks people to try it ([itch.io](https://tagproko.itch.io/tagpro)), and the **2026 Android store copy** sells arcade immediacy and dependable physics ([Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en)).

Community sources point the same way. The community physics wiki likens the model to balls rolling on a floor, or pucks gliding on ice ([physics wiki snippet](https://www.reddit.com/r/TagPro/wiki/physics)). A 2014 offence guide explains that a juke works because the defender's momentum is carrying them the wrong way, so juking needs open space, and walls offer the fastest change of direction ([Infinity's Guide to Offense, snippet](https://redlib.ssps.io/r/TagPro/comments/2oevl3/infinitys_guide_to_offense)). An unofficial guide says most beginner errors are momentum errors rather than aiming errors: newcomers slide, overshoot and bounce off walls ([Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/how-to-play)).

Two behavioural signals stand out. Players built userscripts just to swap the game's sounds, including one that replaces only the capture sound and one that adds a purely expressive honk ([TagPro SoundPacks](https://greasyfork.org/scripts/34785-tagpro-soundpacks); [TagPro Immersion](https://gist.github.com/rogerscg/738027e8fa70066cf6716f8812bd86d6)). And the volunteer maintainers spent 2020–2026 shipping matchmaking, social features, cosmetics and exploit fixes while leaving the core physics essentially alone ([release notes](https://tagpro.koalabeast.com/releasenotes)).

### Interpretation: how simplicity produces depth

The following is this report's synthesis, built on the constants and observations above.

**Velocity is part of the state, so every press is a commitment.** With slow acceleration and weak damping, a player controls a trajectory rather than a position. The 2.8 s ramp makes intent visible early. The 12-tile glide makes releasing the keys a real choice. The 1.2 s braking time makes a feint believable and an overcommitment punishable. Mallory's prediction argument, Gameverse's two squares and TV Tropes' momentum all describe this one property. Skill lives in *when* you press rather than *what* you press. Four keys, giving eight directions plus coasting, are enough because the physics spreads that small vocabulary across time.

**One verb serves as weapon, shield and delivery vehicle.** There is no aiming, ammunition or cooldown: the same body tags, blocks, pushes, grabs and carries. A single table of what happens on contact produces the game's whole tactical vocabulary of returns, kisses, blocks, *poosts* and button bumps. A touched carrier pops; touching carriers both pop; a TagPro holder pops anyone; teammates never pop each other. Because the avatar is tool and target at once, every movement decision weighs self-preservation against aggression.

**Three flag rules interlock into an economy.** A pop returns the flag home *instantly*. Anyone can grab it again *instantly*. A team *cannot score while its own flag is out*. Together these produce regrabbing, anti-regrab play, holds, chases and standoffs without any further rules. The 250 ms grab invulnerability is the small fairness patch that keeps those instant rules from collapsing into pop-backs. Tiny grace windows are what make "instant" rules feel fair.

**Elements are deterministic, timed and single-purpose.** Every tile changes either motion (boost, bomb, team tile, portal) or survival (spike, gate, TagPro power-up), on a fixed timer or at a fixed place. Hazards split cleanly into pushers (bombs), universal killers (spikes, green gates) and team-selective killers (coloured gates). The one lottery is who reaches a power-up spawn first, and its 60 s cycle is visible and plannable. That is why players leave their posts 5–10 s early to contest spawns ([Syn's essay](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)).

**There is almost no downtime.** A pop costs about 3 s, the flag resets instantly so the next "round" starts at once, and casual matches run about six minutes and end early on a decisive lead. Players are rarely waiting and a loss costs minutes, which drives the "one more game" loop.

**Hidden but discoverable techniques raise the ceiling without raising the floor.** Diagonals run about 41% faster because the axes are capped separately. Boosts and explosions overshoot the cap because it only blocks further acceleration. Angling into a boost picks your launch direction, and walls reverse you faster than braking. None of this needs a new input, so newcomers and veterans share one control scheme and experience different games.

**The physics makes the netcode feel good.** Inertia makes motion so predictable that each client can simulate every ball from broadcast key states. Corrections are therefore small except at contacts, giving a responsive feel at moderate ping on very little bandwidth (see the technical section).

**Feedback is physical, not decorative.** A pop is also an explosion that shoves nearby balls. Splats keep a permanent record of where pops happened. Sounds come in good-news and bad-news pairs for the same event. The juice and the mechanics are the same event, which suits a game whose identity is readability.

### Where the same simplicity strains

The sources also document the costs. The first is **population**. A 4v4 game needs eight people at once and ranked queues need many more, and population decline and long ranked waits are recurring community complaints (mirror-listing snippets, lower confidence). Much of the maintainers' recent work is triage for low numbers: minigames for 1–5 players, regions that expand automatically, and ranked tiers that scale with player count ([release notes](https://tagpro.koalabeast.com/releasenotes)). The second is the **skill gap**. With no gear to equalise players, movement mastery dominates public games; the client now flags new players to others with a plea to be friendly, and the game has a flair for accounts older than ten years ([release notes](https://tagpro.koalabeast.com/releasenotes); [flair page](https://tagpro.koalabeast.com/flair)). The third is **stalemates**. The scoring lock produces long holds, and overtime that hands carriers Juke Juice and lengthens respawns, plus a later "Clutch Time" end-of-game rule, are explicit pressure valves ([Wikipedia](https://en.wikipedia.org/wiki/TagPro); [release notes](https://tagpro.koalabeast.com/releasenotes)). The fourth is **latency**. Tags are decided by contact on the server, so latency changes outcomes, and lag-outs and reconnects recur in the release notes.

A fair counter-reading is that much of TagPro's staying power comes from community rather than feel: drafted leagues since 2013, flair, Reddit. The evidence supports both readings. The feel is the necessary core, and the community kept people around once growth stopped.

## Match rules: touch pops the carrier, and a held flag blocks scoring

The official homepage lists the controls: arrow keys to move, Space to fire the Rolling Bomb power-up, Enter for all-chat, T for team chat and Esc for the scoreboard, with a key-remapping panel ([TagPro homepage](https://tagpro.koalabeast.com/)). Wikipedia adds WASD, but whether WASD is on by default today is unconfirmed ([Wikipedia](https://en.wikipedia.org/wiki/TagPro)). Standard play has no shooting, jumping, dashing or aiming; jumping exists only in optional gravity modes. Late-2026 Reddit snippets mention an optional private-game setting in which Space plus Juke Juice gives a small burst in your direction of travel and uses up the JJ ([r/TagPro mirror listing](https://reddit.rtrace.io/r/TagPro)). It is a custom-game option, not standard play.

You pop in four ways: an enemy touches you while you carry a flag, you touch a spike, you enter a green or enemy-coloured gate, or an enemy holding the TagPro power-up touches you. A pop sends any carried flag home, sets off a small push explosion, and respawns you **3 s** later from a dead stop somewhere in your team's spawn area ([Wikipedia](https://en.wikipedia.org/wiki/TagPro); [BamBall lifecycle](https://github.com/BambiTP/BamBall/blob/HEAD/engine/playerLifecycle.js)). In the clone's contact rules, same-team contact never pops, two carriers touching both pop (the *kiss*), a ball with TagPro pops an enemy without it, and two TagPro holders pass harmlessly unless one is carrying a flag ([BamBall tile logic](https://github.com/BambiTP/BamBall/blob/HEAD/engine/tiles/tileLogic.js)). Wikipedia's wording seems to say instead that a TagPro holder and an enemy both pop on contact. That may describe the both-TagPro case, and it remains unresolved.

On contact with an enemy, Rolling Bomb pushes every nearby ball away and absorbs the pop that would have hit you. Since 30 September 2026 that push also moves balls that were standing still ([release notes](https://tagpro.koalabeast.com/releasenotes)).

You score by carrying the enemy flag to your own flag's stand while your flag is home ([Wikipedia](https://en.wikipedia.org/wiki/TagPro)).

**Neutral Flag maps** work differently. One yellow flag is carried to your team's coloured end zone. Popping the carrier hands the flag to whoever popped them, and a pop by a hazard resets it to the centre. Since 24 November 2026, refreshing the page while carrying in an end zone hands the enemy a capture ([Wikipedia](https://en.wikipedia.org/wiki/TagPro); [release notes](https://tagpro.koalabeast.com/releasenotes)). The official map data labels every map "ctf" or "nf", and both are in rotation ([maps.json](https://tagpro.koalabeast.com/maps.json)).

**Overtime** depends on the queue. A tie at time in casual play goes to sudden death, with Juke Juice for carriers and growing respawn penalties ([Wikipedia](https://en.wikipedia.org/wiki/TagPro)). Ranked play and the North American leagues instead play a "golden cap", where the next capture wins, *without* the Juke Juice or the growing respawns ([release notes](https://tagpro.koalabeast.com/releasenotes); [NALTP rules](https://github.com/NALTP/Rules)).

**Other modes** mostly live in events or private groups: Racing (built in since September 2023), EggBall (since 2017), hockey, gravity modes, two-neutral-flag games, and Mars Ball. Mars Ball is a large heavy physics ball that scores 3 points when pushed into the enemy flag. It began as an event and was still being patched in 2026 ([release notes](https://tagpro.koalabeast.com/releasenotes); [r/TagPro events wiki snippet](https://www.reddit.com/r/TagPro/wiki/history/events)).

**Match length** is where the sources genuinely disagree. The most likely explanation is that the rules changed over time and differ by queue:

| Context | Time limit | Score rule | Source |
|---|---|---|---|
| 2014 public games | 12-min clock; games usually ended around 5–6 min | 3 caps wins | [Gameverse, 2014](https://gameverse.com/2014/06/25/tagpro-capture-the-flag-has-never-been-so-much-fun/) |
| Lobby defaults (Jan 2016) | 12 min | cap limit 3 | [group-settings userscript](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js) |
| Casual (current description) | up to 6 min | ends at a **3-cap lead** (mercy) | [Wikipedia](https://en.wikipedia.org/wiki/TagPro); six-minute framing on [Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en); 6-min default in [tagpro-local presets](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/docs/PRESETS.md) |
| Ranked CTF (from Mar 2025) | 8 min | **5-cap** mercy; golden-cap overtime | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| NA league games | 10 min, no halves | best-of-seven playoff series | [NALTP rules](https://github.com/NALTP/Rules) |
| Map-testing groups | 10 min | no mercy rule | TPFG update (search snippet only) |
| BamBall clone default | 5 min | score limit 3 | [BamBall match settings](https://github.com/BambiTP/BamBall/blob/HEAD/engine/matchSettings.js) |

Whether casual play ends at three caps or at a three-cap lead is not settled. The lobby calls it a cap limit, while Wikipedia describes a point differential. A September 2026 release confirms that a mercy-rule setting exists and that map-testing mode changes it. A December 2024 release capped any game at 60 minutes ([release notes](https://tagpro.koalabeast.com/releasenotes)).

## Map elements: about 30 tiles, each doing one readable thing

### Element catalogue

A map is drawn as a PNG in which each pixel is one tile. The colours below come from the open map editor and the numeric IDs from the IDs the server sends to clients ([editor map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js); [tagpro-local map loader](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/mapLoader.js)).

| Element | PNG colour → tile ID | What it does | Numbers | Confidence |
|---|---|---|---|---|
| Empty / void | #000000 → 0 | outside the map | — | High |
| Floor | #D4D4D4 → 2 | rolling surface; no friction beyond global damping | — | High |
| Wall | #787878 → 1 | solid 40 px square | restitution 0.2 | High |
| 45° walls | #807040 → 1.1 (BL), #408050 → 1.2 (TL), #405080 → 1.3 (TR), #804070 → 1.4 (BR) | half-tile triangles that redirect rather than stop | — | High (colours); Medium (orientation-to-ID pairing) |
| Spike | #373737 → 7 | solid circle that pops on touch | 14 px radius (a 2013 pack author said 12 px) | Medium |
| Button | #B97A57 → 8 | while occupied, switches linked gates and/or triggers bombs | 8 px trigger radius; per-button timer | Medium |
| Gate | #007500 → 9 (off), 9.1 (on), 9.2 (red), 9.3 (blue) | grey lets all through; green pops all; red pops blue; blue pops red | state set in JSON | Medium-High |
| Bomb | #FF8000 → 10 | on touch or button press, pushes balls away (does not pop) | 7-tile radius; 30 s respawn | Medium-High |
| Power-up spawn | #00FF00 → 6 | spawns Juke Juice, Rolling Bomb or TagPro (Top Speed retired) | 60 s respawn; 20 s duration | Medium-High |
| Boost (neutral / red / blue) | #FFFF00 → 5; #FF7373 → 14; #7373FF → 15 | launches at 3× top speed along current heading; team pads only work for their team | 10 s respawn | Medium-High |
| Team tiles (red / blue / yellow) | #DCBABA → 11; #BBB8DD → 12; #DCDCBA → 23 | own colour: ×1.48 acceleration and 5 m/s cap, not while carrying; yellow works for both teams; enemy colour does nothing | see feel spec | Medium |
| Flags (red / blue / yellow) | #FF0000 → 3; #0000FF → 4; #808000 → 16 | team flags; yellow is the neutral flag | 250 ms grab invulnerability | High |
| Potato flags | #FF8080 → 19; #8080FF → 20; #656500 → 21 | hot-potato variant with a timer | timer in ms | Low |
| Portals (neutral / red / blue) | #CAC000 → 13; #CC3300 → 24; #0066CC → 25 (exit-only: .1) | teleport to a destination set in JSON; arrival push of 4 tiles; team portals only carry that team | cooldown **conflict** (0 vs 20 s) | Medium |
| End zones (red / blue) | #B90000 → 17; #190094 → 18 | Neutral Flag scoring areas | — | Medium |
| Spawn points (red / blue) | #9B0000; #00009B | respawn areas | radius 5 tiles, weight 1 by default | Medium |
| Gravity well | #202020 → 22 | pulls balls in, harder up close; effectively retired | range ≈6.5 tiles | Low |
| Mars ball | JSON `marsballs` list | large free physics ball | radius 0.39 m (39 px) | Medium-Low |

Behaviour sources: [Wikipedia](https://en.wikipedia.org/wiki/TagPro), [Nexus Hub map elements (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/map-elements), [tagpro.eu editor](https://tagpro.eu/map-editor/), [tagpro-local](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js).

How buttons switch gates is unresolved. The JSON stores a default state per gate. The clone turns a gate to the colour of whichever team has more balls on its buttons ([BamBall gate logic](https://github.com/BambiTP/BamBall/blob/HEAD/engine/gateLogic.js)). The unofficial guide says your team's colour applies while you stand on the button and that opposing pressers cancel out. Treat the exact switching rule as unknown.

### One pixel per tile, logic in a JSON sidecar

Map logic lives in a small JSON file beside the PNG, holding only what a colour cannot express: `info` (name, author, game mode), `fields` (gate default states keyed by `"x,y"`), `switches` (button targets plus a timer), `portals` (destination and cooldown), `marsballs`, and `spawnPoints` (radius and weight per team) ([editor map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)). All four gate states share the single colour #007500, so the PNG cannot be rendered correctly without the JSON. A new format should avoid that quirk.

A few conventions and limits are worth knowing. The community's HowToMap page says the red flag conventionally sits north or west of blue, and it states a size limit of 3,600 pixels, most likely meaning 3,600 tiles in total (for example 60×60), though the wording is ambiguous and may be stale ([r/TagProTesting HowToMap, snippet](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap)). New maps start at 20×20 in the editor ([tagpro.eu editor](https://tagpro.eu/map-editor/)).

The server sends the grid column by column (`tiles[x][y]`). Changes then stream as `mapupdate {x, y, v}`, where the fractional part of `v` encodes the state ([tagpro-local map loader](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/mapLoader.js)).

### Mapmaking craft: limited juking space, few free escapes, strict symmetry

The detailed community guides could be seen only as titles and excerpts, yet a consistent set of principles emerges. **Limit open space**: Liquid's 2014 guidelines say open *juking areas* should scale with map size and cover no more than about **25% of the map**, because too many make a map *chasey* and too few make it *chokey* ([Liquid's Mapmaking Guidelines, snippet](https://axebps-redlib.hf.space/r/tagpromapsharing/comments/2akrpi/liquids_mapmaking_guidelines)). **Shape walls for running**: a 2020 committee thread pointed newcomers to Fronj's guide on wall shapes that feel natural to run along ([MTC thread, snippet](https://red.127.pp.ua/gpy4jr)), and Moosen's analysis "Spikes = Portals" treats spikes as tools for handing off the flag rather than just hazards ([r/TagPro maps/creation wiki, snippet](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/creation)). **Don't hand out free escapes**: a competitive player's essay argues that bases are overloaded with *grab elements* (boosts, bombs and buttons that make escapes easy) and that power-ups spawn too often and too freely ([Syn's essay](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)). **Use symmetry**: the editor builds in horizontal, vertical, four-way and rotational symmetry so both teams get equal paths ([tagpro.eu editor](https://tagpro.eu/map-editor/)).

**Scale elements to the movement.** Read against the feel spec, a boost carries you about 25 tiles, a bomb reaches 7, a full-speed glide runs about 12, and a reversal takes about 4 s. Map geometry has to be sized in those units: a 25-tile boost lane in a 20×20 base is a free exit, while a 7-tile bomb next to a flag is a defensive tool. This report's inference is that a good TagPro-like map does three things. It gives a carrier one or two real escape routes from the enemy base. It gives defenders tools that reward positioning, such as buttons that close gates and bombs that push. And it keeps midfield routes readable.

### From editor to rotation: committee review, trial weights and votes

Mapmakers draw in a web editor and test with one click. Since October 2024, testing has run through a "Map Testing Mode" in private groups rather than dedicated servers ([release notes](https://tagpro.koalabeast.com/releasenotes)). Maps are shared through the Fortunate Maps archive and discussed in the official Discord ([r/TagPro maps/creation wiki, snippet](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/creation)).

The community Map Test Committee (MTC) decides what enters rotation, often through the annual **March Mapness** contest. Contest winners from 2023 to 2026 are tagged in the current data ([maps.json](https://tagpro.koalabeast.com/maps.json)). Players vote like, indifferent or dislike, and the official maps page sorts maps into four categories: **Rotation** for accepted maps, **Trial** for new maps served at reduced frequency, **Classic** for removed maps that return at half frequency, and **Retired** for maps playable only in private games ([maps page](https://tagpro.koalabeast.com/maps)). In December 2026 the data shows 50 Rotation maps, 6 Trial maps and 4 Classic maps. The Trial maps all carry weight 0.75, although the page text says "half frequency"; the Classic maps carry 0.5. Each map is flagged separately for the casual and ranked pools. The best-rated current maps are below.

| Map | Mode | Score |
|---|---|---|
| Arti | nf | 91 |
| Gumbo | nf | 88 |
| Audacity 2 | ctf | 87 |
| Whiplash | nf | 87 |

Neutral Flag maps are over-represented at the top, while Potted Plant (63) now sits at weight 0. The early-era maps players remember are all Retired: LuckySpammer's GeoKoala, Star and Clutch, plus Smirk, EMERALD, IRON, Transilio, Pilot, Velocity and Swoop ([maps.json](https://tagpro.koalabeast.com/maps.json)).

The whole pipeline is a mature model for user-generated content: a fast editor, instant testing, a public archive, a curated trial at reduced weight, player votes and a gradual phase-out.

**The visual grammar follows the editor colours.** Team hue signals ownership (red and blue boosts, portals, gates, floor tints). Yellow signals neutral. Dark tones signal lethal or static hazards (spike #373737, gravity well #202020). Greys signal structure. Texture packs restyle all of this without breaking it, because they only reskin and every element keeps its silhouette and colour role ([editor map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js); [Moosen's texture-pack wiki, snippet](https://axebps-redlib.hf.space/r/TagProMoosen/wiki/texturepacks)).

## Player craft: a vocabulary built on flag state, not aim

### Roles

Competitive rosters hold four balls. Players register as offence (O), defence (D) or both, and the leagues enforce proper positions ([NALTP rules](https://github.com/NALTP/Rules)). Every role follows from the flag rules: the **flag carrier (FC)** carries and caps, **offensive support** escorts the carrier, the **regrabber** waits on the empty enemy flag tile, the **chaser** hunts the enemy carrier, the **button holder** controls gates, and **base defenders** stop grabs. Guides from 2014 recommend splitting two on offence and two on defence. They treat holding a gate button while your carrier approaches as a core defensive skill, and suggest sitting *beside* the button so opponents believe the gate is unguarded ([Infinity's guide, snippet](https://redlib.ssps.io/r/TagPro/comments/2oevl3/infinitys_guide_to_offense); [Felix's Guide to Defense, snippet](https://r.datuan.dev/1njysa)). Button control matters enough that tagpro.eu tracks time on a button as a stat ([TagPro Analytics FAQ](https://tagpro.eu/?faq)).

### Techniques

Nearly every technique uses one of two primitives, inertia or contact resolution. The inertia family starts with **juking**, which works because the defender's momentum carries them the wrong way; the unofficial guide names variants such as overcommitting and cutting back, backing up and going, and stopping dead so a chaser overshoots, though those names are uncorroborated ([Nexus Hub movement](https://tagpro-nexus-hub.lovable.app/guides/movement)). **Diagonals** are faster, so players zig-zag down corridors, and **wall bounces** reverse you faster than braking. A **boost** fires along your existing heading, so the angle is set *before* you touch the pad, and a **snipe** is boosting or bombing into a distant ball, usually the carrier, aimed at where it will be ([AoPS vocabulary thread](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag)).

Defensive contact technique follows the same logic. Don't lunge, because a miss lets the carrier through. Instead contain the carrier's exits, cut corners to where they will be, and get between them and their base ([Nexus Hub defense, unofficial](https://tagpro-nexus-hub.lovable.app/guides/defense)). *No-grab D* bumps attackers off the flag before they touch it, while *grab D* lets them grab and pops them at once.

Self-harm is also a skill. *Spiking* means popping on purpose to reset a neutral flag or respawn somewhere better. A *poost* uses your own pop explosion to knock an enemy off a button. Dropping the flag sets up a handoff. Stats sites count deliberate pops of these kinds separately ([TagPro Reference glossary](https://tagpro-reference.com/resources/glossary/)). An obviously bad action becoming correct in context is a hallmark of depth that comes from simple rules.

### Team strategy and the stats that measure it

The scoring lock makes a long hold both offence and defence. Teams try to keep their own hold alive, return the enemy's hold, and run **regrab chains**. In a chain, one attacker grabs and draws the defenders away, gets popped, and a teammate waiting on the tile grabs again while the defence is out of position. The callout is "GET RE".

The community's stat vocabulary shows what good teamwork looks like. An **out** is a cap, a hold of 6 s or more, or a hold of 4 s or more that ends nearer home. A **handoff** counts when a teammate grabs within 2 s of the drop, a **key return** lands within 2 s before a teammate caps, a **save** is a return within 6 tiles of the enemy flag, and **prevent** time is shared among the defenders present ([TagPro Reference glossary](https://tagpro-reference.com/resources/glossary/); [tagpro.eu FAQ](https://tagpro.eu/?faq)). This is a good model for a post-match screen because it rewards contributions that only make sense in context, not just captures. The official client added similar stats, such as flaccid grabs and good handoffs, in May 2024 ([release notes](https://tagpro.koalabeast.com/releasenotes)). Pubs coordinate through team chat and macros and leagues through Discord voice. Macros are allowed in competition but auto-macros are banned ([script whitelist](https://github.com/TagProMLTP/TagProScriptsWhitelist)).

### Competitive scene and progression in 2026

Competitive TagPro is community-run and organised by region. North America has **MLTP** (Major League TagPro) with Minor and Novice tiers, in seasons of seven weeks plus up to three weeks of playoffs, and every signup is drafted. Europe runs **ELTP**, Oceania runs **OLTP** on the Sydney server with both CTF and EggBall leagues, and a Neutral Flag league (NFTL) and nightly tournaments round out the scene ([official competitive page](https://tagpro.koalabeast.com/competitive)). Under the NA rules, Majors and Minors draft by *snauction*, an auction-plus-pick system paid in TagCoins. Games run 10 minutes on Chicago servers and score three points for a win, two for an overtime win and one for an overtime loss, and playoffs are best-of-seven series with maps chosen by pick and ban ([NALTP rules](https://github.com/NALTP/Rules)). MLTP Season 40 went to **Capaliers, who swept the final 4–0**, and the season's awards include ones for commentators and streamers, a sign that casting is part of the culture ([mltp.gg](https://www.mltp.gg/)).

Ranked matchmaking launched on **27 March 2025**. It uses **OpenSkill** ratings per region and mode, chosen because Elo is designed for one-on-one games. Entry requires **15 degrees** earned in casual play, bars alt accounts and locks your reserved name for the season. Seasons last about three months, and tiers climb from Tier 8 "Ranked Ball" through Iron, Bronze, Silver, Gold, Platinum and Diamond to Contender, Challenger and Champion ([release notes](https://tagpro.koalabeast.com/releasenotes); [flair page](https://tagpro.koalabeast.com/flair)). In December 2026 the NA Season 4 board lists about 190 ranked players ([leaders page](https://tagpro.koalabeast.com/leaders)). Progression is cosmetic only: **degrees** that count wins, collectible **flair** badges for milestones, events, leaderboards and donations, a **rolling-300** win-rate board, and since May 2026 a **TagCoin flair shop** paid in earned coins rather than money ([flair page](https://tagpro.koalabeast.com/flair); [release notes](https://tagpro.koalabeast.com/releasenotes)).

The competitive script whitelist states a policy that transfers cleanly to other games. Scripts that give *players* extra information (power-up timers, path prediction, off-screen information) are banned, while spectator-only tools are allowed ([script whitelist](https://github.com/TagProMLTP/TagProScriptsWhitelist)).

## History and status: a 2013 hobby project now run by volunteers

Nick Riggs designed and programmed TagPro alone. The first version appeared in **February 2013**, after he began experimenting with Node.js ([Wikipedia](https://en.wikipedia.org/wiki/TagPro)). No first-hand statement of his design intent survives in reachable sources: his AMA, the Koalabeast blog and the Indie Game Insider article were all unreachable.

Growth came almost entirely from Reddit. A February 2013 r/WebGames post started it, organised community "pushes" in May and November 2013 sustained and then enlarged it, and r/TagPro became Subreddit of the Day on 31 January 2014 ([r/TagPro history wiki, snippet](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit)).

Around 2015 (the date is uncertain), Riggs shared ownership of his studio, Koalabeast, with developers steppin, AnkhMorpork, NewCompte and ylambda. He announced a ground-up rewrite, "TagPro Next", aimed at Steam and other platforms, and closed the existing game ("Classic") to major new features ([Koalabeast blog, snippet](http://blog.koalabeast.com/the-next-tagpro/)). Next never visibly shipped.

On **20 November 2020** Riggs asked for volunteers, creating the **TagPro Future Group (TPFG)** ([Reddit mirror, snippet](https://www.plageroyale.com/p/TagPro/comments/jxqbvu/request_for_interest_committee_and_developers_to/)). The official volunteers page now lists **20 TPFG members, 8 of them developers, including LuckySpammer** ([volunteers page](https://tagpro.koalabeast.com/volunteers)).

| Date | Event | Source |
|---|---|---|
| Feb 2013 | First version released; r/WebGames post starts growth | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |
| 23 May 2013 | Community push keeps the game alive; 60-second how-to video | [history wiki snippet](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) |
| 27 Jun 2013 | PC Gamer webgame round-up | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |
| 26 Nov 2013 | Push that greatly enlarged the player base | [history wiki snippet](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) |
| 2014 | Press cluster (Gameverse, Indie Game Insider); portals present by the first birthday event | [flair page](https://tagpro.koalabeast.com/flair) |
| 2014 or 2015 (contested) | Gravity wells enter the game after an April Fools joke | [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro); [flair page](https://tagpro.koalabeast.com/flair) |
| 25 May 2015 | tagpro.eu analytics begins recording | [tagpro.eu FAQ](https://tagpro.eu/?faq) |
| c. 2015 | "The Next TagPro" rewrite announced; ownership shared | [Koalabeast blog snippet](http://blog.koalabeast.com/the-next-tagpro/) |
| 17 Nov 2016 | Kongregate port (later unsupported) | [Kongregate](https://www.kongregate.com/en/games/koalabeast/tagpro) |
| Spring 2017 | EggBall mode | [flair page](https://tagpro.koalabeast.com/flair) |
| 28 Jul 2020 | Snapshot: 124 players in 15 games | [ResetEra](https://www.resetera.com/threads/lets-talk-about-tagpro.257352/) |
| 20 Nov 2020 | Call for volunteers creates TPFG | [Reddit mirror snippet](https://www.plageroyale.com/p/TagPro/comments/jxqbvu/request_for_interest_committee_and_developers_to/) |
| 27 Sep 2023 | Racing built in; max in-game players raised from 12 to 20 | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 7 Feb 2024 | Socket.IO upgraded from a years-old version; world-map server picker | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 2 May 2024 | Android app by `ArryKane; replay system reworked | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 13 Aug 2024 | "Clutch Time" end-of-game rule; visible element respawn timers | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 27 Mar 2025 | Ranked matchmaking (OpenSkill); "pubs" renamed "Casual" | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 17 Nov 2025 | Ranked seasons, tiers that scale with population, Neutral Flag ranked trial | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 27 May 2026 | TagCoin cosmetic shop | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 15 Jun 2026 | "Classique" pixel-perfect texture pack; partial rendering overhaul | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 12 Nov 2026 | Friends list | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| 24 Nov 2026 | Neutral Flag refresh exploit closed; exact hold time (latest release as of 4 Dec 2026) | [release notes](https://tagpro.koalabeast.com/releasenotes) |

In December 2026 TagPro is online and maintained, with releases every other week. Homepage readings on 4 December 2026, taken at unrecorded times of day, showed **39–47 players in 5–7 games** (54–66 users online). That is roughly a third of the single July 2020 snapshot, which suggests a decline but cannot measure one ([TagPro homepage](https://tagpro.koalabeast.com/); [ResetEra](https://www.resetera.com/threads/lets-talk-about-tagpro.257352/)).

The business model has always been free play with optional (Google) login. It was funded first by ads, and now mainly by PayPal donations rewarded with cosmetic flair from $10 to $750 cumulative, with a weekly donation goal shown on the homepage ([donate page](https://tagpro.koalabeast.com/donate); [Wikipedia](https://en.wikipedia.org/wiki/TagPro)). There has never been a Steam release, and the Android app shows 1K+ downloads ([Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en)). No sale, open-sourcing or spiritual successor was found, which leaves the niche of a polished, original top-down ball-physics team game open.

## Technical implementation: shared Box2D, key broadcasts, 4 Hz snapshots

The official server is closed source. Most of what follows comes from tagpro-local's reconstruction (last pushed October 2026), which is checked against official replay files. Treat it as strong reverse-engineering, not official documentation.

### Stack

The server runs Node.js with Socket.IO ([Wikipedia](https://en.wikipedia.org/wiki/TagPro); [release notes](https://tagpro.koalabeast.com/releasenotes)). Physics uses **Box2DWeb**, the JavaScript port of Box2D 2.1a. The same build ships inside the client bundle so the client can predict motion: tagpro-local's copy is labelled as extracted from the official bundle, and the client keeps its own physics world, `tagpro.world` ([tagpro-local box2d.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/box2d.js); [constants](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/constants.js)).

Rendering uses Pixi.js on a fixed **1280×800 canvas**, with chat, scoreboard and options in HTML on top ([game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html)). A WebGL toggle arrived in February 2026 and a partial particle and rendering overhaul in June 2026 ([release notes](https://tagpro.koalabeast.com/releasenotes)).

### Server loop and netcode

The server loop builds up elapsed time and runs fixed 1/60 s steps, at most 10 per pass, then reschedules itself with `setTimeout(loop, 4)`. Each tick updates the clock, processes tile interactions and gravity wells, calls `world.Step`, applies key movement, and then handles contacts, AFK checks and potato timers, in that order ([tagpro-local game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)).

Clients send only key edges: `keydown` and `keyup` with `{k, t}`, where `k` is up, down, left, right or space and `t` is a sequence counter. The server answers on three schedules. **Every tick** it sends only the player fields that changed, including each ball's *held keys* (sequence numbers, made negative on release), its current acceleration (`ac`) and max speed (`ms`), its position (`rx/ry`) and its velocity (`lx/ly`). **Every 15 ticks (≈4 Hz)** it sends a full, delta-compressed position snapshot. And **immediately after any collision** it sends that ball's position to correct client prediction. The server only sends other balls within about 680×440 px of you (half-extents). That is slightly larger than half the canvas (640×400), so balls arrive about a tile before they appear on screen. Spectators and the replay recorder see everything ([game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)).

The 4 Hz figure is independently supported: tooling run on official replays finds per-player positions about four times a second ([tagpro-timeline](https://github.com/BambiTP/tagpro-timeline)). BamBall says it smooths corrections to other players' balls over a window it attributes to the official client, 6 frames or 100 ms; that figure is second-hand ([BamBall entity reconciler](https://github.com/BambiTP/BamBall/blob/HEAD/client/entityReconciler.js)).

This architecture explains the feel. Because every client knows every ball's keys and modifiers, it can run the same Box2D step for all balls between snapshots. Heavy inertia makes those predictions nearly exact. Contacts, where prediction breaks, trigger immediate corrections. The result is smooth motion on very little bandwidth.

tagpro-local trusts client-reported positions only in ghost modes where balls do not collide. Its reasoning is that collisions between two client-owned balls cannot be resolved fairly, which is a strong argument for server authority in a contact game ([game.js](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/engine/game.js)).

Wikipedia lists 14 server cities. The client groups them into five matchmaking regions (US East, US Central, US West, Europe, Oceanic), and North American ranked and casual play centres on load-balanced Chicago servers ([Wikipedia](https://en.wikipedia.org/wiki/TagPro); [game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html); [release notes](https://tagpro.koalabeast.com/releasenotes)).

### Rendering, sound and replays

Balls are sprites in the texture atlas (`redball`/`blueball`), rotated by their physics angle ([tagpro-balls-3d hooks](https://raw.githubusercontent.com/keratagpro/tagpro-balls-3d/master/src/lib/init_3d.js)). Splats are permanent decals sent as `splat {t, x, y}` events in pixels ([tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)). Because the server culls to roughly the canvas size, the camera is almost certainly centred on your own ball at 1:1 scale. That is inferred: no source documents camera smoothing, look-ahead or shake.

The sound set is small: about 20 short effects ([game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html); [TagPro SoundPacks](https://github.com/wilcooo/TagPro-SoundPacks)). They cover burst, alert, cheering, drop, sigh, powerup, pop, click, explosion, countdown, go, degreeup, teleport, bing and mark, plus friendly variants of drop and alert, a long alert, a looping **wind** track that ramps up with motion, and an overtime cue. The names suggest deliberate good-news and bad-news pairs (cheering and sigh, drop and friendlydrop, alert and friendlyalert), but which event triggers which sound is not documented.

Official replays are newline-delimited JSON, one `[ms, eventName, payload]` record per event. In effect they are the same socket stream a client receives, recorded from the unculled recorder view, so a replay viewer can reuse the live client's event handlers ([tagpro-timeline extract.js](https://raw.githubusercontent.com/BambiTP/tagpro-timeline/main/extract.js)). The older tagpro.eu format stores bit-packed event streams at 60 frames per second and publishes its match data openly ([tagpro.eu format](https://tagpro.eu/?science)).

### Modding surface and the asset caution

Userscripts hook a global `tagpro` object, using `tagpro.ready` for lifecycle, `tagpro.socket.on/emit` for network events, `tagpro.players` for state, and wrapped `tagpro.renderer.*` methods to change drawing ([nabbynz gist](https://gist.github.com/nabbynz/11f2a4a74723c7cb33cc); [tagpro-balls-3d](https://raw.githubusercontent.com/keratagpro/tagpro-balls-3d/master/src/lib/init_3d.js)). Texture packs swap a fixed set of PNG sheets (tiles, splats, three speed pads and three portals), and the game ships 56 built-in packs ([game.html](https://raw.githubusercontent.com/BambiTP/tagpro-local/main/public/game.html); [release notes](https://tagpro.koalabeast.com/releasenotes)). Fixed file names, with no special tooling required, were enough to grow a large art scene.

**Asset caution.** tagpro-local appears to redistribute official TagPro material: the `global-game.js` client bundle, the extracted Box2DWeb build, about 60 texture-pack folders and the sound files ([tagpro-local repo](https://github.com/BambiTP/tagpro-local); [textures](https://github.com/BambiTP/tagpro-local/tree/main/public/textures); [sounds](https://github.com/BambiTP/tagpro-local/tree/main/public/sounds)). It is the best available window into how TagPro *behaves*. It is not a source of code, art or audio for an original game: measure against it, but do not copy from it.

### What a 2026 recreation would likely choose

What follows is this report's inference. For physics, a recreation would keep a fixed 60 Hz step in a Box2D-family engine shared by client and server. Planck.js (a JavaScript rewrite of Box2D), Box2D v3 compiled to WebAssembly, and Rapier2D are the modern candidates; a HaxBall-like project, kinetic_ball, chose Rapier2D with peer-to-peer WebRTC networking ([kinetic_ball](https://awesome.ecosyste.ms/projects/github.com%2Fanibalanto%2Fkinetic_ball)). Expect to retune constants, because a different solver changes how bounces and wall slides feel. TagPro's networking pattern is worth keeping: key edges up, key states and sparse snapshots down, immediate corrections on contact. Pair it with a 2D sprite renderer using an atlas so skins work, NDJSON event logs for replays, and an image-plus-JSON map format. To tune, parse real TagPro replays with tagpro-timeline and compare your acceleration curves and collision response against them, using them as a yardstick rather than as content.

## Principles for an original game with the same feel

What follows are design principles drawn from the evidence above. None of them is a recipe to reuse TagPro's name, its ball-and-tile art, its sounds, its maps or any other asset.

**Make inertia the skill, and tune it in seconds and tiles.** Set your ramp, glide and reversal times deliberately and check them against your map scale. TagPro's reference ratios are about 2.8 s to 90% speed, a 12-tile glide, 1.2 s to stop, and a top speed of about 6 tiles/s on maps tens of tiles across. Decide on purpose whether diagonals are normalised; TagPro's choice not to normalise turned "go diagonal" into a discoverable technique. Let the speed cap block further acceleration rather than clamp velocity, so pushes overshoot it and then decay. That overshoot is a large part of the excitement.

**Give the player one verb and let contact rules do the rest.** A short, explicit table of what happens when bodies touch (who pops, who pushes, who grabs) generates more emergent technique than extra buttons. Resolve tags after the physics step so the bump still lands visibly.

**Build an objective economy whose rules interlock.** Judge any original objective rules by the standoffs and comebacks they produce, the way TagPro's three flag rules produce holds, chases and regrab chains. Pair that economy with a pressure valve against stalemates: overtime that favours attackers, growing respawns or a mercy end. Add small grace windows, like the 250 ms grab immunity, wherever an instant rule would otherwise feel unfair.

**Keep elements deterministic, timed and single-purpose, under a colour grammar.** Each element should change motion or survival, on a visible timer or at a fixed place. Use team hue for ownership, a neutral colour for shared elements, darkness for danger and greys for structure. Size elements in the units your physics defines (glide length, boost carry, blast radius). Cap open space and free escapes the way TagPro's mapmakers learned to.

**Remove downtime at every scale.** Death should cost seconds, objectives should reset instantly, and matches should last minutes and end when decided.

**Let the physics dictate the netcode.** If motion is predictable, broadcast inputs and predict every body locally, send sparse snapshots, and correct immediately on contact. Keep contact outcomes on an authoritative server.

**Design for a small population from day one.** TagPro's late fixes show the failure modes to plan for: minigames for 1–5 players, automatically expanding regions, ranked tiers that scale with population, flags for new players, and team balancing applied only to predicted blowouts. Bots, flexible team sizes and modes that work with few players cost less to design in than to retrofit.

**Keep progression cosmetic and welcome modding, with a clear competitive line.** TagPro built identity without touching gameplay through flair, degrees and credit for community content: flair for a map in rotation, a featured texture pack or a song in the playlist. Its whitelist rule (no extra information for players; anything goes for spectators) is a good template for a deliberate plugin API.

**Keep entry frictionless.** No login, one URL and a minute of explanation are what let a hard-to-describe game recruit through word of mouth.

## Source conflicts and evidence limits

### What could not be read, and what that weakens

Several key sources could not be read directly. **Reddit**, including r/TagPro, its wiki, r/TagProTesting, r/MLTP and all their threads, blocked the fetch tool, and most mirror sites were down or refused requests. **The TagPro Fandom wiki** returned HTTP 402. **archive.org** was unreachable, as were the Koalabeast blog and the original Indie Game Insider article. As a result, everything this report attributes to Reddit guides, the r/TagPro wiki (physics, glossary, history, map creation), Liquid's and other mapmaking guides, and TPFG community updates rests on **search-engine snippets of mirror pages** rather than full reads.

That most weakens four parts of the report. The section on why TagPro feels good has almost no first-hand player testimony. Terminology and technique coverage leaves definitions of anchor, n1, ninja grab, OFM and mercy unverified, and its juke names come from one unofficial site. Map design craft lacks the full guides, the committee's judging rubric and concrete numbers on map dimensions. And pre-2022 history lacks introduction dates for gates, portals, bombs and Neutral Flag, the fate of TagPro Next, peak player counts and Riggs's own intent. The physics wiki was also seen only in snippets, but the code-derived constants largely compensate.

The one detailed guide site that could be read, **TagPro Nexus Hub**, is unofficial and uncited, hosted on an AI app-builder domain, and demonstrably wrong in places. For example, it calls ELTP and OLTP "developmental" and "open-entry" leagues, while the official site lists them as the European and Oceanic leagues. Nothing here rests on Nexus Hub alone without a label.

### Conflict register

| Topic | Position A | Position B | How this report treats it |
|---|---|---|---|
| Casual match length and win rule | 12 min, cap limit 3 (2014 press; 2016 lobby defaults) | up to 6 min, ends at a 3-cap lead (Wikipedia; Play Store; tagpro-local) | Probably a change over time; 6 min with 3-cap mercy treated as current casual, 12/3 as classic; "first to 3" vs "lead of 3" unresolved |
| Ranked vs league length | 8 min, 5-cap mercy (ranked) | 10-min games (NA leagues) | Different queues, not a contradiction |
| Juke Juice multiplier | ×1.24 (BamBall/tagpro-local; wiki snippet 1.86 m/s²) | ×1.25 (tagprobot-ml; wiki snippet "25%" → 1.875) | ×1.24 preferred (replay-fitted); the 0.4% difference is imperceptible |
| Team-tile acceleration | ×1.48 | ×1.50 | Same treatment; damping holds speed to ≈4.4 m/s, below the 5 m/s cap |
| Portal cooldown default | 0 ms (editor default) | 20 s (unofficial guide) | Unresolved; official notes confirm portals show respawn timers |
| Wall friction | 0.2 (BamBall) | 0.5 (tagpro-local) | Unresolved; effective restitution is 0.2 either way |
| Collision elasticity | restitution 0.2 (code) | fully elastic (unofficial guide) | Code preferred |
| Rolling Bomb radius | 5 tiles (lobby default; BamBall) | 4.25 tiles / 1.70 m (tagpro-local) | Unresolved |
| Explosion strength | lobby 5 / 3 / 1 | clone 1.25 / 0.75 / 0.25; tagpro-local 3.90 / 3.31 | Ratios agree; absolute units uncertain |
| Spike radius | 14 px (BamBall, tagpro-local) | 12 px (2013 texture-pack author, unsure) | 14 px preferred |
| Speed-cap behaviour | stops further acceleration only (BamBall) | clamps velocity (tagprobot-ml) | Stop-acceleration version preferred (replay-fitted) |
| Acceleration measurement | 3.75 tiles/s² (code) | 0.22 blocks/s² (informal Prezi timing) | Code preferred; the Prezi likely measured average speed gain |
| Position snapshot rate | 250 ms described as the clone's own choice (one note) | 15 ticks ≈ 250 ms in tagpro-local; ≈4 Hz in official replays | ≈4 Hz accepted as real TagPro behaviour |
| `p` packet `a` / `ra` fields | `a` = angular velocity, `ra` = angle (tagpro-local) | `a` = angle, `ra` = spin (tagpro-timeline) | Unresolved |
| TagPro holder vs enemy | nothing unless someone carries (clone, both-TagPro case) | both pop (Wikipedia wording) | Unresolved; may describe the same case |
| Button → gate switching | majority team on the button sets the colour (clone) | presser's colour; opposing pressers cancel (unofficial guide) | Unresolved |
| Trial map frequency | weight 0.75 (maps.json) | half frequency (maps page text) | Data preferred |
| Spike "respawn" | 3 s (unofficial guide) | spikes are static tiles | Treated as an error |
| Gravity wells introduced | after April Fools 2014 (TV Tropes) | gravity April Fools event dated 2015 (flair page) | Unresolved |
| NA rulebook version | Season 39 (one research pass) | Season 34 (another pass) | Unresolved; MLTP itself reached Season 40 |
| Site footer year | © 2016 (fetched rendering) | © 2026 (live browser view) | Live view preferred |
| "Boating" (stalling a cap) | described as a delay (quickguide) | described as banned (unofficial guide) | Legality unresolved |

## Conclusion

The most useful finding is that TagPro's numbers form one scale. Top speed is about 6 tiles/s and a glide runs about 12 tiles. A boost carries about 25 tiles and a bomb reaches 7. Open space should cover at most a quarter of a map. A pop costs 3 s, and power-ups cycle every 60 s. These values only make sense together. The feel is not any single constant; it is the ratio between how far a commitment carries you, how long it takes to undo, and how much map exists to exploit it. An original game reaching for the same quality should choose its own ratios first and then derive map metrics, hazard radii and timers from them, rather than borrowing TagPro's absolute values.

The project's history makes the same point from the other side. The parts TagPro's volunteer maintainers refused to touch for six years, the physics, the tile set and the three flag rules, carried its reputation. What failed was reach rather than feel: browser-only distribution, a stalled rewrite, and a shrinking pool of players separated by a large skill gap. No successor has filled that space. A new game that keeps the slow-ramp, one-verb, interlocking-rule core, but is designed to work with a few players and to onboard newcomers gently, would be entering an open niche rather than a crowded one.

## Appendix A: Glossary

| Term | Meaning | Source |
|---|---|---|
| TPU | "TagPro unit": a Box2D metre = 100 px = 2.5 tiles | [tagprobot](https://github.com/chauncy-crib/tagprobot/blob/HEAD/src/control/constants.js) |
| Ball | a player (as in "Most Valuable Ball") | [mltp.gg](https://www.mltp.gg/) |
| Cap | capture: enemy flag brought to your stand while your flag is home | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |
| Grab | picking up the enemy flag; a *free* grab is a regrab with no defender preventing | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| FC | flag carrier | [AoPS](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag) |
| Hold | time a carrier keeps the flag; H/G = hold per grab | [tagpro.eu FAQ](https://tagpro.eu/?faq) |
| Prevent | time spent defending your base, split among defenders present | [tagpro.eu FAQ](https://tagpro.eu/?faq) |
| Return | popping the enemy carrier, sending your flag home | [AoPS](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag) |
| Tag / Pop | tag = popping an enemy by touch; pop = your ball bursting (tag, spike, gate) | [tagpro.eu FAQ](https://tagpro.eu/?faq) |
| NRTag | non-return tag (via gate or TagPro power-up) | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| Pups: JJ, RB, TP | power-ups: Juke Juice (acceleration), Rolling Bomb (push and pop shield), TagPro (pop anyone by touch) | [AoPS](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag) |
| Top Speed | retired power-up that raised max speed | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |
| Re / regrab | waiting on the empty enemy flag tile to grab the instant it returns | [quickguide snippet](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) |
| Regrab chain | repeated grab, pop, regrab sequences | [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/offense) |
| Anti-re | blocking the enemy regrabber so a returned flag resets | [glossary snippet](https://axebps-redlib.hf.space/r/TagPro/wiki/glossary) |
| Handoff | dropping or popping so a teammate regrabs (stat: within 2 s) | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| Out | a grab that leads to a cap, a 6 s+ hold, or a 4 s+ hold ending nearer home | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| Kiss | two opposing carriers touch; both pop, both flags reset | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |
| Takeover | a return with a simultaneous grab (common in NF) | [tagpro.eu FAQ](https://tagpro.eu/?faq) |
| Key return / Save | return within 2 s before a teammate's cap / return within 6 tiles of the enemy flag while your team holds none | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| Snipe | boosting or bombing into a distant player, usually the carrier | [AoPS](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag) |
| Poost | the push from a popping ball; also a deliberate self-pop to shove someone | [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary) |
| Spiking | popping yourself on purpose (counted as NDPop / NTPop in stats) | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| Juke | baiting a chaser's momentum one way, then cutting the other | [Infinity's guide snippet](https://redlib.ssps.io/r/TagPro/comments/2oevl3/infinitys_guide_to_offense) |
| Contain / Get ahead / Lead / Block | cut off a carrier's exits / get between the carrier and their base / escort from in front / obstruct a path | [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary) |
| Grab D / No-grab D | let them grab, then pop them / bump them off the flag before they grab | [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/defense) |
| Flaccid | grabbing and being popped immediately | [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary) |
| Nubstep | leaving your regrab spot to chase and losing the cap | [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary) |
| Boat | delaying or stalling a cap (legality disputed) | [quickguide snippet](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) |
| O / D; Solo D / 2D | offence / defence; number of defenders preventing a grab | [TagPro Reference](https://tagpro-reference.com/resources/glossary/) |
| Juking area / chasey / chokey | open manoeuvring space / maps with too much / too little of it | [Liquid's guidelines snippet](https://axebps-redlib.hf.space/r/tagpromapsharing/comments/2akrpi/liquids_mapmaking_guidelines) |
| Grab elements | boosts, bombs and buttons that make escapes from a base easy | [Syn's essay](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE) |
| Splat | permanent mark left where a ball popped | [tagpro.eu format](https://tagpro.eu/?science) |
| Pub / Casual; Group | public game (renamed Casual in 2025); private lobby with custom settings | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| NF | Neutral Flag: one central flag carried to your colour's end zone | [Wikipedia](https://en.wikipedia.org/wiki/TagPro) |
| Golden cap | next capture wins (ranked and league overtime) | [NALTP rules](https://github.com/NALTP/Rules) |
| Clutch Time | end-of-game rule added Aug 2024 (details not found) | [release notes](https://tagpro.koalabeast.com/releasenotes) |
| Degrees (°) | account level that counts wins; 15° needed for ranked | [flair page](https://tagpro.koalabeast.com/flair) |
| Flair | cosmetic badge next to your name | [flair page](https://tagpro.koalabeast.com/flair) |
| Rolling 300 | win rate over your last 300 public games | [leaders page](https://tagpro.koalabeast.com/leaders) |
| Someball (sb) / Smurf / mb | unnamed (often new) player / veteran on a new account / "my bad" | [quickguide snippet](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) |
| MLTP / mLTP / NLTP | Major / Minor / Novice League TagPro (NA) | [NALTP rules](https://github.com/NALTP/Rules) |
| ELTP / OLTP / NFTL | European and Oceanic leagues; Neutral Flag TagPro League | [competitive page](https://tagpro.koalabeast.com/competitive) |
| Snauction / Pick-ban / MVB | auction-plus-pick draft in TagCoins / playoff map selection / Most Valuable Ball | [NALTP rules](https://github.com/NALTP/Rules); [mltp.gg](https://www.mltp.gg/) |
| TPFG / MTC | TagPro Future Group (volunteer stewards) / Map Test Committee | [volunteers page](https://tagpro.koalabeast.com/volunteers); [flair page](https://tagpro.koalabeast.com/flair) |

## Appendix B: Sources and repos worth keeping open

| Source | Use it for | Reliability and caveats |
|---|---|---|
| [BambiTP/tagpro-local](https://github.com/BambiTP/tagpro-local): `engine/constants.js`, `engine/game.js`, `engine/mapLoader.js`, `docs/PRESETS.md` | Physics constants, server loop, socket events, `p` packet shape, view culling, map loading, lobby presets | Strongest reverse-engineering (replay-fitted, Oct 2026). **Bundles official client code, textures and sounds: read for behaviour only, never copy** |
| [BambiTP/tagpro-timeline](https://github.com/BambiTP/tagpro-timeline) | Parsing official `.ndjson` replays into keypresses, positions and events to measure real motion | High; event times within 2 frames of tagpro.eu |
| [chauncy-crib/tagprobot](https://github.com/chauncy-crib/tagprobot) and [tagprobot-ml](https://github.com/chauncy-crib/tagprobot-ml) | Independent 2019 confirmation of acceleration, top speed, damping and radius | High for core constants; dormant |
| [BambiTP/BamBall](https://github.com/BambiTP/BamBall) | Clone with commented constants, contact rules, explosion maths and client-side correction smoothing | Medium; same author as tagpro-local, so not independent |
| [TagPro release notes](https://tagpro.koalabeast.com/releasenotes) | Dated official changes, Aug 2022 – Nov 2026 (older entries being backfilled) | Official |
| [tagpro.koalabeast.com/maps.json](https://tagpro.koalabeast.com/maps.json) and [/maps](https://tagpro.koalabeast.com/maps) | Live rotation, weights, ratings and authors | Official data |
| [steppin/tagpro-map-editor](https://github.com/steppin/tagpro-map-editor) and [tagpro.eu map editor](https://tagpro.eu/map-editor/) | Tile colour codes, JSON sidecar, symmetry tools, button and portal settings | High for the format |
| [tagpro.eu FAQ](https://tagpro.eu/?faq) and [format page](https://tagpro.eu/?science) | 60 fps event model, stat definitions, open match data since 2015 | High |
| [TagPro Reference glossary](https://tagpro-reference.com/resources/glossary/) | Advanced stat vocabulary (Out%, handoffs, key returns, saves) | High for definitions |
| [NALTP rules](https://github.com/NALTP/Rules), [mltp.gg](https://www.mltp.gg/), [competitive page](https://tagpro.koalabeast.com/competitive) | League formats, drafts, overtime rules, champions | High |
| [Group-settings userscript (2016)](https://github.com/TagproMLTP/TagproScriptsWhitelist/blob/HEAD/Scripts/UI%20Enhancements/group-enhancements0.1.1.user.js) and [script whitelist](https://github.com/TagProMLTP/TagProScriptsWhitelist) | Official lobby defaults (timers, physics multipliers); competitive mod policy | Official defaults as of Jan 2016 |
| [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) | Rules summary, press history, server list | Medium; some claims marked "citation needed" |
| [Gameverse 2014 review](https://gameverse.com/2014/06/25/tagpro-capture-the-flag-has-never-been-so-much-fun/) | Contemporary account of feel and rules | Medium; 2014 rules |
| [r/TagPro physics wiki](https://www.reddit.com/r/TagPro/wiki/physics) | The community's canonical physics write-up | Could not be read; seen only via snippets. Read it directly if you can |
| [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/physics) | Readable beginner guides, technique names | Low; unofficial, uncited, contains errors |
| [wilcooo/TagPro-SoundPacks](https://github.com/wilcooo/TagPro-SoundPacks) | Sound-event names and how sound packs work | Medium; dormant |
| [kinetic_ball](https://awesome.ecosyste.ms/projects/github.com%2Fanibalanto%2Fkinetic_ball), [haxhtml5](https://github.com/dugokontov/haxhtml5) | Open-source examples of related browser ball games | Stack-level reference only |
