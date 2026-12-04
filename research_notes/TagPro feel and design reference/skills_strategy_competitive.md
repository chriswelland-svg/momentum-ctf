# TagPro: Player Skills, Strategy, Terminology and Competitive Scene (as of Dec 2026)

> **Source caveats (read first).** Reddit (r/TagPro wiki, guides) and most Reddit mirrors could not be fetched directly. Anything attributed to Reddit guides comes from search-engine snippets of mirror pages (dated 2013 to 2016 unless noted). Exact per-quote attribution in those snippets is uncertain.
>
> A third-party site, **TagPro Nexus Hub** (tagpro-nexus-hub.lovable.app, "last updated August 8, 2026", no author), was fetchable and is detailed. However, it is hosted on an AI app-builder domain, and at least one claim is clearly wrong: it calls ELTP a "developmental tier" and OLTP an "open-entry league for newcomers", while the official site says ELTP is the European league and OLTP the Oceanic one. **Treat Nexus Hub content as unverified unless corroborated.** Every Nexus Hub claim below is labelled "(Nexus Hub, unofficial)".
>
> The most reliable sources are the official site (tagpro.koalabeast.com), the NALTP rules repo on GitHub, mltp.gg, tagpro.eu, tagpro-reference.com and Wikipedia.

## 1. Roles and team structure (O/D, regrab, button, chase, hold, anchor)

### Takeaway
TagPro is 4v4 at most. Competitive rosters are four balls, and players identify as offense (O) or defense (D) strongly enough that league rules police "proper position". The core roles come straight from three simple rules:
- you can only score when your own flag is home;
- touching an enemy carrier returns the flag;
- whoever touches a returned flag first grabs it.

From those rules you get the flag carrier (FC), the regrabber who waits on the empty enemy flag tile, the chaser who pursues the enemy FC, the button holder who controls gates, and base defenders who stop grabs.

### Cited Findings
- **Team size and pace:** teams have up to four players, so at most 8 per game. Pub games last up to 6 minutes or end when a team leads by 3 caps. A tie at time goes to sudden-death overtime, where carriers get Juke Juice and respawn penalties increase. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- **You cannot score while the enemy holds your flag.** Popping a carrier resets the flag to its base. If both carriers touch, both pop unless one has a Rolling Bomb. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- **League roles and rosters:** NA league rosters (MLTP/Minors) are capped at 4 players. Majors and Minors enforce "proper-position" rules for players who list only one side (O or D), so players register as O, D, or both. — [NALTP Rules (Season 39)](https://github.com/NALTP/Rules)
- **FC and Offensive Support:** a community guide splits offense into the Flag Carrier, who carries and caps, and Offensive Support, who escorts the FC. — r/TagPro / r/lrn2tagpro guides via search snippet ([Infinity's Guide to Offense, Dec 2014](https://redlib.ssps.io/r/TagPro/comments/2oevl3/infinitys_guide_to_offense); [lrn2tagpro rookie strats](https://redlib.ssps.io/r/lrn2tagpro/comments/2bcrkq/guide_rookie_strats_4))
- **2O/2D split:** a guide recommends two on offense and two on defense, arguing that a second attacker gives "an extra blocker" or someone who can clear defenders with a TagPro power-up. — r/TagPro guide via search snippet ([r/TagPro mirror](https://axebps-redlib.hf.space/1ud1k3))
- **Regrab ("re"):** waiting on the empty enemy flag tile so you grab the flag the instant it returns home after your carrier is popped. — [AoPS TagPro vocabulary thread](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag); [r/TagPro quickguide (mirror)](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro)
- **Anti-regrab ("anti-re"):** a defender blocks the enemy regrabber so that, when the flag is returned, it resets instead of being instantly re-grabbed. — r/TagPro glossary via search snippet ([mirror](https://axebps-redlib.hf.space/r/TagPro/wiki/glossary)); [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Button role:**
  - Felix's guide to defense (Oct 2013) says to hold the gate button when your own FC approaches a gate, and treats knowing when to hold it as a major skill.
  - Another post advises sitting *beside* the button rather than on it, so opponents think the gate is uncontrolled.
  - Map-specific advice exists, e.g. "bottom D goes to button immediately, top D goes through the gate".
  - Source: r/TagPro posts via search snippets ([Felix's Guide to Defense](https://r.datuan.dev/1njysa); [MOTW GeoKoala thread](https://r.datuan.dev/r/TagPro/comments/24v3mj/motw_geokoala)).
- **Button stat:** tagpro.eu tracks a "Button" stat, meaning time spent on a button, awarded in 5-second increments. Button control is significant enough to be measured. — [TagPro Analytics FAQ](https://tagpro.eu/?faq)
- **Chase:** pursuing the enemy FC to return your flag. — [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary). tagpro.eu measures "Chase" as the enemy hold time tied to your returns. — [TagPro Analytics FAQ](https://tagpro.eu/?faq)
- **Hold and prevent:** hold is how long a carrier keeps the flag. Prevent is time spent defending your base, split among simultaneous preventers. Advanced stats count defenders on each grab, e.g. "Solo D counts as 1… 2D as 2", and count average preventing teammates ("APT"). — [TagPro Analytics FAQ](https://tagpro.eu/?faq); [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **"Lead" and "get ahead":** "lead" means escorting your carrier from in front, often with TagPro, to clear the way. "Get ahead" means putting yourself between the enemy carrier and their base. — [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)

### Inferences
- The role vocabulary maps onto states of the flags: my flag home or taken, their flag home or taken. Regrab, anti-regrab, chase and hold each exist only because a flag return sends the flag home and anyone can grab it again immediately. This is the clearest example of deep play coming from a tiny rule set.
- League rules that police "position" suggest O and D are stable player identities in competitive play, not just in-game choices. The usual 4-player split is 2O/2D, shifting to 3O/1D or 1O/3D by situation (the shifts are inferred and not directly sourced).

### Gaps
- No verified source defines "anchor" in TagPro usage. The r/TagPro glossary itself could not be fetched.
- No primary source found on how role splits change with score or map, beyond the generic 2O/2D advice and map-specific button advice.

## 2. Individual techniques (juking, grabbing, boosts, bombs, buttons, angles, blocking, catching carriers)

### Takeaway
The skill ceiling comes from momentum-based movement: the ball accelerates and decelerates and cannot turn instantly. Combined with map elements (boosts/speed pads, bombs, spikes, gates and buttons, power-ups), this creates:
- jukes that exploit the opponent's inertia;
- angle play, where you cut to the carrier's future position;
- deliberate self-pops and "poosts" used as tools.

Named jukes are not well documented in primary sources.

### Cited Findings
- **Why juking works:** a guide explains that a juke succeeds because the defender's inertia runs opposite to yours, buying a moment to gain room. You therefore need open space to juke. Walls and corners can be used to change direction quickly. — r/TagPro guide via search snippet ([Infinity's Guide to Offense, Dec 2014](https://redlib.ssps.io/r/TagPro/comments/2oevl3/infinitys_guide_to_offense))
- **Named jukes** (Nexus Hub, unofficial, uncorroborated names):
  - "Overcommit": lean hard, then cut back.
  - "Backup-and-go": briefly reverse, then go into the gap.
  - "Stop": release all keys so a full-speed chaser overshoots you.
  - Source: [Nexus Hub movement guide](https://tagpro-nexus-hub.lovable.app/guides/movement)
- **Diagonal movement:** holding two directions reportedly gives higher acceleration and top speed, so diagonals are the fastest way to move and players zig-zag down corridors. — [Nexus Hub movement guide (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/movement)
- **Wall bounces:** bouncing off a wall reverses direction faster than steering, so a faster chaser cannot match the turn. — [Nexus Hub movement guide (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/movement)
- **Boosts:**
  - A boost launches you along your current direction, so set your approach angle before touching it. — [Nexus Hub movement guide (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/movement); same point made in a search snippet of community guides
  - "Edge boosts" (catching a wall-adjacent pad at its edge) give sharper angles. — Nexus Hub, unofficial
- **Snipe:** boosting into another player, or using a bomb in a similar way, usually to return a distant carrier by aiming at where they are going. — [AoPS TagPro vocabulary thread](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag); [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Pop:** your ball pops when it hits a spike or an enemy touches it. — [AoPS TagPro vocabulary thread](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag)
- **Poost and spiking:**
  - "Poost" is the push a popping ball gives nearby objects. You can pop yourself on purpose to knock an enemy off a button.
  - "Spiking" is deliberately popping yourself, which in Neutral Flag can reset the flag or respawn you somewhere more useful.
  - Source: [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
  - Stats sites count these deliberate pops: "NDPop" are non-drop pops caused by spiking, and "NTPop" are non-tag pops such as spike or green-gate deaths. — [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **Bombs vs a TagPro on the button:** commenters say an enemy with the TagPro power-up guarding a button is hard to beat. One suggests timing a bomb to launch yourself into them and push them into spikes, but there was no consensus. — r/TagPro thread via search snippet ([MOTW GeoKoala](https://r.datuan.dev/r/TagPro/comments/24v3mj/motw_geokoala))
- **Gates can kill:** holding gates (or having the TagPro power-up) produces "non-return tags" (NRTag), so button control is literally a way to kill enemies. — [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **Grabbing:**
  - Grabbing is widely called hard. One trick is for the FC to follow a teammate holding the TagPro power-up, who circles the flag without touching it.
  - Juke Juice gives the FC a burst right after grabbing.
  - Source: r/TagPro guides via search snippet ([lrn2tagpro rookie strats](https://redlib.ssps.io/r/lrn2tagpro/comments/2bcrkq/guide_rookie_strats_4); [Infinity's Guide to Offense](https://redlib.ssps.io/r/TagPro/comments/2oevl3/infinitys_guide_to_offense))
  - Nexus Hub adds: enter with speed already built (a standstill grab lets the defender catch you at once), and plan the exit and nearby boosts before grabbing. — [Nexus Hub offense guide (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/offense)
- **"Flaccid":** grabbing and being popped immediately, which wastes pressure. Grabbing solo into two defenders is the classic cause. — [Nexus Hub glossary/offense (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **How a defender catches a carrier** (Nexus Hub, unofficial, but consistent with the "get ahead" and "contain" vocabulary):
  - Don't lunge: a miss lets the carrier through.
  - Contain the carrier by cutting off exits.
  - Cut the corner and aim where the carrier *will* be, because following their path leaves you a ball-length behind.
  - Get between the carrier and their base.
  - If a teammate is already ahead, one contains and the other covers the base.
  - Source: [Nexus Hub defense guide](https://tagpro-nexus-hub.lovable.app/guides/defense)
- **Grab D vs no-grab D:**
  - No-grab D bumps attackers off the flag so they never grab. It is the safer default.
  - Grab D lets the enemy grab, then pops them immediately to clear the base. It is riskier.
  - Source: [Nexus Hub glossary/defense (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/defense)
- **Blocking:** getting in an opponent's path to protect your FC, often without touching. — [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary). The server itself awards a "Block" support stat. — [TagPro Analytics FAQ](https://tagpro.eu/?faq)
- **Power-ups** (names from the game): Juke Juice (JJ), Rolling Bomb (RB), TagPro (TP), plus Top Speed, which tagpro.eu tracks. — [AoPS vocabulary](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag); [TagPro Analytics FAQ](https://tagpro.eu/?faq)
  - Nexus Hub (unofficial) role advice: JJ is the best carrier power-up; RB is the best defensive pickup and absorbs the hit that would pop you; TP clears a base. Defenders should take power-ups they can't use to deny them, and call out the respawn timer.
- **Recent mechanic change (unverified):** a recent r/TagPro post reportedly says that pressing Space while holding Juke Juice now gives a small boost in your direction of travel and consumes the JJ. The strength is adjustable in group settings. — search snippet of a recent r/TagPro post ([mirror listing](https://reddit.rtrace.io/r/TagPro))

### Inferences
- Nearly every named technique uses one of two primitives: **momentum/inertia**, for jukes, angles, wall bounces and boost lines, or **contact resolution**, for pops, poosts, kisses, blocks and button bumps. Simple physics plus "touch = tag" yields a large technique vocabulary.
- Self-harm as a tool (spiking, popping to clear a button, dropping the flag to hand off) is a hallmark of depth from simple rules: the obvious "bad" action becomes correct in context.

### Gaps
- No primary source documents a canonical list of named jukes (e.g., community names for spin jukes or wall jukes). The Nexus Hub names are unconfirmed.
- "Boost juking" as a defined technique was not found in any fetched source.
- Mechanics such as diagonal speed and the "0.25 s immunity" Nexus Hub mentions for grabbing through a defender could not be verified against official physics documentation.

## 3. Team strategy (hold vs cap, stalling, regrab chains, D schemes, communication, switching)

### Takeaway
Because you can't cap while your own flag is held, the game revolves around flag-state standoffs. Teams try to:
- **keep a hold alive**, which stops the enemy from scoring;
- **return the enemy hold** so they can cap themselves;
- **chain regrabs** to keep sustained pressure on the enemy base.

Competitive teams use Discord voice. Pubs rely on team chat and macros.

### Cited Findings
- **Scoring rule:** a team cannot score while its own flag is held by the enemy. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- **Handoff and regrab chain** (Nexus Hub, unofficial; consistent with the stat definitions below):
  1. Attacker A grabs and runs, drawing defenders.
  2. Attacker B waits on the empty flag tile.
  3. A is popped, or deliberately pops, and the flag returns.
  4. B regrabs while the defenders are out of position.
  - Repeating this is a "regrab chain". The callout is "GET RE". — [Nexus Hub offense guide](https://tagpro-nexus-hub.lovable.app/guides/offense)
  - TagPro Reference quantifies this:
    - "Prod%" counts grabs that get out or lead to a teammate's out via handoff (the teammate grabs within 2 s of the drop).
    - "Free%" is the share of grabs that are regrabs with no defender preventing.
    - An "out" is a cap, a hold of 6 s or more, or a 4 s+ hold ending nearer your own flag.
    - Source: [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **Stalling ("boat"):** delaying a capture you could make. The quickguide describes it as delaying a cap; Nexus Hub says it is stalling instead of scoring and claims it is "not allowed". — [r/TagPro quickguide (mirror)](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro); [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary). *Conflict:* whether boating is a rules violation, and in which context, is unclear.
- **Kiss:** two opposing carriers touch, so both pop and both flags reset (unless one has a Rolling Bomb). — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro). tagpro.eu tracks "Kisses" as simultaneous mutual returns. — [TagPro Analytics FAQ](https://tagpro.eu/?faq). Nexus Hub frames the kiss as a deliberate play. — [Nexus Hub glossary (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Key returns and saves:** "KeyRet" counts returns within 2 s before a teammate's cap, i.e. returning just in time to enable your cap. "Saves" are returns within 6 tiles of the enemy flag while no teammate holds the flag. — [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **"Kept":** times a player was holding the flag at game end, reflecting a deliberate hold-out strategy. "OTCaps" are caps in overtime or clutch time. — [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **Overtime rules:**
  - Pubs use sudden death, with JJ for carriers and increasing respawn penalties. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - NA leagues disable the respawn increments and bonus JJ in OT. If OT can't be played, a 20-minute "golden cap" game with cap limit 1 decides it. — [NALTP Rules](https://github.com/NALTP/Rules)
- **Communication:**
  - In-game chat goes to all, team or group, and team chat is used for strategy. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - League subs join in spectator mode and listen on Discord, muted until they enter, so voice comms are standard. Microphone restrictions apply in Majors/Minors. — [NALTP Rules](https://github.com/NALTP/Rules)
  - Macro scripts are allowed in competition, but auto-macros are banned. — [TagProScriptsWhitelist](https://github.com/TagProMLTP/TagProScriptsWhitelist)
- **Timeouts:** only captains, official co-captains or approved stand-ins, and in-game players may call them. — [NALTP Rules](https://github.com/NALTP/Rules)
- **D scheme** (Nexus Hub, unofficial): "contain vs lunge"; one defender contains while the other covers the base; use up boosts that point at your flag before the enemy can. — [Nexus Hub defense guide](https://tagpro-nexus-hub.lovable.app/guides/defense)

### Inferences
- The "can't score while your flag is out" rule creates the central tension. A long hold is both offense, since it sets up a cap, and defense, since it blocks the enemy cap. That is why "hold", "kept" and "chase" are tracked stats.
- Stat design (Out%, Free%, Prod%, KeyRet, Saves) shows that the community values *contextual* contributions such as handoffs, timing returns and pressure, not just caps. A useful model for a new game's post-match screen.

### Gaps
- No verified source discusses man-to-man vs zone defense explicitly.
- No explicit guidance found on "when to switch" roles mid-game, or on stalling etiquette in pubs vs leagues.
- No list of standard chat-macro phrases (beyond "GET RE" and "mb") was found in fetchable sources.

## 4. Glossary of community terms

### Takeaway
A compact glossary assembled from the official site, stats sites, league rules, Wikipedia, an AoPS vocabulary thread and an unofficial guide site. The r/TagPro wiki glossary, which a search snippet says also covers "n1", "rb", power-up nicknames, and league abbreviations such as MLTP, OFM and TPM with some terms marked no longer used, could not be fetched directly.

### Cited Findings
**Core gameplay**
- **Cap:** a capture, i.e. bringing the enemy flag to your own flag while yours is home. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Grab:** picking up the enemy flag. Stats distinguish "free" grabs (regrabs with no defender preventing) from contested ones. — [TagPro Reference](https://tagpro-reference.com/resources/glossary/)
- **FC:** flag carrier. — [AoPS vocabulary](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag)
- **Hold:** time a carrier keeps the flag. "H/G" is hold seconds per grab. — [TagPro Reference](https://tagpro-reference.com/resources/glossary/); [tagpro.eu FAQ](https://tagpro.eu/?faq)
- **Prevent:** time spent defending your base, split among simultaneous defenders. — [tagpro.eu FAQ](https://tagpro.eu/?faq)
- **Return:** popping the enemy FC, which sends your flag home. — [AoPS vocabulary](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Tag:** popping any enemy by touch. "Combo" counts multiple simultaneous tags. "NRTag" is a non-return tag, via gates or the TagPro power-up. — [tagpro.eu FAQ](https://tagpro.eu/?faq); [TagPro Reference](https://tagpro-reference.com/resources/glossary/)
- **Pop:** your ball bursts after touching a spike or being tagged, then respawns. — [AoPS vocabulary](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag)
- **Spike:** a hazardous tile that pops you. — [AoPS vocabulary](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag)
- **Pups:** power-ups.
  - **JJ:** Juke Juice.
  - **RB:** Rolling Bomb.
  - **TP:** the TagPro power-up, sometimes the game itself.
  - **Top Speed:** another power-up.
  - Source: [AoPS vocabulary](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag); [tagpro.eu FAQ](https://tagpro.eu/?faq)
- **Re / regrab:** waiting on the empty enemy flag tile. **Regrab chain:** successive regrabs. — [quickguide (mirror)](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Anti-re:** blocking the enemy regrabber. — r/TagPro glossary via search snippet ([mirror](https://axebps-redlib.hf.space/r/TagPro/wiki/glossary))
- **Handoff:** one attacker drops or pops the flag so a teammate regrabs cleanly. A stat counts a handoff when the teammate grabs within 2 s of the drop. — [TagPro Reference](https://tagpro-reference.com/resources/glossary/); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Out:** a grab that "gets out", meaning a cap, a hold of 6 s or more, or a 4 s+ hold ending nearer your own flag. — [TagPro Reference](https://tagpro-reference.com/resources/glossary/)
- **Solo D / 2D / 3D:** how many defenders were preventing on a grab. — [TagPro Reference](https://tagpro-reference.com/resources/glossary/)
- **Key return:** a return within 2 s before a teammate's cap. **Save:** a return within 6 tiles of the enemy flag while your team holds no flag. — [TagPro Reference](https://tagpro-reference.com/resources/glossary/)
- **Kiss:** opposing carriers touching, so both pop and both flags reset. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [tagpro.eu FAQ](https://tagpro.eu/?faq)
- **Takeover:** a return with a simultaneous grab, common in Neutral Flag. — [tagpro.eu FAQ](https://tagpro.eu/?faq)
- **Reset:** both flags returning home. — [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Snipe:** boosting or bombing into a distant player, usually the FC. — [AoPS](https://artofproblemsolving.com/community/c47h1209314_tagpro_capture_the_flag); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Button:** a floor tile that opens or closes team-colored gates while occupied. Holding gates can pop enemies. — [tagpro.eu FAQ](https://tagpro.eu/?faq); [TagPro Reference](https://tagpro-reference.com/resources/glossary/)
- **Boost:** a speed pad that launches you along your current direction. — [Nexus Hub movement (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/movement)

**Positional and tactical terms (mostly Nexus Hub, unofficial)** — [Nexus Hub glossary](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **O / D:** offense and defense. "I'll D" means you'll defend.
- **Chase:** pursue the enemy FC.
- **Contain:** cut off the carrier's exits rather than diving at them.
- **Get ahead:** position between the carrier and their base.
- **Block:** obstruct an opponent's path to protect your FC.
- **Lead:** escort the FC from in front.
- **Grab D:** let the enemy grab, then pop them immediately.
- **No-grab D:** bump attackers off the flag so they never grab.
- **Flaccid:** grab and get popped immediately.
- **Nubstep:** leave your regrab spot to chase, get juked, and lose the cap.
- **Boat:** delaying or stalling a cap. Its legality is disputed between sources.
- **Poost:** the push from a popping ball.
- **Spiking:** deliberately popping yourself.
- **"o/d":** Nexus Hub claims it means "offensive defense". Unverified, and possibly an artefact of an AI-written site.

**Modes and population**
- **Pub:** a public game, as opposed to a private or **group** game. — [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary); group games are referenced in [NALTP Rules](https://github.com/NALTP/Rules)
- **NF:** Neutral Flag mode. One central flag must be taken to the team's end zone, and a popped carrier passes the flag to whoever popped them. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- **Other modes tracked by stats sites:** EggBall (OLTP runs an EggBall league), Potato and Marsball. — [tagpro.eu FAQ](https://tagpro.eu/?faq); [Official competitive page](https://tagpro.koalabeast.com/competitive)
- **sb / someball:** an unnamed player, often new. **Smurf:** an experienced player on a new account. — [quickguide (mirror)](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **mb:** "my bad". — [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)

**Progression and identity**
- **Degrees (°):** the account's level number. Profiles show "Degrees · 47°" and "Next Degree · in 21 wins", which suggests degrees advance with wins. — [TagPro profile pages via search](https://tagpro.koalabeast.com/profile/52b23c7f34d7d62125000026)
- **Flair:** a cosmetic badge shown next to your name, one at a time, earned through degrees, leaderboards, win rate, ranked tier, events, donations or the shop. — [Official flair page](https://tagpro.koalabeast.com/flair)
- **Reserved name:** registered names. Entering ranked locks your reserved name for the season. — search snippets of community and official notes ([game select page](https://tagpro.koalabeast.com/games/select))
- **Rolling 300:** win% over your last 300 public games. Flairs at 55%, 65% and 75%. — [Official leaders page](https://tagpro.koalabeast.com/leaders); [flair page](https://tagpro.koalabeast.com/flair)

**League and admin terms** — [NALTP Rules](https://github.com/NALTP/Rules)
- **MLTP / mLTP / NLTP:** Major, Minor and Novice League TagPro.
- **CRC:** the league committee that schedules, approves trades and sets playoffs.
- **Snauction:** an auction-plus-pick draft using **TagCoins** (TCM, TCN, TCA).
- **DEP:** dual-eligibility player.
- **Loan, call-up, hot-sub.**
- **DPC / NPC / IPC / GM:** direct playing, non-playing and indirect playing captain, and general manager.
- **Golden cap:** a single-cap decider.
- **Pick/ban:** the playoff map selection process.
- **OFM:** used in "5-minute OFM tiebreaker". The expansion is unconfirmed.

**Other leagues and abbreviations**
- **NFTL:** Neutral Flag TagPro League. — [Official competitive page](https://tagpro.koalabeast.com/competitive); [r/TagPro post via teddit](https://teddit.ggc-project.de/r/TagPro/hot?t=&before=t3_o62e3f)
- **ELTP / OLTP:** European and Oceanic League TagPro. — [Official competitive page](https://tagpro.koalabeast.com/competitive)
- **ENLTP:** listed in tagproleague.com navigation, presumably a European Novice league (unconfirmed). — [TagPro League](https://www.tagproleague.com/)
- **Ball of Fame:** a community honours vote, run via the TToC bot. — [TagPro League mLTP page](https://www.tagproleague.com/mLTP/)
- **MVB:** Most Valuable Ball, a season award. — [mltp.gg](https://www.mltp.gg/)
- **"Ball":** the community word for a player, as in "Offensive Ball of the Season" and "Fossil" for 10-year accounts. — [mltp.gg](https://www.mltp.gg/); [flair page](https://tagpro.koalabeast.com/flair)

### Inferences
- Much of the vocabulary is about *flag state and timing* (re, anti-re, handoff, key return, save, kiss, takeover) rather than aiming or shooting. That is a sign the game's depth lives in positioning and timing around a few contact rules.
- Calling players "balls" (MVB, Ball of Fame) is a strong identity hook that came from the avatar being a plain ball.

### Gaps
- Could not verify definitions for **ninja grab**, **mercy**, **n1**, **anchor**, **OFM**, **TPM**, or the full r/TagPro wiki glossary, since Reddit wouldn't fetch. "Mercy" plausibly refers to the 3-cap-lead early end in pubs (Wikipedia notes games end when a team leads by 3), but this is inference only.
- **TToC** appears only as the name of the Competitive Discord's sign-up and voting bot ("TToC_Bot"). Its expansion and any associated tournament series were not found.

## 5. Competitive ecosystem (leagues, drafts, seasons, teams, match format, casting)

### Takeaway
Competitive TagPro is community-run and organised by region:
- **NA:** MLTP with Minors and Novice tiers, plus NFTL, ladders and tournaments.
- **EU:** ELTP with majors and minors.
- **OCE:** OLTP, with CTF and EggBall leagues on the Sydney server.

NA leagues use **drafts for all signups** (auction-style "snauctions"), 4-ball rosters, Chicago servers, weekly matches, best-of-seven playoffs, community awards and streamed/casted matches. MLTP had reached **Season 40** by 2026, but season calendar dates could not be confirmed.

### Cited Findings
- **Official overview:**
  - MLTP is NA's premier league, with Minors and Novice sub-leagues. A season is 7 weeks plus up to 3 weeks of playoffs, and "All signups are drafted!"
  - Other NA play: Neutral Flag TagPro League, nightly tournaments, make-your-own-team, ladder leagues, and long-form tournaments with buy-ins.
  - EU: ELTP (majors and minors, European servers, non-Europeans welcome), plus Super League, Token Tournament, OTI and one-night tournaments.
  - OCE: OLTP (majors and minors, Sydney server, CTF and EggBall leagues).
  - Entry is via the competitive Discords and the subreddits r/MLTP, r/ELTP and r/OLTP.
  - Source: [Official competitive page](https://tagpro.koalabeast.com/competitive)
- **NA rules (Season 39 version, the latest fetched) — structure and draft:**
  - Three tiers (MLTP, mLTP, NLTP), all on Chicago servers only.
  - Drafts run from the top tier down on separate days. Majors and Minors use "snauction" drafts: teams bid TagCoins on picks, then select a player. Majors adds a co-captain round first. Novice starts as a snauction, then switches to a snake draft.
  - Undrafted players flow into the next tier's draft.
  - Rosters are capped at 4 in Majors and Minors.
  - Source: [NALTP Rules](https://github.com/NALTP/Rules)
- **NA rules — match format, as summarised from the rules text:**
  - Regular season: one match per week, made up of 10-minute games with no halves.
  - Points: 3 for a win, 2 for an OT win, 1 for an OT loss, 0 for a loss.
  - Playoffs: best-of-seven series of 10-minute games, one series per week. The higher seed chooses its opponent.
  - Tiebreakers include head-to-head, cap differential and a "5-minute OFM tiebreaker".
  - Source: [NALTP Rules](https://github.com/NALTP/Rules)
- **NA rules — maps:** the CRC picks regular-season maps. In playoffs, teams alternate pick/bans with 30-second turns, which may be done on stream with 24 h notice. — [NALTP Rules](https://github.com/NALTP/Rules)
- **NA rules — server:** Chicago is the default. Captains may agree to another server, which locks once play begins. — [NALTP Rules](https://github.com/NALTP/Rules)
- **NA rules — scheduling:** default nights are Majors on Sunday, Minors on Monday and Novice on Wednesday. Captains submit times between 8:30 and 10:30 PM ET, and the two submissions are averaged. — [NALTP Rules](https://github.com/NALTP/Rules)
- **NA rules — rosters and subs:**
  - Hot-subs are unlimited. A lagging player may refresh twice before a forced sub.
  - Loans are capped at two weeks per team in the regular season.
  - There is one trade window, and the CRC can veto trades.
  - Add/drop periods apply, and each match can have an "official streamer".
  - Source: [NALTP Rules](https://github.com/NALTP/Rules)
- **Recent champions:**
  - MLTP Season 39: Trippin' Balls (Alpha, BallSaget, ASAP, jazzz). — [TagPro League hub](https://www.tagproleague.com/)
  - MLTP Season 40: **Capaliers (MCAP)**, who swept the Final 4-0. Playoff rounds were named "Equidistant Eight" and "Foci Four".
  - S40 awards: MVB, Offensive/Defensive Ball of the Season, Best Captain, Best O/D Pair, Best Commentator, Best Streamer, and others. Commentator and streamer awards name mex, BallAnka, FTV and joy.
  - Source: [mltp.gg](https://www.mltp.gg/)
- **Stats for leagues:** TagPro Reference publishes MLTP/mLTP/NLTP S40 stat pages with advanced metrics. TSCAR ("Total Simple Caps Above Replacement", a WAR/VORP analogue) splits into OSCAR and DSCAR. — [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)
- **Historic hub:** tagproleague.com still lists MLTP, mLTP, ELTP, NLTP, OLTP and ENLTP. Its content looks stale: OLTP S17 videos from early 2020, match videos dated 2014–2020 from uploaders such as iAaronK and balldon'tlietp, and an "ELTP is currently being updated" notice. — [TagPro League](https://www.tagproleague.com/)
- **Long history:** drafted leagues have run every season since 2013 (Nexus Hub claim; unofficial). — [Nexus Hub league page](https://tagpro-nexus-hub.lovable.app/guides/organized-league-play). An MLTP Season 7 draft packet exists as a Google Sheet, showing that scouting/draft packets are a long-standing practice. — [MLTP S7 Draft Packet](https://docs.google.com/spreadsheets/d/1d4uSjmw1hIKhi6e6r6FDcFYnTj9UB_Ezfgl5FIBI4Sw/edit)
- **NFTL:** Season 7 sign-ups ran through "TToC Bot" in the Competitive TagPro Discord (which is distinct from the Official TagPro Discord), using commands like "!naltp". — [r/TagPro post via teddit](https://teddit.ggc-project.de/r/TagPro/hot?t=&before=t3_o62e3f)

### Inferences
- **Current status, Dec 2026:**
  - NA: MLTP appears active. Season 40 is complete with awards, mltp.gg was live, and its snapshot looked roughly Sept 2026 based on an asset timestamp (weak evidence).
  - EU and OCE: ELTP and OLTP are listed on the official site, but their latest season status could not be confirmed.
  - tagproleague.com looks largely historical (≈2014–2020 content).
- The reddit ID t3_o62e3f places the NFTL S7 post around mid-2021 (inference from the ID sequence).
- Notable design lessons:
  - An all-signups-drafted, tiered league with auction drafts keeps casual and elite players in one ecosystem.
  - Community awards for commentators and streamers show casting is a valued part of the scene.

### Gaps
- No calendar dates for MLTP seasons 39, 40 or any Season 41. Could not confirm whether a season is running in Dec 2026.
- Could not fetch r/MLTP, r/ELTP or r/OLTP for current seasons and champions. EU champions are unknown.
- No reliable details on how often seasons run per year, or on the Twitch channels used for casting.
- The NALTP rules summary said "a match is 50 minutes, made up of five 10-minute games". This is an unusual format and may be a summarisation artefact, so verify before quoting.

## 6. Ranking and progression (degrees, leaderboards, ranked mode, stat sites)

### Takeaway
TagPro layers several progression systems:
- **degrees**, a level number that rises with wins and unlocks degree flairs;
- **rolling leaderboards** (day, week, month, season) ranked by points, with top finishers earning flairs;
- a **Rolling-300 win-rate** board;
- since the 2020s, a **seasonal Ranked Matchmaking** mode using **OpenSkill** (not Elo). Its tiers run from Tier 8 "Ranked Ball" up to Tier 1-1 "TagPro Champion", split by region and mode.

Third-party stat sites (tagpro.eu, TagPro Reference) provide deep analytics.

### Cited Findings
- **Leaderboards page:**
  - Sections: Ranked, Casual and Win Rate.
  - Ranked columns are Rank | Name | Games | Skill, updating every 10 minutes.
  - "Unified Rankings" by points cover Day (top 3 get flair), Week (top 5), Month (top 10) and Season (top 20), with reset timers.
  - "Rolling 300" ranks win% over the last 300 games, with an all-time board.
  - Source: [Official leaders page](https://tagpro.koalabeast.com/leaders)
- **Ranked tier flairs**, reached in the current or previous ranked season:

  | Tier | Flair |
  |---|---|
  | Tier 8 | Ranked Ball |
  | Tier 7 | Iron |
  | Tier 6 | Bronze |
  | Tier 5 | Silver |
  | Tier 4 | Gold |
  | Tier 3 | Platinum |
  | Tier 2 | Diamond |
  | Tier 1-3 | TagPro Contender |
  | Tier 1-2 | TagPro Challenger |
  | Tier 1-1 | TagPro Champion |

  - Other ranked flairs: "Historical CTF Champion" and "Historical NF Champion" for finishing a season in Tier 1-1, and a "Ranked Matchmaking" flair for completing a ranked match in **Season 0**.
  - Seasons 1–4 have participation flairs (Campfire, Phoenix, Whale, Feather) for 150+ games.
  - Source: [Official flair page](https://tagpro.koalabeast.com/flair)
- **OpenSkill and rules:**
  - Ranked Matchmaking uses "openskill", alongside pre-match skill balancing for casual games.
  - Ratings are per region and per mode, giving each player an independent tier.
  - Developers explained that Elo suits 1v1 and fails to account for individual skill in team games.
  - Ranked requires one account per player, a minimum of 15 degrees earned in casual play, and a reserved name locked for the season.
  - Ranked is unavailable between seasons, and new tiers are added as active player counts grow.
  - Source: official game-select notices and r/TagPro posts via search snippets ([game select page](https://tagpro.koalabeast.com/games/select); [r/TagPro mirror](https://nyc1.lr.ggtyler.dev/r/TagPro); [r/TagPro mirror 2](https://reddit.sudovanilla.org/r/tagpro))
- **Profiles:**
  - Profiles show degrees ("47°", "Next Degree · in 21 wins") and ranked placements such as "Ranked CTF (NA) · Diamond 3 877.88 (Rank: 42)".
  - Stat tables cover win %, points, tags, popped, support and power-up % for Today, Week, Month, Season and All-time, plus a CTF/Neutral split.
  - Source: [TagPro profile pages via search](https://tagpro.koalabeast.com/profile/68896a33d128c360b1ce2317)
- **Degree flairs** run from 2° (Pencil) through e.g. 100° (Boiling), 314° (Pi) and 360° (Arc Reactor). **Win-rate flairs:** Good 55%, Awesome 65% and Insane 75% over 300 consecutive public games. **Account-age flairs:** Dinosaur at 5+ years and Fossil at 10+ years. — [Official flair page](https://tagpro.koalabeast.com/flair)
- **tagpro.eu (TagPro Analytics):**
  - Collection: a userscript uploads a full match timeline when you play or spectate the whole match.
  - Stats tracked: caps (with plus-minus), returns, hold, chase, prevent, block, button, tags, combos, kisses, takeovers, power-up time and power-up "luck" (a G-test).
  - Data: per-match JSON downloads and bulk database downloads are available.
  - History: recording since **25 May 2015** and still running. It includes earlier tagpro.me data from 13 Jul 2014 to 6 Apr 2015.
  - League use: MLTP allows stat scripts, and ELTP approves and *requires* TagPro Analytics.
  - Source: [TagPro Analytics FAQ](https://tagpro.eu/?faq); [example match page](https://tagpro.eu/?match=4896)
- **TagPro Reference** publishes league stat pages (S40) with advanced metrics (TSCAR/OSCAR/DSCAR, TEff, BAPM, Out%, Free%, APO, HA, P/OA, APT, KeyRet, Saves, NRTag, NDPop, NTPop, OTCaps, Kept). — [TagPro Reference stat glossary](https://tagpro-reference.com/resources/glossary/)

### Inferences
- **Progression design:** a slow-burn, wins-based level (degrees) gives every player a visible number. Short-cycle leaderboards (daily top 3 and so on) give frequent chances at a public badge. Ranked is gated behind casual experience (15° minimum), which protects new players and deters smurfs.
- **Why OpenSkill:** it was chosen explicitly because Elo handles team games poorly. That is a relevant design note for any 4v4 game.

### Gaps
- Exact degree formula (wins per degree), point formula for the Unified Rankings, ranked launch date (Season 0) and current ranked season number in Dec 2026 were not found.
- The number of ranked regions (NA, EU, OCE?) was not confirmed.

## 7. Community tooling (userscripts, texture packs, macros, spectator tools, replays, group games)

### Takeaway
TagPro has a large, long-lived userscript culture: texture packs, macros, scoreboards, stat uploaders and streaming overlays, installed via Tampermonkey-style managers. Competitive play polices it with a **public whitelist** that bans auto-macros, auto-updating code and information-giving scripts such as power-up timers, with an exception for spectator-only streaming tools. The game itself supports group (private) games, spectator mode and replays.

### Cited Findings
- **Competitive script whitelist (TagProMLTP/TagProScriptsWhitelist):**
  - Scripts are copied into a manager such as Tampermonkey, and new ones are requested via a form.
  - Banned: auto-updating code (`@updateURL`), auto-macros, most `eval()`, and scripts giving improper information such as power-up timers, path predictions or off-screen info, plus obscene content.
  - Spectator-only scripts (e.g. streaming interfaces) can be approved if they begin with `if (!tagpro.spectator) return;`.
  - The repo shows © 2026.
  - Source: [GitHub whitelist](https://github.com/TagProMLTP/TagProScriptsWhitelist)
- **Comp server:** a "comp-server toggler" handles macros, which need a second script installed. Spectator scripts work normally on the comp server, except that texture packs must be added in the texture-pack tab. — [TagPro League comp server FAQ](https://www.tagproleague.com/Article/comp_server_set_up_and_faqs)
- **Texture-pack tooling:**
  - nabbynz's gists: a Texture Packs Shuffler (random pack per game, skipped in spectator), a Texture Pack Manager (drag-and-drop textures and wallpapers), a Texture Page Enhancer and Preset Mods.
  - Other collections exist, e.g. tjwls0404/tagpro with a texture and background replacer.
  - Source: [Shuffler](https://gist.github.com/nabbynz/2a9599165446dc0df53f72d47fc9aeff); [Manager](https://gist.github.com/nabbynz/474bfbfb841d9a328418); [Page Enhancer](https://gist.github.com/nabbynz/5e3047ff992f9f027b6641881bb98b5a); [Preset Mods](https://gist.github.com/nabbynz/24c9c965b93e9f12660436d26c6e4ac1); [tjwls0404/tagpro](https://github.com/tjwls0404/tagpro)
- **Official recognition of community content:** flairs exist for community creations.
  - "Blueprint": your map is in public rotation.
  - "Chameleon": your texture pack is featured on the homepage.
  - "Gramophone": your song is in the rotation playlist.
  - There are also Map Tester and Map Test Committee roles.
  - Source: [Official flair page](https://tagpro.koalabeast.com/flair)
- **Replays and stats:**
  - All games are logged in game history and replayable shortly after ending, and the "Game History" tab was later renamed "Replays". — r/TagPro wiki via search snippet ([replays wiki mirror](https://axebps-redlib.hf.space/r/TagPro/wiki/replays))
  - The tagpro.eu FAQ points to a separate "TagPro Replays" userscript for richer data. — [tagpro.eu FAQ](https://tagpro.eu/?faq)
- **Group games and settings:**
  - League games are played in groups, with group settings that can disable userscripts. tagpro.eu still works there because it uses only data clients receive. — [tagpro.eu FAQ](https://tagpro.eu/?faq)
  - Recent group settings reportedly let hosts tune the new JJ boost strength. — r/TagPro snippet ([mirror](https://reddit.rtrace.io/r/TagPro))
  - Pick/bans can be run "in group". — [NALTP Rules](https://github.com/NALTP/Rules)
- **Governance and dev:** the flair page lists "TagPro Developer", "Moderator", "Monitor" and "TagPro Future Group" roles. A u/TagProFutureGroup account posts on r/TagPro, seen in a late-2026 listing. — [Official flair page](https://tagpro.koalabeast.com/flair); [r/TagPro listing mirror](https://lr.vern.cc/r/TagPro)

### Inferences
- The whitelist's core principle is that **no information advantage for players, but anything goes for spectators**. It is a clean, reusable policy for a new game that wants to embrace mods without breaking competitive integrity.
- First-party hooks for community content (map rotation, featured texture packs and music, each with flair rewards) turned modders into a credited part of the game.

### Gaps
- No authoritative list of currently popular scripts in 2026 (scoreboards, chat-macro packs, spectator overlays). The whitelist's named entries weren't visible in the fetched content.
- Built-in replay retention period and features were not confirmed.

## 8. Pub play vs competitive play; new-player experience

### Takeaway
**Pubs** are drop-in 4v4 browser games:
- no registration required;
- games last up to 6 minutes or end at a 3-cap lead;
- chat-based coordination;
- leaderboards, flairs and casual skill-balancing.

**Competitive play** takes place in drafted leagues and ranked matchmaking:
- fixed 4-ball rosters, voice comms, set servers, map pools and pick/bans;
- whitelisted scripts and stat tracking;
- casting.

New players appear as unnamed "someballs" and face the regrab/hold meta immediately. Ranked is gated until 15 degrees.

### Cited Findings
- **Pub basics:** free browser game, registration optional, ads and donations fund it. Up to 4 per team, WASD or arrows. 6-minute games or a 3-cap lead ends the game. Chat goes to all, team or group. Official site tagpro.gg, game at tagpro.koalabeast.com. Server locations historically spanned NA, EU and Sydney. Released February 2013 by Nick Riggs ("LuckySpammer"). — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- **Casual matchmaking** includes pre-match skill balancing, and ranked requires 15 degrees earned in casual play. — official notices / community posts via search ([game select page](https://tagpro.koalabeast.com/games/select))
- **Population snapshot:** the official competitive page showed **47 players in 6 games, 62 users online** at fetch time (Dec 2026, one moment, time of day unknown). — [Official competitive page](https://tagpro.koalabeast.com/competitive)
- **Ranked capacity:** a ranked notice says tiers are added when active player counts rise. — search snippet ([game select page](https://tagpro.koalabeast.com/games/select))
- **New-player identity:** "someball" (sb) is a player without a set name, usually new. Smurfs are veterans on fresh accounts. — [quickguide (mirror)](https://lr.in.psf.lt/r/TagPro/wiki/quickguide-getting-better-at-tagpro); [Nexus Hub (unofficial)](https://tagpro-nexus-hub.lovable.app/guides/glossary)
- **Beginner advice** (Nexus Hub, unofficial):
  - Default to no-grab D.
  - Don't sit still on the flag.
  - Don't repeatedly solo-grab; use handoffs and regrabs instead.
  - Source: [Nexus Hub defense](https://tagpro-nexus-hub.lovable.app/guides/defense); [offense](https://tagpro-nexus-hub.lovable.app/guides/offense)
- **Competitive differences:**
  - Chicago-only servers, 4-player rosters, weekly scheduled matches and position rules.
  - Microphone and Discord voice expectations, and hot-subs.
  - CRC-chosen maps and playoff pick/ban, plus disabled OT JJ bonuses.
  - Source: [NALTP Rules](https://github.com/NALTP/Rules)
  - Script restrictions per the whitelist. — [TagProScriptsWhitelist](https://github.com/TagProMLTP/TagProScriptsWhitelist)
- **Pub incentives:** daily, weekly and monthly points leaderboards plus win-rate flairs reward pub play. Seasonal or holiday event flairs ran from 2014 to 2023, with recurring date-based flairs. — [Official leaders page](https://tagpro.koalabeast.com/leaders); [flair page](https://tagpro.koalabeast.com/flair)
- **Platforms over time:** a "Mobile Master" flair exists for wins in the Android app, and Kongregate (no longer supported) once hosted the game. — [Official flair page](https://tagpro.koalabeast.com/flair)

### Inferences
- The pub experience is deliberately frictionless: no sign-up, instant join, short games and a mercy-style 3-cap lead ending. Depth (regrab chains, button control, handoffs) becomes visible only as players move toward groups and leagues.
- That on-ramp (pubs, then leaderboards and flairs, then ranked after 15°, then Novice league, with all signups drafted) is a strong template for growing a skill community around a simple game.
- The small live population snapshot (dozens online) suggests TagPro in late 2026 is a mature niche, sustained by a dedicated core and community-run competition. This is an inference from one snapshot only.

### Gaps
- No reliable historical player-count data, or 2026 trend data beyond the single snapshot.
- No primary source for a current official tutorial or onboarding flow. Nexus Hub mentions "Academy" and scrimmage modes, but they are unverified.
- Could not access r/TagPro "how to get better" threads directly for primary new-player advice.
