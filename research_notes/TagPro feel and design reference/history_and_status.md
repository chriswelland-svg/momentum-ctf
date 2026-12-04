# TagPro: history, creators, business and current status (as of 4 December 2026)

Research note on method and source quality: Reddit (r/TagPro, including its wiki history pages, AMAs and announcement threads), the Koalabeast blog (blog.koalabeast.com, which refused connections as of 2026-12-04) and archive.org could not be opened directly in this session. Facts from those sources come from search-engine snippets of the pages or of Reddit mirror sites, and are labelled "(snippet)". The strongest primary sources were the live official site, read directly on 2026-12-04: the homepage, /releasenotes (31 dated releases from Aug 2022 to Nov 2026), /flair, /donate, /competitive, /leaders and /volunteers. The Google Play listing was also read directly.

## 1. Who created TagPro, when, and why? Original concept and design intent

### Takeaway
Nick Riggs, who plays as "LuckySpammer", made TagPro as a solo project and released the first version in February 2013 after he started experimenting with Node.js. The exact day is not firmly established; one database gives 25 Feb 2013. I found no first-hand statement from Riggs about his design intent. His AMA and blog posts were unreachable. Contemporary press and the current store copy describe the appeal as simple arrow-key controls with deep momentum-based skill.

### Cited Findings
- TagPro is a free-to-play online multiplayer capture-the-flag game "originally designed and programmed by Nick Riggs" (a.k.a. LuckySpammer). Wikipedia lists him as founder. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- The first version was released in February 2013, after Riggs began experimenting with the Node.js platform. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- Exact launch day: VideoGameGeek gives a release date of 2013-02-25, but its own web-browser release entry shows only "2013-02-00". No other source confirms the day, so treat 25 Feb 2013 as unconfirmed. — [VideoGameGeek](https://videogamegeek.com/videogame/305213/tagpro) (snippet)
- The game is named after one of its three obtainable power-ups, the "TagPro" power-up, which lets a ball pop any enemy rather than only the flag carrier. Wikipedia marks this naming claim "citation needed". — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro); [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro)
- Tech stack listed by Wikipedia: HTML, JavaScript, Node.js and Pixi.js. Community API docs show the client talks to game servers over Socket.IO. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro); [r/TagPro wiki API page mirror](https://reddit.birdcat.cafe/r/TagPro/wiki/api) (snippet). The official release notes for 7 Feb 2024 say socket.io was upgraded from a version "several years old". — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- The original power-ups were TagPro, rolling bomb and juke juice. A "Top Speed" power-up was once in rotation and was replaced by juke juice (fan-maintained page, unverified). — [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro); search summary of fan pages (snippet)
- TV Tropes summarises the design: a "pretty simple game of capture the flag" with "a surprising amount of skill" in managing a rolling ball's momentum, power-ups and stage hazards. — [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro)
- The official mobile store copy (2026) presents the game as "simplified on a pixelated playing field", with "fast-paced plays and flawless physics", 4v4 teams, and "the chance to become champions – every six minutes". It calls it "a true arcade-style classic" with "No ceremony, jump in!" — [Google Play listing](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en)
- Core rules, as summarised by Wikipedia: up to 4 players per team (max 8 per game); WASD or arrow keys; touching the enemy flag carrier pops them and returns the flag; games last up to 6 minutes; if tied at time, the next capture wins in sudden death, with juke juice for flag carriers and growing respawn penalties. The win threshold reads as a "3-point differential" in my extraction; the usual public-game rule is first to 3 captures, so verify the wording. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- Riggs's Keybase profile describes him as owner and developer of Guardian Tracking (a separate business) and says he also wrote the web game TagPro. — [Keybase: nickriggs](https://keybase.io/nickriggs) (snippet)
- The homepage's arrow-key-only control scheme is still in use: arrows to move, Space for rolling bomb, Enter/T for chat, Esc for the scoreboard. — [TagPro homepage](https://tagpro.koalabeast.com/) (read 2026-12-04)

### Inferences
- TagPro seems to have started as a learning or hobby project, not a commercial concept. "Experimenting with Node.js" plus a solo programmer suggests the minimal ruleset (balls, tiles, one verb: touch) came partly from building something small that would run in a browser.
- The design centres on one input (direction) feeding a physics body with inertia. The depth comes from momentum management, not from adding more controls. This is a key point for a game with "similar feel".

### Gaps
- No primary statement from Riggs on inspiration or design philosophy was found. His Reddit AMA, early r/WebGames posts and early blog posts could not be retrieved. I found no evidence for or against TagPro growing out of an earlier game.
- The physics engine (often assumed to be Box2D) could not be confirmed from any source.
- The exact launch day is unconfirmed (February 2013 is solid).

## 2. Koalabeast, key developers and staff, and how ownership and development changed

### Takeaway
"Koalabeast Games" is Riggs's studio name; the site footer still reads "© 2026 Koalabeast Games". Around 2015 (date uncertain), Riggs shared ownership of Koalabeast with four developers (steppin, AnkhMorpork, NewCompte, ylambda) and announced a ground-up rewrite, "TagPro Next". The rewrite never visibly replaced the original ("TagPro Classic"). On 20 Nov 2020 Riggs asked for volunteers, which created the volunteer TagPro Future Group (TPFG). TPFG has run development and releases since roughly early 2021. As of Dec 2026, LuckySpammer is still listed as a TPFG member and developer. I found no evidence of a sale, open-sourcing or a new owner.

### Cited Findings
- Koalabeast blog post "The Next TagPro": Riggs writes that steppin, AMorpork, NewCompte and ylambda "care about TagPro just as much as I do" and that he decided "to share ownership of Koalabeast with them". — [Koalabeast blog: The Next TagPro](http://blog.koalabeast.com/the-next-tagpro/) (snippet; site offline)
- Same post: "We are completely rewriting TagPro from the bottom up – code named TagPro Next for now." The rewrite covers the game, the graphics and the underlying server-side architecture. — [Koalabeast blog: The Next TagPro](http://blog.koalabeast.com/the-next-tagpro/) (snippet)
- Same post: TagPro Classic "will continue to be maintained and supported" with "no plans to sunset" it. A copy of the post says Classic's code was "closed at this time for new major features", with bug fixes and events continuing. — [Koalabeast blog: The Next TagPro](http://blog.koalabeast.com/the-next-tagpro/) (snippet)
- Planned TagPro Next targets: Steam, web browser, Facebook and Kongregate first; rooms (public/private); focus on capture the flag; early alphas tested by volunteers and aimed at basic mechanics. — [Koalabeast blog page 3](http://blog.koalabeast.com/page/3/) (snippet)
- Date of "The Next TagPro" is uncertain. The search index showed it as "4,239 days" old, which is roughly mid-to-late 2015 if counted back from late 2026. This is an estimate, not a confirmed date. — search metadata for [The Next TagPro](http://blog.koalabeast.com/the-next-tagpro/)
- TagPro Next development notes on the blog included "Respawn Warnings, Rolling Bomb, Buttons/Gates". In Next, bombs could not affect players through walls, and speed boosts were redesigned as "spinning discs that hurl a player when touched". The search summary dates these to roughly 2017 (uncertain). — [Koalabeast blog page 2](http://blog.koalabeast.com/page/2/), [page 3](http://blog.koalabeast.com/page/3/) (snippets)
- Pre-alpha footage exists ("TagPro Next Pre-Alpha Footage - Wormy", YouTube id Yww56czDED4), and a "TagPro Next Classic" texture pack credited to KoalaBeast, MagicPigeon and Ronding is listed on the texture page. — [reppeat mirror of YouTube video](https://reppeat.com/watch/?v=Yww56czDED4); [MagicPigeon gist](https://gist.github.com/MagicPigeon/8bb2910aa3ccbd30eddaefc8c6695b61); [TagPro texture packs](https://tagpro.koalabeast.com/textures/) (snippets)
- A copy of the client code lists the developers as LuckySpammer, steppin, NewCompte, AnkhMorpork, Ly and ylambda. — [GitHub gist of TagPro client code](https://gist.github.com/fappywappy/d5f32d99e193dffe026137cbe4df5f76) (snippet)
- Legacy staff traces on the official site: an annual "ylambda" flair for the developer ylambda's birthday (3 Feb). The 13 Dec 2022 release notes say steppin's "unfortunate-maps" map-hosting site had retired (replaced by "Fortunate Maps"). Other notes mention NewCompte, and tagpro.eu analytics refers to "NewCompte servers". — [TagPro flair page](https://tagpro.koalabeast.com/flair); [TagPro release notes](https://tagpro.koalabeast.com/releasenotes); [TagPro Analytics FAQ](https://tagpro.eu/?faq)
- On 20 Nov 2020, LuckySpammer posted "Request for Interest - Committee and Developers To Help Decide the Future of TagPro" on r/TagPro. He asked people to volunteer for a steering committee or as initial developers. — [Reddit mirror of the post](https://www.plageroyale.com/p/TagPro/comments/jxqbvu/request_for_interest_committee_and_developers_to/); [r.nf mirror](https://r.nf/r/TagPro/comments/jxqbvu/request_for_interest_committee_and_developers_to/?sort=old) (snippets)
- TPFG Community Update #5 (8 Apr 2021): TPFG developers review each other's code before testing; a weekly public testing session runs through the official Discord ("Future Group Tester" role); the group aimed to release an update every two weeks. TPFG developer catalyst518 is named. — [r/TagPro mirror: TPFG Community Update #5](https://r.nf/r/TagPro/comments/mn6wt7/tagpro_future_group_community_update_5_april_8th/) (snippet)
- A TPFG meeting recap ("June 9", probably 2021) said the steering committee was looking at alternative server providers, would curate a feature pool for developers, and planned events at least twice a year. Developer time was the limiting factor. TPFG would support new servers if the competitive community funded them. — r/TagPro mirror listings surfaced by search: [teddit mirror](https://teddit.ggc-project.de/r/TagPro/hot?t=&before=t3_nq3noe), [lr.mint.lgbt mirror](https://lr.mint.lgbt/r/TagPro/hot) (snippets)
- Community Update #20 (23 Feb 2023) announced that "Jig" had joined the steering committee. — same mirror listings (snippet)
- Official site, Dec 2026: "TagPro releases are published every-other-Wednesday… speak directly with our volunteer developers" on Discord. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Official Volunteers page (read 2026-12-04): "The TagPro Future Group is responsible for the organization and planning of the future of TagPro." It lists 20 TPFG members: black orchid, `ArryKane, Tumblewood, Oddball, DaEvil1, Moosen, yosephjossi, LuckySpammer, kelvin, Baby_Hark, Snowball, Catalyst, FLY, 360broscope, Pingu, Cheezedoodle, bash#, Anne Frank, DAD., jig. Developers: black orchid, `ArryKane, DaEvil1, LuckySpammer, Catalyst, 360broscope, Cheezedoodle, bash#. "Project outlines are drafted by the TPFG before assignment to a developer." — [TagPro Volunteers](https://tagpro.koalabeast.com/volunteers)
- bash# handles infrastructure. The 29 Nov 2023 notes say "As bash# announced… we have switched hosting providers yet again". The 15 Jun 2026 notes credit a new "Classique" texture pack to "LuckySpammer & bash#". The GitHub user bash-tp hosts "tagpro-addons", community-maintained modifications to the TagPro client. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes); [GitHub bash-tp](https://www.github.com/bash-tp) (snippet)
- The footer reads "© 2026 Koalabeast Games"; support email is tagpro@koalabeast.com; the Google Play publisher is "KoalaBeastGames". (A WebFetch rendering of the homepage showed "© 2016", but the live page in a browser shows 2026.) — [TagPro homepage](https://tagpro.koalabeast.com/); [Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en)
- A Reddit commenter (undated) said they would donate toward server costs "for as long as LuckySpammer & Co. wish to keep this game alive". — r/TagPro mirror via search (snippet; weak evidence)

### Inferences
- TagPro Next appears to have stalled or been quietly abandoned. No source shows it launching, and the live game is still the original codebase, maintained by volunteers. I found no explicit cancellation notice.
- Ownership appears to remain with Koalabeast (Riggs, possibly with the partners named in about 2015), while day-to-day development moved to community volunteers from late 2020. This is a "stewardship" model, not a sale or open-sourcing.
- The roughly 2015–2020 period, after the Next announcement and with Classic "closed for new major features", was likely a maintenance-only stretch. That may explain why TPFG's 2021–2026 changelog is full of long-requested basics: muting, account recovery, matchmaking and tutorials.

### Gaps
- The exact date of "The Next TagPro" and of any formal end to TagPro Next.
- Whether the 2015 co-owners (steppin, AnkhMorpork, NewCompte, ylambda) still hold any stake.
- The formal date TPFG started shipping releases. Community Update numbering (#5 in Apr 2021, #15 in Aug 2022, #39 in Sep 2026) suggests about Dec 2020 to Jan 2021, but this is unconfirmed.
- No evidence of TagPro's code being open-sourced, of a sale, or of a third-party owner.

## 3. How TagPro grew: Reddit, peak players, servers, press, Steam and mobile

### Takeaway
TagPro grew almost entirely through Reddit. It took off after a February 2013 r/WebGames post. Organised community "pushes" (23 May 2013; 26 Nov 2013) and a "Subreddit of the Day" feature on 31 Jan 2014 followed. Press coverage was modest and clustered in 2013–2014: a PC Gamer round-up and small indie or student outlets. I found no Kotaku, Rock Paper Shotgun or Polygon feature. There was never a Steam release. A Kongregate port ran from Nov 2016 and was later dropped. An Android-only community-built mobile app launched on 2 May 2024. I found no reliable peak concurrent-player figure.

### Cited Findings
- The game took off after LuckySpammer made many small Reddit posts asking for help with the game. A February 2013 post on r/WebGames led to a surge of new subscribers. — [r/TagPro wiki: history/subreddit (mirror)](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet)
- After a push on 23 May 2013, "at least temporarily, TagPro was saved". Another push was named for LuckySpammer's honeymoon because it happened while he was on it (date not captured). — [r/TagPro wiki: history/subreddit (mirror)](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet)
- The push on 26 Nov 2013 "transformed TagPro into a completely larger game". One snippet mentions the subreddit gaining 145 subscribers in a week from a push, and a competitive "Season 4" with 324 players. — [r/TagPro wiki: history/subreddit (mirror)](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippets; the counts lack context)
- On 31 Jan 2014, r/TagPro was named "Subreddit of the Day" by r/subredditoftheday. The "over 85,000 subscribers" in the snippet probably refers to r/subredditoftheday, not r/TagPro, so treat it as ambiguous. — [r/TagPro wiki: history/subreddit (mirror)](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet)
- Wikipedia notes the game's active community, especially on Reddit (r/tagpro), citing Gameverse and Indie Game Insider. — [Wikipedia: TagPro](https://en.wikipedia.org/wiki/TagPro)
- Press, with dates:
  - Tom Sykes, "The Free Webgame Round-Up", PC Gamer, 27 Jun 2013. He included TagPro and found it "a little too ad-heavy for my liking". — [Wikipedia](https://en.wikipedia.org/wiki/TagPro), citing [PC Gamer](http://www.pcgamer.com/the-free-webgame-round-up-40/)
  - Aaron Marner, "Tagpro: Capture the Flag on steroids", The WEB (Ames High student paper), 19 Feb 2014. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - Ethelyn Brye, CYANOSAUR, 6 May 2014. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - Max Mallory, "Multiplayer Mixdown: What Indie Developers Can Learn from TagPro", Indie Game Insider, 8 May 2014; it praised players' ability to predict opponents' positions. The original URL now returns 404. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - August Freirich, Gameverse, 25 Jun 2014. — [Gameverse](https://gameverse.com/2014/06/25/tagpro-capture-the-flag-has-never-been-so-much-fun/)
  - David Gomez, The Metropolist, 4 Jul 2014. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - Peter Cilento, The Richest, "ten reasons to play" (undated, uncited in Wikipedia). — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - 2024: writer G.T. Karber picked TagPro for his "perfect console" on Simon Parkin's *My Perfect Console* podcast (uncited in Wikipedia). — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - Kotaku has only an auto-generated game listing (developer: Koalabeast), not an article. — [Kotaku: TagPro](https://kotaku.com/games/tagpro)
- A fan documentary, "It's Weird, I Know: the Story of TagPro", was crowdfunded on GoFundMe by Josh Greenfield (created 24 May 2019; $2,000 raised of a $3K goal from 51 donations). Its release status is unknown. — [GoFundMe](https://www.gofundme.com/f/it039s-weird-i-know-the-story-of-tagpro-crowdfund)
- Kongregate port: published 17 Nov 2016; on 1 Dec 2016 the developer said it was "out of test and pointing at production servers now!" (rating 3.7). — [Kongregate: TagPro](https://www.kongregate.com/en/games/koalabeast/tagpro). The official flair page later notes "Kongregate is no longer supported by TagPro". — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- Steam: there is no evidence of a Steam release. "The Next TagPro" planned Steam as a target. One aggregator listing mentions Steam, but this is unverified and likely wrong. — [Koalabeast blog page 3](http://blog.koalabeast.com/page/3/) (snippet); search results (snippet)
- Mobile: "TagPro Mobile by `ArryKane has launched!" (release notes, 2 May 2024), with a special mobile flair for winning three games through the app. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes). The flair page says the app is "currently available only for Android devices". — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- Google Play listing (read 2026-12-04): "TagPro: Tag, Capture, Win" by KoalaBeastGames, 4.5 stars from 18 reviews, 1K+ downloads, updated 12 Nov 2026. It advertises a "10-year community", Racing and EggBall all year, a 20-message chat wheel and speech-to-text. — [Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en). AppBrain says the app has been on Google Play since May 2024; APKPure shows v0.59 (16 Aug 2024) and v0.107 (30 May 2026). — [AppBrain](https://www.appbrain.com/app/tagpro-tag-capture-win/com.koalabeast.tagpromobile), [APKPure](https://apkpure.com/tagpro-tag-capture-win/com.koalabeast.tagpromobile) (snippets)
- Servers and regions:
  - Wikipedia's infobox lists 14 server locations: Amsterdam, Atlanta, Chicago, Dallas, Frankfurt, London, Los Angeles, Miami, New York, Paris, San Francisco, Seattle, Sydney and Toronto. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
  - Historic named servers include Sphere, Origin, Centra, Radius, Chord and Orbit; the competitive wiki ties tournaments to particular servers. — [r/TagPro wiki: competitive (mirror)](https://axebps-redlib.hf.space/r/TagPro/wiki/competitive) (snippet)
  - The joiner picks the region with the fastest measured connection. — [r/TagPro wiki: servers (mirror)](https://lr.in.psf.lt/r/TagPro/wiki/servers) (snippet)
  - A "US Central" region was added on 12 Oct 2022 (Dallas moved there; Chicago primarily US Central). — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
  - By 2025–2026, ranked and casual NA play runs on "5 Chicago servers". The Oceania league plays on the Sydney server. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes); [TagPro competitive](https://tagpro.koalabeast.com/competitive)
- Third-party stats: TagPro Analytics (tagpro.eu) has recorded matches since 25 May 2015. The older tagpro.me database covered 13 Jul 2014 – 6 Apr 2015. — [TagPro Analytics FAQ](https://tagpro.eu/?faq)

### Inferences
- The peak was probably late 2013 to 2015. The heaviest press, the subreddit spotlight, the first birthday events and the stats-site launches all cluster in 2014; leagues reached seasons 3–5 in 2014–2015.
- TagPro's growth model (no marketing budget, Reddit word of mouth, organised pushes) is a useful precedent: the community itself acted as the marketing arm.

### Gaps
- I found no reliable peak concurrent-player or registered-account figure. Reddit-era claims (e.g. "thousands online") could not be verified.
- r/TagPro's current subscriber count was not obtainable.
- The date of the "honeymoon push" and whether any TV or other mainstream coverage existed (none found).

## 4. Monetisation, accounts, names, degrees and flair

### Takeaway
TagPro has always been free with optional accounts. It has been funded by advertising (heavy enough to draw a complaint in 2013) and by voluntary PayPal donations rewarded with cosmetic "donor flair" tiers, now $10 to $750 cumulative. Bitcoin donations ran until Feb 2019. Progression is cosmetic only: "degrees" earned by winning, plus collectible flairs for events, milestones, leaderboards and ranked tiers. A non-cash "Tagcoin" flair shop launched on 27 May 2026. I found no pay-to-win items, no paid subscription and no "supporter" tier distinct from donor flair.

### Cited Findings
- Wikipedia's infobox lists revenue as advertisements and donations; advertising yes; registration optional. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- PC Gamer in 2013 found the site "a little too ad-heavy". — [Wikipedia](https://en.wikipedia.org/wiki/TagPro), citing [PC Gamer](http://www.pcgamer.com/the-free-webgame-round-up-40/)
- Donate page (Dec 2026): "Donating helps keep tagpro servers online", paid via PayPal. Cumulative donor flair tiers are Level 1 $10, L2 $40, L3 $100, L4 $200, L5 $300, L6 $400, L7 $500 and L8 $750. Donations by logged-out users are not credited. — [TagPro donate](https://tagpro.koalabeast.com/donate)
- The homepage shows a "Weekly Donation Goal" countdown (73 hours left at time of reading). — [TagPro homepage](https://tagpro.koalabeast.com/)
- The $300, $400 and $500 donor flairs were added on 4 Jan 2023 ("Highly requested by some select community members"). — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- A "Bitcoin Donor" flair exists; TagPro stopped accepting BTC donations in February 2019. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- The TagPro Shop launched on 27 May 2026. Players earn TagCoins from Ranked or Casual games and spend them on flairs; options reset weekly and differ per player. A 2021 TPFG roadmap described the planned shop as "not real money". The 14 Oct 2026 release added flair rarity display and +50 Tagcoins for switching teams in casual games. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes); [search summary of TPFG posts](https://lr.vern.cc/r/TagPro) (snippet)
- Accounts:
  - Play is possible without login ("PLAY NOW – NO LOGIN REQUIRED"). — [TagPro homepage](https://tagpro.koalabeast.com/)
  - Login is via Google. The 2 May 2024 notes describe a Google-required popup login change; the 13 Dec 2022 notes added attaching a new Google login to an existing account for recovery, plus account merges that combine stats, flairs and donations. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
  - There are "reserved names" (registered) and "display names". Ranked players must lock their reserved name for the season (27 Mar 2025). — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Degrees and flair:
  - Degrees (°) count wins and are shown under a ball's name. New users with no wins show "0°" (since 29 Nov 2023). — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
  - Degree flairs mark milestones, e.g. 2° pencil, 6° bacon, 9° baseball, 10° "Banada", 17° penguin, 18° rockhopper, 42° dolphin, 51° alien, up to 333° sun and beyond. Ten new degree flairs were added on 24 Aug 2022. — [TagPro flair page](https://tagpro.koalabeast.com/flair); [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
  - Win-rate flairs: ≥55%, ≥65% and ≥75% over 300 consecutive public games (the "rolling 300"). — [TagPro flair page](https://tagpro.koalabeast.com/flair)
  - Account-age flairs: Dinosaur (5+ years) and Fossil (10+ years), added 13 Dec 2022. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
  - Staff and contributor flairs: Developer, TPFG, Moderator, Monitor, Map Tester/MapTest Committee, Artist, Blueprint (map in rotation), Chameleon (texture pack), Gramophone (song). — [TagPro flair page](https://tagpro.koalabeast.com/flair)
  - Seasonal event flairs every year from 2014 (birthday, St Patrick's, April Fools, Easter, Halloween zombies, Christmas, winter). — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- Ranked tier flairs (Ranked Ball/Iron/Bronze/Silver/Gold/Platinum/Diamond, then Contender/Challenger/Champion) and per-season participation flairs (Campfire S1, Phoenix S2, Whale S3, Feather S4) since 2025–2026. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- Players can choose from 56 built-in texture packs (count from 3 Dec 2024) or custom ones; default is "Muscle's Cup Gradients". — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)

### Inferences
- The model is "donationware plus cosmetic status". Flair is the only reward, so prestige and identity carry retention, and gameplay stays pure. That fits the "feel and simplicity" brief.
- The game has never had paid gameplay advantages. The 2026 Tagcoin shop extends cosmetic grinding without real money.

### Gaps
- Donation totals, ad revenue and server costs were never found.
- Whether display ads still run on the site in 2026: none were visible in the page text I read, but ads may load dynamically. Unconfirmed.
- I found no source for a "supporter" status separate from donor flair.

## 5. Major changes over the years: map elements, modes, rendering, matchmaking and removals (consolidated dated timeline)

### Takeaway
Pre-2022 feature dates are poorly documented online because the Reddit and blog archives were unreachable. Events and flairs give firm anchors: 2014 events, the gravity-related April Fools events, Easter racing in 2015, EggBall in 2017, and a new "world joiner" beta in Oct 2018. From Aug 2022 the official release notes give a precise record. The biggest modern changes are TagPro Racing built in (Sep 2023), mobile (May 2024), map testing moved into groups (Oct 2024), Ranked Matchmaking with OpenSkill (27 Mar 2025), seasons (Nov 2025), the Tagcoin shop (May 2026) and Friends (Nov 2026).

### Cited Findings
Consolidated dated timeline (each line sourced):
- **Feb 2013**: first version released (Wikipedia; VideoGameGeek says 25 Feb, unconfirmed). — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [VideoGameGeek](https://videogamegeek.com/videogame/305213/tagpro)
- **Feb 2013**: r/WebGames post drives an early surge. — [r/TagPro wiki mirror](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet)
- **23 May 2013**: community push "saved" TagPro, at least temporarily; the "How to Play TagPro in 60 Seconds" video is published the same day. — [r/TagPro wiki mirror](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet); [Wikipedia refs](https://en.wikipedia.org/wiki/TagPro)
- **27 Jun 2013**: PC Gamer free webgame round-up. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- **26 Nov 2013**: major Reddit push "transformed TagPro into a completely larger game". — [r/TagPro wiki mirror](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet)
- **31 Jan 2014**: r/TagPro is Subreddit of the Day. — [r/TagPro wiki mirror](https://redlib.ssps.io/r/TagPro/wiki/history/subreddit) (snippet)
- **2014 events**:
  - 1st Birthday Weekend: flair for going through a portal, so portals existed by early 2014.
  - St Patrick's "Lucky You".
  - April Fools "How Foolish": winning "as a square".
  - Easter "Rabbit" game mode.
  - "UnfortunateSniper Hacks TagPro": the Origin server was "hacked by LuckySpammer's brother" (a staged event).
  - Halloween 2014 zombie mode.
  - Source: [TagPro flair page](https://tagpro.koalabeast.com/flair); [r/TagPro wiki history/events mirror](https://r.datuan.dev/r/TagPro/wiki/history/events) (snippet)
- **Gravity wells**: TV Tropes says the gravity well "was added to the main game after being used as a joke on April Fools 2014". The flair page dates the gravity April Fools event to 2015 ("Clowning Around Gravity"), so the year is contested (2014 vs 2015). — [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro); [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **Mars Ball**: listed under "Former Game Modes" in the r/TagPro wiki events history, so it began as a limited event mode. Mars balls later persist as a map element: a 24 May 2024 fix says a marsball no longer defuses a rolling bomb; a "Mars Board" minigame map appeared on 10 Jul 2025. On 30 Sep 2026 the Mars Ball siren and "a mechanic allowing Mars Balls to award returns" were removed. — [r/TagPro wiki history/events mirror](https://r.datuan.dev/r/TagPro/wiki/history/events) (snippet); [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- **13 Jul 2014**: tagpro.me stats database begins; **25 May 2015**: TagPro Analytics (tagpro.eu) begins. — [TagPro Analytics FAQ](https://tagpro.eu/?faq)
- **2015**:
  - 2nd birthday "tower" event (the start of the annual Birthday Tower tradition).
  - Easter 2015 racing event (the origin of TagPro Racing).
  - 26 Jun 2015: LGBT marriage flair.
  - Halloween 2015 zombies.
  - Source: [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **About 2015 (date uncertain)**: "The Next TagPro" announced: full rewrite, ownership of Koalabeast shared with steppin, AMorpork, NewCompte and ylambda; Classic closed to major new features. — [Koalabeast blog](http://blog.koalabeast.com/the-next-tagpro/) (snippet)
- **17 Nov 2016**: Kongregate version published; production servers from 1 Dec 2016. — [Kongregate](https://www.kongregate.com/en/games/koalabeast/tagpro)
- **2016**: Christmas event; 3rd birthday tower. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **Spring 2017**: EggBall (football-style mode) event, now a year-round mode. — [TagPro flair page](https://tagpro.koalabeast.com/flair); [Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en)
- **2018**: 5th birthday event; **Oct 2018**: beta of a new "world joiner" (matchmaking/server selection), with a "Compass" flair for testers. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **Feb 2019**: BTC donations ended. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **24 May 2019**: documentary crowdfund launched. — [GoFundMe](https://www.gofundme.com/f/it039s-weird-i-know-the-story-of-tagpro-crowdfund)
- **Mar 2020 – Mar 2022**: COVID-19 win-milestone event. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **28 Jul 2020**: snapshot of "124 players in 15 games" quoted on ResetEra. — [ResetEra](https://www.resetera.com/threads/lets-talk-about-tagpro.257352/)
- **20 Nov 2020**: LuckySpammer's "Request for Interest" leads to TPFG. — [Reddit mirror](https://www.plageroyale.com/p/TagPro/comments/jxqbvu/request_for_interest_committee_and_developers_to/) (snippet)
- **8 Apr 2021**: TPFG Community Update #5; weekly public testing; plans for fortnightly releases, a small-population joiner, a sticky-movement fix and key remapping. — [r.nf mirror](https://r.nf/r/TagPro/comments/mn6wt7/tagpro_future_group_community_update_5_april_8th/) (snippet)
- **2021**: birthday tower (dragon); Halloween 2021 "Jimmy" event. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **Mar–May 2022**: Support Ukraine event. **Apr 2022**: Duck flair for r/place. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **24 Aug 2022 (Update #15)**: ten new degree flairs; rolling-300 dynamic leaderboard; community "Monitor" role. — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- **12 Oct 2022 (#17)**: US Central region; joiner region selection. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **13 Dec 2022 (#18)**: account recovery and merges; mapmakers can set a game mode such as gravity; option to hide flairs; Dinosaur/Fossil flairs. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **4 Jan 2023 (#19)**: higher donor tiers; staff system messages. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **23 Feb 2023 (#20)**: new official tutorial; low-population fixes (Discord link in empty lobbies; trial reversal of the "30 degree joiner split"); alternatives to Chicago/Dallas hosting being tested. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **Jun 2023**: r/TagPro joins the Reddit blackout, with a flair shown on all balls. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **9 Aug 2023 (#22)**: all game servers redeployed on new platform. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **27 Sep 2023 (#23)**: TagPro Racing built in, after years as custom maps and userscripts; personal mute; public roadmap; max in-game players raised from 12 to 20. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **29 Nov 2023 (#24)**: "0°" for new players; new login screen; hosting provider switched "yet again". — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **Winter 2023**: Ski Cross race and Ice Hockey event. — [TagPro flair page](https://tagpro.koalabeast.com/flair)
- **7 Feb 2024 (#25)**: world-map joiner UI; onboarding for new accounts (free flair choice); socket.io upgraded. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **2 May 2024 (#26 Phase 1)**: TagPro Mobile (Android) by `ArryKane launched; replay system reworked; Volunteers tab; alt accounts filtered from leaderboards. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **24 May 2024 (#26 Phase 2)**: "next-level stats" (e.g. flaccid grabs, good handoffs); streams moved to homepage. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **13 Aug 2024 (#28)**: "Clutch Time" end-of-game rule; "Pizza" respawn-timer visuals for boosts, bombs, power-ups and portals; anti-ragequit joiner delay; long-standing "portal invulnerability" bug fixed. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **16 Oct 2024 (#29)**: the three standalone Maptest servers removed; replaced by "Map Testing Mode" in groups, launchable on any server. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **3 Dec 2024 (#30)**: all 56 built-in texture packs optimised. **18 Dec 2024 (#31)**: game length capped at 60 minutes. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **27 Mar 2025**: Ranked Matchmaking launched ("Season 0"). Details:
  - Rating and eligibility: OpenSkill (Bayesian, TrueSkill-like) rating per region and mode, chosen over Elo because Elo "is designed for 1v1"; 15-degree minimum; alt accounts barred; reserved names locked.
  - Ranked CTF format: 8-minute games, golden-cap overtime without respawn growth or juke juice, 5-cap mercy rule, scripts disabled, fixed map pool with pre-game voting.
  - "Pubs" renamed "Casual"; concurrent queueing (play casual or minigames while waiting); a "Launcher" lobby for map voting.
  - Planned tiers: 8 in NA (top tier ≈ top 5%, "around 100 regular users"); 3–4 in EU; 2 in Oceania "based on current player counts".
  - A community "ranked pubs" script (by anom) had trialled the system for months beforehand.
  - Source: [release notes](https://tagpro.koalabeast.com/releasenotes)
- **10 Jul 2025**: live per-region player counts on the queue page; ghost mode; minigame maps (Basketball, Skee-ball, gravity race "Zoom", Spinout Raceway 2, SNES Rainbow Road, Super Smash Balls Castle Siege+, Mars Board); tier names chosen by community contest; load balancing across 5 Chicago servers. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **17 Nov 2025 (#35)**: ranked seasons (~3 months), tier flairs, skill decay, dynamic tiers by population, Neutral Flag ranked queue trial; casual region auto-expands to find a game; buddy-jump gravity setting; rolling-bomb power and radius group settings. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **20 Feb 2026 (#36)**: ranked progression charts; semi-automated "new player" indicators; casual pre-game team balancing limited to predicted blowouts (<25% win probability); gravity-well strength setting for private groups. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **24 Mar 2026 (#37)**: seasons become site-wide "TagPro seasons"; seasonal casual leaderboard; season flairs need 150 games. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **27 May 2026 (#38)**: TagPro Shop and TagCoins; feedback board moved to Discord because Canny "removed their free plan"; MapTest Committee flair. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **15 Jun 2026**: "Disable stats" replaced by "Pause rolling 300"; "Classique" texture pack by LuckySpammer & bash#, "a modernized, pixel-perfect variation of the original 'Classic' pack"; "partial overhaul of our particle and graphic rendering". — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **30 Sep 2026 (#39)**: shareable group-preset links; reconnect-from-second-tab fix; Mars Ball siren and Mars-Ball returns mechanic removed. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **14 Oct 2026**: default respawn timer style changed to "Pizza"; Chicago load balancing; Tagcoin reward for team switching. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **28 Oct 2026**: "Feedback" tab becomes "Release Notes"; historical releases being backfilled. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **12 Nov 2026**: TagPro Friends and a "Players" tab. — [release notes](https://tagpro.koalabeast.com/releasenotes)
- **24 Nov 2026**: refreshing while holding the flag in a Neutral Flag end zone now gives the enemy a capture; exact hold-time calculation; queue and group bug fixes. This was the latest release as of 4 Dec 2026. — [release notes](https://tagpro.koalabeast.com/releasenotes); [TagPro homepage](https://tagpro.koalabeast.com/)

Other mechanics context:
- Map elements named in official copy: boosts, bombs, spikes, power-ups, gates and gravity wells. — [Google Play](https://play.google.com/store/apps/details?id=com.koalabeast.tagpromobile&hl=en)
- Game types: Capture the Flag; Neutral Flag (one shared flag carried to the colour-matched end zone); "2 Neutral Flags"; gravity mode; Racing; EggBall; hockey. — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [release notes](https://tagpro.koalabeast.com/releasenotes)
- Rendering: Wikipedia lists Pixi.js; release notes mention a WebGL toggle (20 Feb 2026) and a particle and rendering overhaul (15 Jun 2026). — [Wikipedia](https://en.wikipedia.org/wiki/TagPro); [release notes](https://tagpro.koalabeast.com/releasenotes)
- Easter egg: once in roughly every 1,000 games a zombie-like mode let anyone pop enemies (fan-reported). — [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/TagPro)

### Inferences
- Since 2020 the core physics and tile set have been treated as near-sacred. Nearly all TPFG work is matchmaking, social features, cosmetics, quality of life and server operations, not new mechanics. Mechanical changes are small tweaks: Clutch Time, Mars Ball removals, the neutral-flag refresh penalty. This supports the user's view that the "feel" is the product.
- Optional modes (gravity, racing, EggBall, hockey) were added through events and private groups rather than by changing the main public mode.

### Gaps
- I found no sourced introduction dates for gates, portals (in place by early 2014), bombs, boosts, team boosts, toggles/buttons, neutral flag mode or rolling-bomb mechanics. These were probably all added in 2013–2014 but are unverified. The r/TagPro wiki "history" pages and old blog posts would have them but were unreachable.
- The rendering history (canvas to Pixi/WebGL transition date) is undocumented in the sources I found.
- Pre-2022 release notes are being backfilled on the official site ("Historical releases are in the process of being added!", 28 Oct 2026), so they may be checkable later.

## 6. Player-count trends, decline or persistence, and status in 2025–2026

### Takeaway
TagPro is alive but small. On 4 Dec 2026 the site showed about 39–47 players in 5–7 games (54–66 users online), compared with 124 players in 15 games in a Jul 2020 snapshot. A dedicated volunteer team still ships fortnightly releases, and leagues continue in NA (MLTP with Minors and Novice), EU (ELTP) and Oceania (OLTP). Most recent design effort targets low-population problems: ranked tiers that scale with population, minigames for 1–5 players, region expansion, and new-player onboarding.

### Cited Findings
- Live homepage counts read on 2026-12-04 (time of day unrecorded; several reads minutes apart): "39 players in 5 games / 59 total users online", "39 players in 5 games / 54 total users online", and "47 players in 7 games / 66 total users online". A WebFetch reading the same day showed "47 players in 6 games, 59 total users online". — [TagPro homepage](https://tagpro.koalabeast.com/); [TagPro leaders](https://tagpro.koalabeast.com/leaders)
- 28 Jul 2020 snapshot: "124 players in 15 games". The poster called it a "tiny community" that was "never a massive community", with servers in NA, EU and Australia. — [ResetEra thread](https://www.resetera.com/threads/lets-talk-about-tagpro.257352/)
- Ranked Season 4 is current (Dec 2026). The NA leaderboard tier distribution shows Champion 2, Challenger 1, Contender 13, Diamond 51, Platinum 70 and Gold 53, about 190 ranked players on the board. The board also has EU and Oceania tabs and Seasons 0–4. — [TagPro leaders](https://tagpro.koalabeast.com/leaders)
- March 2025 ranked plan: NA top tier ≈ top 5% "around 100 regular users"; Oceania "will begin with 2 tiers based on current player counts". — [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Low-population measures in the release notes:
  - Feb 2023: Discord links in empty lobbies; fixes for multiple sub-8-player lobbies.
  - Mar 2025: minigames for 1–5 players; minigames spawn only when a region has fewer than 6 queued.
  - Nov 2025: automatic region expansion when the home region is empty; "dynamic tiers" so the active-player count sets the number of tiers.
  - Feb 2026: new-player indicators ("Please be friendly to newcomers!").
  - Source: [TagPro release notes](https://tagpro.koalabeast.com/releasenotes)
- Status checker: the official homepage returned HTTP 200 on 29 Oct, 2 Nov and 7 Nov 2026 (uptime check only). — [still-online status page](https://still-online.vercel.app/games/tagpro)
- Leagues (official competitive page, Dec 2026):
  - MLTP is "the premier competitive TagPro league in North America", with Minors and Novice sub-leagues; seasons run 7 weeks plus up to 3 weeks of playoffs, and all signups are drafted.
  - Other NA play: Neutral Flag TagPro League, nightly tournaments and buy-in tournaments.
  - Europe: ELTP (majors/minors) plus Super League, Token Tournament and OTI.
  - Oceania: OLTP on the Sydney server, running CTF and EggBall leagues.
  - Source: [TagPro competitive](https://tagpro.koalabeast.com/competitive)
- MLTP history: an early Giant Bomb entry describes a draft creating the first 4 teams, with 5 teams by season 2. The r/MinorLTP wiki says a minor league was added in MLTP season 3, a developmental tier in season 4, and the Majors → Minors → Novice structure in season 5. The NALTP rulebook on GitHub covers Season 34; Season 35 signups were posted in late 2024 and an NLTP Season 36 is mentioned. — [Giant Bomb](https://giantbomb.com/tagpro/3030-43507/); [r/MinorLTP wiki mirror](https://axebps-redlib.hf.space/r/MinorLTP/wiki/index); [NALTP Rules (GitHub)](https://github.com/NALTP/Rules); [r/MLTP mirror](https://redlib.hackliberty.org/r/MLTP) (snippets)
- Wikipedia's infobox lists the status as "online". — [Wikipedia](https://en.wikipedia.org/wiki/TagPro)
- The official TagPro Discord exists (invite on the homepage); TikTok (@tagpro.gg) and Twitter (@play_tagpro) are linked. — [TagPro homepage](https://tagpro.koalabeast.com/); [Discord listing](https://discord.com/servers/tagpro-275851562172153856)

### Inferences
- Concurrency in Dec 2026 is roughly a third of the Jul 2020 snapshot. Both are single snapshots at unknown times of day, so the trend is indicative only. The late-2013 to 2015 peak was probably far higher, but I found no number.
- Likely reasons for the long decline, inferred rather than sourced: original development effectively froze around 2015 while TagPro Next was pursued and then stalled; the game stayed browser-only with no Steam presence and no mobile app until 2024; and a skill gap formed between veterans (accounts 10+ years old are common enough to need a "Fossil" flair) and newcomers.
- Likely reasons it persists: a very strong competitive and league culture (MLTP reached Season 30+), cosmetic status systems, community ownership of development since 2020, and very low running costs met by donations.
- No revival or new owner has been announced. The 2025–2026 "revival" is internal: ranked, seasons, shop and Friends features from the volunteer team.

### Gaps
- No longitudinal player-count data (e.g. monthly averages) was found. TagPro Analytics may hold match counts per month since 2015, but they were not extracted.
- Current MLTP season number (Dec 2026) and ELTP/OLTP season counts were not confirmed.
- No r/TagPro subscriber count for 2026.

## 7. Spiritual successors and clones

### Takeaway
I found no clearly identified spiritual successor or notable commercial clone of TagPro. The only "successor" on record is Koalabeast's own unreleased rewrite, TagPro Next (announced about 2015). Aggregator "games like TagPro" lists point to unrelated .io games.

### Cited Findings
- TagPro Next was the planned official successor: a full rewrite targeting Steam, browser, Facebook and Kongregate. There is no evidence it shipped. — [Koalabeast blog: The Next TagPro](http://blog.koalabeast.com/the-next-tagpro/); [Koalabeast blog page 3](http://blog.koalabeast.com/page/3/) (snippets)
- The "51 Games Like TagPro" aggregator suggests titles such as Mitos.io and Goons.io, which are not ball-physics CTF games. — [moregameslike.com](https://www.moregameslike.com/tagpro/) (snippet)
- The status-tracker site groups TagPro with Agar.io, Brutal.io, Copter.io and Diep.io as similar browser games. — [still-online status page](https://still-online.vercel.app/games/tagpro)
- The community extends the game through userscripts (Greasy Fork "TagPro Userscript Library", "TagPro ModFather"), texture packs and the community-maintained "tagpro-addons" client modifications. Userscripts also match the alternate domains jukejuice.com and newcompte.fr. — [Greasy Fork: TagPro Userscript Library](https://greasyfork.org/scripts/371240-tagpro-userscript-library); [GitHub bash-tp](https://www.github.com/bash-tp) (snippets)

### Inferences
- The lack of a successor suggests an open niche: a polished, original top-down ball-physics team game.

### Gaps
- I could not search Reddit, where community discussions of TagPro-likes and fan remakes would be. Small itch.io or Steam projects inspired by TagPro may exist but none were found.
