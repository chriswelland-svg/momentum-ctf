# TagPro map elements (tiles) and map design craft

Research notes, compiled 4 December 2026.

**Source quality note for the report writer.** Reddit (where most TagPro documentation lives: the r/TagPro and r/TagProTesting wikis) and the TagPro Fandom wiki could not be fetched directly: reddit.com is blocked for the fetch tool, most redlib mirrors were down, and Fandom returned HTTP 402. Facts marked "(search excerpt)" come from search-engine excerpts of those pages, not a full read, so treat them as slightly weaker. The strongest primary sources used are:
- the map editor source code (steppin/tagpro-map-editor `map.js` and `main.js`);
- the live tagpro.eu map editor page;
- the official `tagpro.koalabeast.com/maps` page and its `maps.json` data feed, fetched December 2026.

"TagPro Nexus Hub" (tagpro-nexus-hub.lovable.app) is an unofficial fan guide that cites no sources and says it was last updated 8 Aug 2026. It is the only source for several timers, and some of its claims look wrong (flagged below). Use its numbers only with a caveat.

## 1. Full catalogue of tiles and map elements and what each does

### Takeaway
TagPro uses about 30 tile types. The building blocks are:
- floor and walls, with 45° diagonal walls;
- team-tinted floor tiles (red, blue and yellow);
- red, blue and yellow (neutral) flags, plus red and blue endzones;
- neutral and team boosts (speed pads);
- spikes and bombs;
- buttons, and gates with four states (off, on/green, red, blue);
- neutral and team portals;
- power-up spawn tiles;
- gravity wells and mars balls;
- red and blue spawn tiles.

Each one does a single thing that reads at a glance. Boosts launch a ball at about 3× normal speed. Spikes pop on contact. Bombs push balls away rather than popping them. Gates pop whichever team their colour says. Buttons switch gates or set off bombs while someone stands on them.

### Cited Findings

**Master tile list (from the map editor's tile definitions).** The editor defines these tile types:
- empty/background, floor and wall;
- four 45° walls (bottom-left, top-left, top-right, bottom-right);
- switch (button), spike, bomb, power-up;
- speedpad (boost), blue speedpad, red speedpad;
- yellow floor, red floor, blue floor;
- four gate types (offField, onField, redField, blueField);
- portal, red portal, blue portal;
- yellow flag, red flag, blue flag;
- red spawn, blue spawn, red endzone, blue endzone;
- gravity well and mars ball.

Source: [steppin/tagpro-map-editor map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)

**Floor and walls**
- Plain floor is the walkable tile. Square walls are solid. Four diagonal wall tiles fill half a tile each, giving 45° slopes in each corner orientation. The "empty" background tile is the void outside the map. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)

**Team tiles (coloured floor)**
- Team tiles give extra acceleration and a higher top speed to players standing on their own team's colour. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) (search excerpt of the article)
- An unofficial guide adds three claims:
  - the boost is "double max speed";
  - team tiles do nothing while you carry the flag;
  - yellow tiles work for both teams, and enemy-colour tiles give neither benefit nor penalty.

  The "double" figure is unverified, and Wikipedia only says "increase". — [TagPro Nexus Hub: map elements](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- A yellow (neutral) floor tile exists in the editor alongside red and blue floor. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)

**Flags and flag stands**
- Red and blue flags are each team's base flag. The yellow flag is a neutral flag used on centre-flag maps. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
- Core rules from the unofficial guide:
  - Touching your own flag does nothing.
  - Touching the enemy flag picks it up, with a brief grab immunity of about 0.25 s.
  - You can only capture while your own flag is home.
  - A faded marker shows the empty stand.

  Source: [TagPro Nexus Hub: map elements](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- Popping a flag carrier sends the flag back to its base and respawns the popped ball. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- On neutral-flag maps, the unofficial guide says either team can grab the yellow flag. Popping the carrier passes the flag straight to the tagger. A spike, gate or disconnect resets it to the centre. — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- The official map data labels every map as either "ctf" (two-flag capture the flag) or "nf" (neutral flag). Both types are in current rotation. — [tagpro.koalabeast.com/maps.json](https://tagpro.koalabeast.com/maps.json)

**Endzones**
- Red and blue endzone tiles exist. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
- The unofficial guide says "only your own colour scores" in an endzone. The report writer should not treat this as settled (see Gaps). — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)

**Boosts (speed pads)**
- A boost raises a player's speed to three times normal when the ball rolls over it. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) (search excerpt)
- The launch follows the ball's current direction of travel, not a direction drawn on the pad. Team-coloured pads only work for their own team. — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- Boosts respawn every 10 seconds. — [r/TagPro wiki quickguide "getting better at TagPro"](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) (search excerpt); the unofficial Nexus Hub guide gives the same 10 s figure.
- There are three boost tile types: neutral (yellow), red and blue. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)

**Spikes**
- Spikes are fixed round hazards, and touching one pops the player at once. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) (search excerpt)
- A popping ball shoves nearby balls. Players call a deliberate self-pop next to a teammate a "poost" (pop-boost). — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- The same site says spikes "respawn after 3 seconds". This looks like a mix-up with player respawn, because spikes are static tiles, so treat it as unreliable.
- The r/TagPro creation wiki lists a community analysis by Moosen titled "Spikes = Portals" about handoffs. Spikes are used deliberately as pass and boost tools, not just hazards. — [r/TagPro wiki: maps/creation](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/creation) (search excerpt)

**Bombs**
- A bomb goes off when touched or when a linked button is pressed. It does not pop anyone. It pushes balls away from its centre, harder the closer they are. — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- The same site gives a blast radius of about 7 tiles. This is unverified.
- After going off, a bomb sits as an inactive "ash" sprite and respawns 30 seconds later. — [r/TagPro wiki quickguide](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro) (search excerpt); [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)

**Buttons and gates**
- A gate's colour is its state:
  - Grey (off): everyone passes.
  - Green (on): everyone pops.
  - Red: red passes, blue pops.
  - Blue: blue passes, red pops.

  Source: [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- Wikipedia (search excerpt) agrees that gates let same-colour balls through and pop opposing balls. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- Gates can have a defaultState of "red", "blue", "on" or "off", set per gate in the JSON. A gate with no state set defaults to "off". — [r/TagProTesting wiki: HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt); the editor's import code also falls back to "off" ([map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js))
- Buttons ("switches") change their linked gates while pressed, and can also set off linked bombs. One button can control any number of gates and bombs. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) (search excerpt)
- Button timer: the default of 0 seconds means a pressed button releases as soon as the player rolls off. A positive timer keeps it active for that long. A negative value keeps it active for good once pressed. — [tagpro.eu map editor](https://tagpro.eu/map-editor/)
- The unofficial guide says standing on a button turns the gate your team's colour until you step off, and that red and blue players pressing the same gate cancel out. This conflicts with the simpler on/off model in the JSON format. — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)

**Portals**
- Neutral, red and blue portal tiles exist. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
- Each portal in the JSON has a `destination` (x, y) and a `cooldown`. A portal with no destination works only as an exit, which gives one-way portals. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js); [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)
- The editor's default portal cooldown is 0 ms, settable per portal or for all portals. — [tagpro.eu map editor](https://tagpro.eu/map-editor/); [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
- The unofficial guide makes several claims that differ from the editor:
  - Both ends usually go on a 20 s cooldown "by default" (the editor default is 0 ms).
  - Arriving sends out a shove.
  - Team portals only carry their own colour.
  - Camping an exit can return enemy carriers.

  Source: [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)

**Power-ups.** A power-up tile is a fixed spawn point, and the power-up that appears there is one of these four:
- **TagPro** (green ring): any opponent you touch pops. — [TagPro Nexus Hub: power-ups](https://tagpro-nexus-hub.lovable.app/guides/power-ups)
- **Rolling Bomb**:
  - Touching an enemy pushes away all nearby players, friend or foe.
  - It is the only power-up that can be used up early. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) (search excerpt)
  - After a rework, the unofficial guide says it can be fired with the spacebar. It also saves you from one pop automatically (spikes, green or enemy gates, a TagPro'd enemy, a tag while carrying). It is used up either way. — [TagPro Nexus Hub: power-ups](https://tagpro-nexus-hub.lovable.app/guides/power-ups)
  - A player essay calls the rework a buff that may have made it too strong. — ["Say NO to No Kiss" (Google Doc, player "Syn")](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)
- **Juke Juice**:
  - Raises acceleration, by 25% according to the r/TagPro physics wiki. — [r/TagPro wiki: physics](https://red.127.pp.ua/r/TagPro/wiki/physics) (search excerpt)
  - In overtime, every flag carrier automatically gets Juke Juice. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
  - A recent r/TagPro patch-note post (shown in search as "about two weeks ago", so roughly November 2026) says pressing spacebar while holding Juke Juice now gives a small boost in your direction of travel and uses up the Juke Juice. — [r/TagPro via reddit.rtrace.io](https://reddit.rtrace.io/r/TagPro) (search excerpt; exact date not verified)
- **Top Speed** (historic): raised the ball's maximum speed. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro) (search excerpt)
  - It was replaced by Juke Juice and now appears only on "throwback" maps. — [TagPro Nexus Hub: power-ups](https://tagpro-nexus-hub.lovable.app/guides/power-ups)
- **Durations and respawns**: power-ups last about 20 s. — ["Say NO to No Kiss"](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)
  - A power-up respawns 60 s after pickup. — [TagPro Nexus Hub: power-ups](https://tagpro-nexus-hub.lovable.app/guides/power-ups) (unofficial, uncited)
  - The essay also says power-up spawn indicators were added, and that players leave their offence and defence 5–10 s early to contest power-up spawns. — ["Say NO to No Kiss"](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)
  - It also says "Rubber Band Ball" was a power-up that never left the test server. — [TagPro Nexus Hub: power-ups](https://tagpro-nexus-hub.lovable.app/guides/power-ups)

**Gravity wells**
- A gravity well is a tile type with its own sprite. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js); [steppin/tagpro-map-editor repo files (gravitywell.png)](https://github.com/steppin/tagpro-map-editor)
- It pulls players in, harder up close, and you escape by circling the outer edge. The unofficial guide calls it effectively retired, with no current rotation map using one. — [TagPro Nexus Hub](https://tagpro-nexus-hub.lovable.app/guides/map-elements)

**Mars ball**
- A mars ball is a large physical ball placed via the JSON `marsballs` array. It can sit on top of any tile type. — [tagpro.eu map editor](https://tagpro.eu/map-editor/); [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
- I found no fetched source describing its gameplay effect (see Gaps).

**Spawns**
- Red and blue spawn tiles mark where players appear. Spawn points can only go on floor or team tiles.
- Each spawn point has a radius (default 5 tiles; 0 forces spawning on that exact tile) and a weight (default 1; higher means more spawns there).

  Source: [tagpro.eu map editor](https://tagpro.eu/map-editor/)
- The unofficial guide gives about 3 s for the normal pop-to-respawn delay. Wikipedia says only that the overtime death penalty makes respawns longer. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)

**Game modes that change how tiles behave**
- The editor stores a map `gameMode`. Its import code recognises "gravity" and "gravityCTF", the side-on gravity variants. — [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
- The editor also has a "potato timer" setting in milliseconds, for a hot-potato flag variant. — [tagpro.eu map editor](https://tagpro.eu/map-editor/)

**Basic match rules (context)**
- Teams of up to 4, so at most 8 players.
- Games last up to 6 minutes and end early at a 3-capture lead. A tied game goes to sudden-death overtime.
- First released February 2013 (by Riggs, in Node.js).

Source: [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)

### Inferences
- Every element changes either motion (boost, bomb, team tile, portal, gravity well) or survival (spike, gate, TagPro). Almost all of them are timed or position-based, never random. That is a large part of the "simple, learnable" feel.
- The biggest design levers are boost placement and button/gate wiring. Both are "skill-gated" tools that reward reading the map: aiming the boost, or knowing when a teammate is about to release a button.
- Bombs push rather than kill. Spikes are fixed and lethal. Gates are lethal only to the wrong team. This gives a clean three-way split of hazard types (push, kill-all, kill-by-team) that a new game could reuse.

### Gaps
- **Exact button-to-gate toggle behaviour.** It is unconfirmed whether pressing a button flips off↔on, turns the gate the presser's team colour, or applies a state stored per toggle. A red player and a blue player pressing at once is also unconfirmed. The JSON excerpt and the unofficial guide disagree, and the primary wiki page (r/TagProTesting HowToMap) could not be fetched in full.
- **Team-boost respawn** (assumed 10 s, like neutral boosts, but unconfirmed). Also unconfirmed: the in-game portal cooldown when the JSON gives none (20 s or 0), bomb blast radius and force, and the power-up respawn (60 s comes only from the unofficial site).
- **Mars ball gameplay**: how it scores and how heavy it is. No fetched source says.
- **Endzone scoring direction** on neutral-flag maps: whether you carry the yellow flag to your own endzone or the enemy's. The only source is the unofficial guide, so this is not confirmed.
- **Exact physics constants** (acceleration, top speed, ball radius): the r/TagPro physics wiki could not be fetched.
- **Dates**: when Top Speed was replaced, when Rolling Bomb was reworked, and when gravity wells left rotation are not documented in the fetched sources.

## 2. How elements are linked, and the map file format (PNG + JSON, pixel colour codes)

### Takeaway
A TagPro map is a PNG where each pixel is one tile, identified by an exact RGB colour, plus a JSON "logic" file. The JSON holds:
- map info (name, author, game mode);
- gate default states (`fields`);
- button wiring and timers (`switches`);
- portal destinations and cooldowns (`portals`);
- spawn points with radius and weight (`spawnPoints`);
- mars ball positions (`marsballs`).

All four gate types share one pixel colour (#007500). The JSON's `defaultState` is what tells them apart.

### Cited Findings
- **Format.** Maps are a PNG (one pixel = one tile, top-left pixel = (0,0)) plus a JSON file for logic such as button behaviour and portal locations. — [r/TagProTesting wiki: HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt)
- **Size limit.** The wiki says the PNG "currently cannot be greater than 3600 pixels". This most likely means total tile count (for example 60×60), but the phrasing is ambiguous and may be out of date. — [HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt)
- **Pixel colour table**, from the editor's tile definitions: [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)

| Element | RGB | Hex |
|---|---|---|
| Empty / background | 0,0,0 | #000000 |
| Floor | 212,212,212 | #D4D4D4 |
| Wall (square) | 120,120,120 | #787878 |
| 45° wall, top-left | 64,128,80 | #408050 |
| 45° wall, top-right | 64,80,128 | #405080 |
| 45° wall, bottom-left | 128,112,64 | #807040 |
| 45° wall, bottom-right | 128,64,112 | #804070 |
| Button (switch) | 185,122,87 | #B97A57 |
| Spike | 55,55,55 | #373737 |
| Bomb | 255,128,0 | #FF8000 |
| Power-up | 0,255,0 | #00FF00 |
| Boost (neutral speedpad) | 255,255,0 | #FFFF00 |
| Red boost | 255,115,115 | #FF7373 |
| Blue boost | 115,115,255 | #7373FF |
| Red team tile | 220,186,186 | #DCBABA |
| Blue team tile | 187,184,221 | #BBB8DD |
| Yellow team tile | 220,220,186 | #DCDCBA |
| Gate (all states: off/on/red/blue) | 0,117,0 | #007500 |
| Portal (neutral) | 202,192,0 | #CAC000 |
| Red portal | 204,51,0 | #CC3300 |
| Blue portal | 0,102,204 | #0066CC |
| Red flag | 255,0,0 | #FF0000 |
| Blue flag | 0,0,255 | #0000FF |
| Yellow (neutral) flag | 128,128,0 | #808000 |
| Red spawn | 155,0,0 | #9B0000 |
| Blue spawn | 0,0,155 | #00009B |
| Red endzone | 185,0,0 | #B90000 |
| Blue endzone | 25,0,148 | #190094 |
| Gravity well | 32,32,32 | #202020 |
| Mars ball | not a pixel colour; set in the JSON `marsballs` array | n/a |

- The r/TagProTesting wiki's own colour table matches these values for background (000000), wall (787878), floor (D4D4D4), red flag (FF0000), blue flag (0000FF) and yellow flag (808000). — [HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt)
- **JSON structure**, from the editor's export and import code: [map.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/map.js)
  - `info`: name, author, gameMode.
  - `fields`: keyed by `"x,y"`, each with `defaultState` (on/off/red/blue).
  - `switches`: keyed by `"x,y"`, each with a list of target positions it toggles (gates and bombs), plus a `timer`.
  - `portals`: keyed by `"x,y"`, each with `destination: {x, y}` and `cooldown`.
  - `marsballs`: a list of `{x, y}`.
  - `spawnPoints`: `red` and `blue` lists of `{x, y, radius, weight}`.
  - Defaults: portal cooldown 0, button timer 0, spawn radius 5, spawn weight 1.
- **Linking in the editor UI.** Shift-click a portal to set its cooldown, or shift-click the portal palette icon to set all of them. Shift-click a button to set its timer. Ctrl-click a placed element to select that tile type. — [tagpro.eu map editor](https://tagpro.eu/map-editor/)
- **Convention.** The red flag goes in the north or west of the map and the blue flag in the south or east. — [HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt)
- **Hand-making maps.** A GIMP palette of the tile colours is provided for drawing maps by hand, though the wiki does not recommend it. — [HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt)

### Inferences
- The "pixel art + small JSON" format is very cheap to author, diff and share. Map logic stays tiny because only interactive tiles (gates, buttons, portals, spawns) need JSON entries. This model would transfer directly to a new game.
- Sharing one colour across all gate states is a quirk worth avoiding in a new game: the PNG alone cannot be rendered correctly without the JSON.

### Gaps
- Exact JSON key spellings for switch targets (for example `toggles` vs `toggle`, and whether each target carries its own state). The editor summary was paraphrased, and the full HowToMap page was not readable.
- Whether the 3600 limit still applies, and whether it means pixels in total or per side.
- Any newer tiles added after the steppin editor code was written. The RondingTagPro fork and Fortunate Maps editor may define more, such as potato flags. These could not be checked.

## 3. Map-making tools, testing, and how maps get into rotation

### Takeaway
Mapmakers draw maps in a web editor, test them on official map-test servers straight from the editor, and share them on Fortunate Maps.

Getting into rotation goes through the community **Map Test Committee (MTC)**:
- The MTC judges submissions, often through themed contests such as the annual **March Mapness**.
- Accepted maps enter a reduced-frequency **Trial** category.
- Player votes (like / indifferent / dislike) then decide whether a map moves to full rotation or is dropped.

As of December 2026 the official map list has four categories: Rotation, Trial, Classic and Retired. It also has separate casual and ranked rotations with per-season stats.

### Cited Findings
**Editors**
- The current community editor is web-based. The r/TagPro wiki calls the Fortunate Maps editor the most up-to-date one, maintained by a TagPro Future Group developer. — [r/TagPro wiki: maps/creation](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/creation) (search excerpt)
- The tagpro.eu map editor is open source (RondingTagPro fork of steppin/tagpro-map-editor, AGPL-3.0). Its features:
  - default map size of 20×20;
  - symmetry modes: none, horizontal, vertical, 4-way and rotational;
  - line and rectangle tools, plus resize, rotate, flip and mirror;
  - undo with Z and redo with Y;
  - auto-save to cache and three manual save slots;
  - import and export as PNG+JSON or JukeJuice/Unfortunate JukeJuice links, plus export to TagPro Analytics;
  - one-click testing on Europe, East Coast, West Coast and Oceanic servers.

  Sources: [tagpro.eu map editor](https://tagpro.eu/map-editor/); [RondingTagPro GitHub](https://github.com/RondingTagPro); [steppin/tagpro-map-editor](https://github.com/steppin/tagpro-map-editor)
- **Test servers.** The editor's server code sends the PNG (base64) and the JSON to an official test endpoint, `tagpro-maptest.koalabeast.com/testmap`, with EU alternatives. — [steppin/tagpro-map-editor main.js](https://raw.githubusercontent.com/steppin/tagpro-map-editor/master/main.js)
- **Map archives.** Fortunate Maps (fortunatemaps.herokuapp.com, successor to "Unfortunate Maps" on jukejuice.com) stores maps by ID. A map can be tested from the archive, from the editor, or by making a private group and entering the "FM-ID" as the map code. — [r/TagPro wiki: quickguide map making](https://r.datuan.dev/r/TagPro/wiki/quickguide-map-making) (search excerpt)
- **Feedback.** Most mapmakers gather in the #maps-general channel of the official TagPro Discord. — [r/TagPro wiki: maps/creation](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/creation) (search excerpt)

**Getting into rotation**
- Rotation entry goes through peer review by the Map Testing Committee (MTC). The wiki also lists an MTC guide, "How to Get Your Map in Rotation". — [TagPro Fandom wiki: Maps](https://tagpro.fandom.com/wiki/Maps) (search excerpt)
- Historically, maps were added roughly once a month, usually with one map removed for each one added. — [r/TagPro wiki: maps](https://r.datuan.dev/r/tagpro/wiki/maps) (search excerpt; page marked out of date)
- Community votes help the MTC decide whether a map stays in rotation at full weight or is removed. — [r/TagPro wiki: maps/judging](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/judging) (search excerpt)
- **Official map categories:**
  - **Rotation**: accepted by the MTC.
  - **Trial**: newly approved maps submitted via "CreativeTPBot". They spawn at reduced frequency, and community votes decide whether they move up.
  - **Classic**: removed maps that may come back periodically, at half frequency. This list changes every rotation.
  - **Retired**: private games only.

  Players vote "I like it / I'm indifferent / I dislike it". — [tagpro.koalabeast.com/maps](https://tagpro.koalabeast.com/maps)
- **Live data (December 2026)**:
  - 50 Rotation entries, many at weight 1 and some at 0 or 0.5.
  - 6 Trial maps, all at weight 0.75. The page text says "half the frequency", so it and the data feed disagree slightly.
  - 4 Classic maps at weight 0.5.
  - Each map record includes `inCasualRotation`, `inRankedRotation` and per-season stats (`timesPresented`, `timesSelected`, `selectionRate`), which shows there is a ranked mode with seasons and some form of map selection.
  - Map type is "ctf" or "nf".

  Source: [tagpro.koalabeast.com/maps.json](https://tagpro.koalabeast.com/maps.json)
- **Contests.** March Mapness is a recurring MTC contest, with submission threads for 2023 and 2025. — [r/TagPro: March Mapness 2023](https://redlib.hyperreal.coffee/r/TagPro/comments/11kg528/march_mapness_2023); [r/TagPro: March Mapness 2025 submissions](https://red.127.pp.ua/r/TagPro/comments/1irovym/march_mapness_2025_submissions) (search listings)
  - Map names in the official data carry contest tags, for example "Lockhart [MM23 South Winner]", "Bingo [MM23 1st Runner-Up]", "CASH [MM24 Big Winner]", "Campari [MM24 Winner]", "Cat Scratch [MM25 Champion]", "Beagle [MM25]", "Poppy [MM26 Champion]", "Tiny Dancer [MM26]" and "Tesseract [MM26]". This shows the contest ran every year from 2023 to 2026 and directly feeds the rotation. — [maps.json](https://tagpro.koalabeast.com/maps.json)
- **Map of the Week.** Earlier eras had "Map of the Week" (MOTW) discussion threads, for example "MOTW: Geokoala" in May 2014. — [r/TagPro thread](https://r.datuan.dev/r/TagPro/comments/24v3mj/motw_geokoala) (search listing)
- The MTC has posted under the account u/TPCaptographer on r/TagPro from at least 2015 to 2025. — [search listings, e.g. 2017 MTC post](https://reddit.sudovanilla.org/65arg8); [2020 MTC post](https://red.127.pp.ua/gpy4jr)

### Inferences
- The pipeline (fast editor, one-click test server, public archive, curated committee, trial at reduced weight, player votes, retire or keep) is a mature model for user-generated maps. A new game could copy it almost directly.
- Weight-based rotation (1 / 0.75 / 0.5 / 0) lets maps be phased in and out gently rather than added and removed outright.

### Gaps
- The MTC's actual judging rubric. The "How to Get Your Map in Rotation" and maps/judging pages were not readable.
- What "CreativeTPBot" is (probably a Discord submission bot), and how ranked-mode map selection works (vote or pick/ban?). The essay mentions "playoff map pick/ban" for competitive leagues. — ["Say NO to No Kiss"](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)
- The current URL and status of Fortunate Maps (the herokuapp address may be out of date).

## 4. Map design principles from experienced mapmakers

### Takeaway
The core guidance:
- Balance "juking" space (open areas where a carrier can out-manoeuvre chasers) against chokepoints.
- Keep juking areas to no more than about 25% of the map. Too much open space makes play "chasey", and too little makes it "chokey".
- Make walls feel natural to run along.
- Avoid stuffing bases with "grab elements" (boosts, bombs and buttons that give easy escapes).
- Get mirror or rotational symmetry right. The editor builds horizontal, vertical, 4-way and rotational symmetry in.

The detailed community guides (Liquid's, Tumblewood's, DaEvil1's, Fronj's) could only be seen as titles and excerpts.

### Cited Findings
- **Liquid's mapmaking guidelines (r/tagpromapsharing, July 2014):**
  - How big and how many juking areas a map has should scale with map size.
  - Juking areas should be no more than about 25% of the map. Too many make maps "chasey", too few make them "chokey".
  - The guide uses a lettered checklist, and maps should meet at least 2 of 3 "category C" criteria. The criteria text was cut off in the excerpt.

  Source: [Liquid's Mapmaking Guidelines](https://axebps-redlib.hf.space/r/tagpromapsharing/comments/2akrpi/liquids_mapmaking_guidelines) (search excerpt)
- **Listed community guides:**
  - "Mapmaking Guidelines" by Liquid;
  - "Mapmaking for Scrubs" by Tumblewood;
  - "Spikes = Portals" handoff analysis by Moosen;
  - a balance video by DaEvil1.

  The wiki says these guidelines are not absolute but give new mapmakers a baseline. — [r/TagPro wiki: maps/creation](https://axebps-redlib.hf.space/r/TagPro/wiki/maps/creation) (search excerpt)
- The Fandom wiki also lists tutorials titled "Map Flow" and one on designing a basic balanced map. — [TagPro Fandom wiki: Maps](https://tagpro.fandom.com/wiki/Maps) (search excerpt)
- **Wall shapes.** A 2020 MTC thread points newcomers to Fronj's wall guide for "general shapes that make a map feel more natural to run around on". — [MTC thread, May 2020](https://red.127.pp.ua/gpy4jr) (search excerpt)
- **Pre-submission checks.** The quick guide says to set correct spawn points and test that everything works (buttons, gates, portals) before submitting. — [r/TagProTesting quick guide](https://r.datuan.dev/r/TagPro/wiki/quickguide-map-making) (search excerpt)
- **Competitive balance concerns** from a player essay on MLTP, the competitive league:
  - Bases are "oversaturated" with grabbing elements, which makes easy escapes common.
  - Power-ups spawn too often, with no conditions attached.
  - It lists map changes, shorter game length and playoff map pick/ban as part of the meta.

  Source: ["Say NO to No Kiss"](https://docs.google.com/document/d/1d-QoraUQNh0M4yjoc5IPzVGDPwjAtPAHFeo-4ohP3oE)
- **Symmetry tools.** The editor offers horizontal, vertical, 4-way and rotational symmetry. Most TagPro maps are mirror or rotationally symmetric so both teams have equal paths. — [tagpro.eu map editor](https://tagpro.eu/map-editor/)
- **Default canvas.** New maps start at 20×20 tiles in the editor, and the hard limit is about 3600 pixels. — [tagpro.eu map editor](https://tagpro.eu/map-editor/); [HowToMap](https://axebps-redlib.hf.space/r/TagProTesting/wiki/HowToMap) (search excerpt)

### Inferences
The design vocabulary that recurs in TagPro discussion is "juking area" vs "choke", "grab" (the escape from base), "regrab", "handoff", "flow" and "chasey/chokey". From that:
- A good map gives the carrier one or two viable escape routes out of the enemy base, not a free one.
- It gives defenders tools (buttons that close gates, bombs that push back) that need positioning rather than reflexes alone.
- It keeps mid-field routes readable.

Boosts, buttons and gates create decisions:
- A boost near a base is a fast but predictable grab.
- A button-held gate trades one defender's mobility for closing a lane.
- Bombs reward timing.

"Too complicated" maps, judged from the guidance that juking space and grab elements should be limited, are ones where many elements cluster in the base, so escapes are automatic and the outcome depends on memorising tricks rather than reading opponents.

These points are inferences from the excerpts and the element catalogue, not quotes from mapmakers.

### Gaps
- No fetched source gave concrete numbers for typical map dimensions, flag-to-flag distance, number of boosts per base, or lane counts. The detailed guides (Liquid's full text, Mapmaking for Scrubs, Map Flow, MTC rotation guide, DaEvil1's video) could not be read. A follow-up with direct Reddit access is needed for these specifics.
- How mapmakers view rotational vs mirror symmetry (which suits which layout) was not found in fetched sources.

## 5. Famous and long-lived maps, and what distinguishes competitive maps

### Takeaway
Most of the "classic" maps players remember are now Retired in the official data (December 2026). These include LuckySpammer's GeoKoala, Star and Clutch; Noobkin's Smirk; Ball-E's EMERALD; bowtie's IRON; Grapefruit's Transilio; Cosine's Pilot; and David Stern's Velocity and Swoop.

Today's rotation is dominated by a newer generation of mapmakers: NIGEL, Moosen, Fronj, flaccid trip, icePlatypus, MC Ride, Ball-E, leddy, Canvas, Snowball and others. The highest-rated current maps are Arti (91% score), Gumbo (88%), Audacity 2 (87%) and Whiplash (87%).

### Cited Findings
**Classic maps** (category Retired as of Dec 2026, author as listed in the official data):
- GeoKoala, Star and Clutch (LuckySpammer)
- Smirk (Noobkin)
- EMERALD and Cloud (Ball-E)
- IRON (bowtie)
- Transilio (Grapefruit)
- Pilot (Cosine)
- Colors (steppin)
- GamePad (WreckingBall)
- Hyper Reactor, Danger Zone 3, DZ4 and Command Center (bad)
- Draft (Aniball & Dianna Agron)
- Constriction (Rapture)
- Dealer (Snack)
- Monarch (Sunna/crosky)
- Mode 7 (q42)
- Hornswoggle (Snowball)
- Swoop (David Stern)
- Cosmic (Ball-E & Blazeth)
- Jagged (Pirate)
- Plasma (Canvas)
- Pokeball ("IRC Channel")

Source: [tagpro.koalabeast.com/maps.json](https://tagpro.koalabeast.com/maps.json)

- **Other retired maps with stored scores:**
  - Ricochet (bad, nf): 68%
  - Velocity (David Stern, ctf): 63%
  - Jardim (rh156 & Ball-E): 59%
  - Tesseract [MM26] (wings & Moosen): 59%
  - RocketBalls (DaEvil1, nf): 49%
  - Seasonal stats show Professor Oak / Oak at 77% and Odell (Tumblewood) at 74%.

  Bombing Run, Boombox and 45 also appear in the retired name list. — [maps.json](https://tagpro.koalabeast.com/maps.json)
- **Current rotation, top rated** (score / average rating):
  - Arti (NIGEL + PIZZAspartan, nf): 91 / 0.758
  - Gumbo (Moosen, nf): 88 / 0.694
  - Audacity 2 (NIGEL ft. TPMMTC, ctf): 87
  - Whiplash (Cosine & Snowball & Ball-E, nf): 87
  - Lockhart [MM23 South Winner] (A Noob): 86
  - Moon Base 2024 (okthen & Eashy, ctf): 85
  - Centenaria (Fronj & MC Ride, ctf): 84
  - Sardonica (Butter): 77
  - Almond: 76
  - wildflower: 73

  **Low rated:** Potted Plant 63 (weight 0) and REDLINE 62 (weight 0.5). — [maps.json](https://tagpro.koalabeast.com/maps.json)
- **Rotation also includes** remakes and variants such as "Galapagos 2", "Milano 2", "Willow 2", "Thicket 2", "Plasma 2026" and "Wombo Combo 2026", and "NFC" and "NS" variants of maps such as Arti NS, Gumbo NFC and Whiplash NS. — [maps.json](https://tagpro.koalabeast.com/maps.json)
- **Classic category now:** Hockey (Swingman, nf, 77), Carrera (alchemist & Fronj & Ball-E, nf, 73), Curb (Fronj, 55) and Long Island (Snack, 51). — [maps.json](https://tagpro.koalabeast.com/maps.json)
- GeoKoala was featured as a Map of the Week in May 2014. — [r/TagPro "MOTW: Geokoala"](https://r.datuan.dev/r/TagPro/comments/24v3mj/motw_geokoala) (search listing)

### Inferences
- Neutral-flag ("nf") maps are heavily represented at the top of current ratings: Arti, Gumbo, Whiplash and Hockey. That suggests players currently enjoy the faster, more chaotic centre-flag format alongside traditional CTF.
- The vote numbers give a usable "what players like" signal. Maps that later rotated out tended to have lower like ratios, for example Potted Plant at 63 (weight 0) and Long Island at 51 in Classic.
- Repeated remakes ("2", "2026" editions) show that good layouts get iterated on rather than replaced.

### Gaps
- Qualitative reasons why GeoKoala, Smirk, Star, EMERALD and others were considered great (or bad) were not retrievable. MOTW threads and map-discussion threads are on Reddit and could not be read.
- Wormy, Volt and Big Vird (Big Vird was listed) were not checked in the truncated part of the data. Bombing Run's author was also not captured.
- What "NFC" and "NS" mean in variant names. These are possibly neutral-flag-classic and no-spike or similar variants, but no source confirms it.
- When each classic map was added to and removed from rotation.

## 6. Visual style of tiles, texture packs and sprite-sheet organisation

### Takeaway
TagPro's look is flat and high-contrast, and the tile colours are deliberately distinct even in the source PNG. That is why players can tell at a glance whether a gate is red, blue or green, or whether a boost belongs to their team.

The client is skinnable through community texture packs. A pack has six images: a tiles sheet, three speedpad sheets (neutral, red, blue), a portal sheet and a splats sheet, with flair as a separate customisable element. Animated elements such as speedpads, portals and gravity wells are separate sprite strips rather than part of the main tiles sheet.

### Cited Findings
- **Customisable parts.** These are tiles, flair, splats, normal speedpads, red and blue speedpads, and portals. Installing a pack means supplying six images: tiles, the three speedpad colours, splats and portals. — [Moosen's Texture Packs wiki](https://axebps-redlib.hf.space/r/TagProMoosen/wiki/texturepacks) (search excerpt)
- **Editor assets.** The open-source editor ships separate images for:
  - default-skin.png and default-skin-v2.png (the tiles sheet);
  - speedpad.png, speedpadred.png and speedpadblue.png;
  - portal.png, portalred.png and portalblue.png;
  - gravitywell.png.

  This confirms the "main tile sheet + per-element animation strips" layout. — [steppin/tagpro-map-editor repo](https://github.com/steppin/tagpro-map-editor)
- **v2.0 rendering.** Community packs from 2013–2014 distinguished pixel-perfect from smoothed tile sets. One author noted that from TagPro v2.0, tiles such as speedpads and bombs try to "blend in" with their surroundings, so packs shipped separate versions with built-in backgrounds. — [r/TagPro "Element" texture pack thread, Dec 2013](https://axebps-redlib.hf.space/r/TagPro/comments/1sg4fi/element_texture_pack) (search excerpt)

### Inferences
- The source-PNG colour scheme carries over to the rendered style:
  - team colours on team-owned elements (red/blue boosts, portals, gates, floor tints);
  - yellow for neutral (boost, flag, portal, yellow tiles);
  - dark tones for lethal or static hazards (spike #373737, gravity well #202020);
  - grey for structure (wall #787878 on floor #D4D4D4).

  A new game could adopt the same rule: hue means team ownership, darkness means danger, and greys mean geometry.
- Texture packs only reskin. The map stays fully readable because each element keeps its silhouette and colour role.

### Gaps
- Exact tile pixel size and the tiles.png grid layout (rows, columns, which cell holds which tile). These could not be confirmed from a fetched source. The 40×40 px tile size commonly cited by players is **unverified** here.
- Whether the TagPro Future Group era client has changed sprite format or resolution, for example HD packs.
