# Momentum CTF (working title)

A browser-first, 3D-rendered team capture-the-flag game with momentum-ball movement.
Plan: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · Research: [reports/TagPro feel and design reference.md](reports/TagPro%20feel%20and%20design%20reference.md)

You need [Node.js](https://nodejs.org) 22.18 or newer. First time only: `npm install`.

## The game

Roll into things, build up speed, don't get caught. You play alone with and against computer players, or with friends, who take over from them.

| Mode | Goal |
|---|---|
| **Capture the Flag** | Steal their flag and bring it to yours. No scoring while yours is gone. First to 3. |
| **Center Flag** | One flag in the middle. Carry it into the opposing base. First to 3. |
| **Keep Away** | Hold the flag to score a point a second. First to 60. |
| **Survival** | You have the flag and are hunted. Another hunter joins every 10 seconds. Your best time is remembered. |
| **Practice** | No opponents, no clock. |

- Touch someone carrying a flag to pop them: the flag goes home and they are back in 3 seconds. Spikes pop anyone.
- Boost pads fling you the way you're already going. Tiles in your colour make you faster, unless you carry a flag.
- **Computer players** come in easy, normal and hard. The setting is for your opponents; if all the people are on one side, their computer teammates play at normal. They press the same keys you do and get no extra speed.
- Whoever has been here longest chooses the game (**M**). Everyone connected plays in the same match.

## How it runs

**The server does all the work.** It simulates the game, draws every player's 3D view and streams it to them as video. The browser only sends key presses and shows the video, so any laptop or tablet with a keyboard can play. The machine you host on does need some muscle; see [What the server needs](#what-the-server-needs).

## Host it with Portainer

1. In Portainer open your environment, then **Stacks → Add stack**. Name it `momentum-ctf`.
2. Under **Build method** choose **Repository** and fill in:
   - **Repository URL:** `https://github.com/chriswelland-svg/momentum-ctf`
   - **Repository reference:** the branch to run, for example `refs/heads/main`
   - **Compose path:** `docker-compose.yml`
3. Press **Deploy the stack**. The first time takes several minutes while it builds the image.
4. When the container shows **healthy**, open `http://<your server's address>:8080`. Everyone who opens it joins the same game.

To update later, open the stack and use **Pull and redeploy** (turn on rebuilding the image if Portainer offers it). Players reconnect by themselves.

This needs a Docker Standalone environment, because Docker Swarm can't build images from a repository. Without Portainer, `docker compose up -d --build` in this folder does the same.

### Settings

Set these under **Environment variables** on the stack page. All are optional.

| Variable | Default | Meaning |
|---|---|---|
| `HOST_PORT` | `8080` | port to open on your server |
| `RENDER_WIDTH`, `RENDER_HEIGHT` | automatic | largest picture size: `1920`, `1080` with a graphics card, `1280`, `720` without |
| `RENDER_FPS` | automatic | pictures per second: `60` with a graphics card, `30` without |
| `RENDER_QUALITY` | `auto` | `high` (smooth edges, shiny materials), `low`, or `auto`: high with a graphics card, low without |
| `VIDEO_KBPS` | automatic | video bandwidth per player on https and localhost: `4000` for 720p at 30 fps, about `12000` for 1080p at 60 |

### Use a graphics card (Intel or AMD)

On TrueNAS, or if the stack won't deploy with the card, see the step-by-step guide: [Using an AMD graphics card in Docker on TrueNAS](docs/truenas-amd-gpu.md). `scripts/gpu-check.sh` finds the values below for an AMD card.

1. On the server run `stat -c %g /dev/dri/renderD128` and note the number.
2. On the stack page add `docker-compose.gpu.yml` under **Additional paths**, and set the environment variable `RENDER_GID` to that number.
3. If the server has more than one graphics device (`renderD128` and `renderD129`), also set `RENDER_DEVICE` to the one to use, for example `/dev/dri/renderD129`, and use its number in step 1. `ls -l /dev/dri/by-path` shows which is which: match the address to `lspci`.
4. After deploying, join the game: the HUD's `drawn by` line names the card, and says how long drawing and compressing each picture take. `llvmpipe` means it is still using the CPU.

### What the server needs

Drawing happens once per player, so players add up. A graphics card should carry many more players than the numbers below, though that hasn't been measured yet. Measured on a 4-core cloud machine **without** a graphics card, at the default 1280 × 720 and 30 fps (figures vary with the machine):

| Players | Picture | Frame rate | Key press to picture (local) |
|---|---|---|---|
| 1 | 1280 × 720 | 30 fps | about 80 ms |
| 2 | 960 × 540 | 30 fps | about 50 ms |
| 4 | 640 × 360 | 30 fps | about 90 ms |
| 8 | 640 × 360 | 16 fps | about 200 ms |

When the server can't keep up it lowers the picture size step by step, down to half, to keep the motion smooth, and tries larger sizes again later. With a graphics card the processor is usually the limit, because it compresses every player's pictures: a 1080p picture took it 15–18 ms as JPEG and about 50 ms as vp8 on the machine above. So on a home network the plain `http://` address, which uses JPEG, gives the sharpest picture at 60 fps. The HUD shows the current size and frame rate.

### Playing over the internet

Put the game behind https with your usual reverse proxy (Nginx Proxy Manager, Traefik, Caddy) and turn on WebSocket support for it. Besides being safer, https matters for bandwidth: browsers only allow real video decoding (vp8) on https or localhost pages. A plain `http://` address gets a series of JPEG pictures instead, around 50 Mbit/s per player at 1080p and 60 fps, which is fine on a wired home network or good Wi-Fi but heavy over the internet. There is no login: anyone with the address can join, up to 16 players.

## Run it without Docker

You need [Node.js](https://nodejs.org) 22.18 or newer and Chrome, Edge or Chromium on the computer that hosts. First time only: `npm install`.

```powershell
npm run build
npm start
```

Open **http://localhost:8080**. Every browser window that opens it joins the same game, and teams balance automatically. The server also prints the address for friends on the same Wi-Fi. The first time, Windows may ask whether Node.js can use the network: allow it on **private** networks.

### With friends anywhere (quick, while your PC is on)

Use a tunnel, which gives your local server a temporary public `https://` link. For example, with Cloudflare's free `cloudflared`:

```powershell
cloudflared tunnel --url http://localhost:8080
```

Share the `https://….trycloudflare.com` link it prints. It works only while your PC and `npm start` are running, and anyone with the link can join.

## Develop

- **Feel Lab:** `npm run dev`, then http://localhost:5173/lab.html. Single player, practice balls and a live tuning panel for the movement feel. This page draws in your own browser and isn't part of the hosted game.
- **Game page with hot reload:** `npm run build` once (the server draws with the built `render.html`), then `npm run dev:server` and `npm run dev` in two terminals, and open http://localhost:5173. Rebuild after changing anything the server draws.
- **Netcode:** choose Practice on the game page first, then http://localhost:5173/lab.html?online joins the server but simulates and draws locally, with prediction. To test it on a bad connection start the server with `$env:LAG_MS=60; $env:JITTER_MS=20; npm start` (PowerShell).

| Page option | Effect |
|---|---|
| `?name=Alex` | your player name (remembered) |
| `?view=overhead`, `?cam=ortho` | start in the overhead view / orthographic camera |
| `?server=wss://host/ws` | connect to a different game server |
| `?video=jpeg` | use JPEG pictures even where vp8 works |
| `?webgl` (Feel Lab) | force the WebGL2 renderer |

The server also reads `PORT`, `CHROMIUM_PATH` and `CHROMIUM_FLAGS`; see `apps/server/src/main.ts`. `GET /healthz` answers 200 when the game is running and being drawn.

## Controls

| Key | Action |
|---|---|
| Arrows / WASD | move (the only gameplay input) |
| M | menu: mode, difficulty and team size (1–5 and Enter work too) |
| N | sound on/off |
| R | respawn, giving up the flag (not in Survival) |
| V | view: close third person (default) ↔ wide overhead |
| C | overhead projection: perspective ↔ orthographic |
| H | hide/show the technical and help panels |
| B / G / I | Feel Lab practice only: reset practice balls / toggle Grip / tick interpolation |

## Other tools

```powershell
npm run check      # typecheck + all tests (feel conformance, protocol, server, rendering)
```

**Trailer:** with `npm run dev` running, open http://localhost:5173/trailer.html. It renders the scripted 38 s trailer frame by frame through the real sim and renderer, encodes an H.264 MP4 in the browser, and shows a download link (add `?bitrate=1800000` for an email-sized file under 10 MB).

## Layout

```
packages/sim       pure TypeScript simulation: feel.ts (the spec), map parsing, Planck walls, Sim.step()
packages/game      match rules, modes and computer players (match.ts, modes.ts, bot.ts, nav.ts)
packages/maps      original maps: Crossfire, Pit and the Feel Lab
packages/protocol  wire format: binary inputs/snapshots, JSON control messages
apps/client        play.ts: the game page (keys out, video in) · render.ts: the 3D renderer the server runs
                   main.ts: the Feel Lab development page
apps/server        Node game server: authoritative 60 Hz room, runs the renderer, streams video on WebSocket /ws
```

## How it works

- **Server-authoritative:** the server runs the simulation at 60 Hz. Browsers send only their keys.
- **Server-rendered:** the server starts one headless Chromium with `render.html`. It gets the game state every tick, keeps one shared 3D scene (one shadow pass for everyone) and draws it once per player from their camera. Only that browser may attach, from the same machine and with a one-time token.
- **Streaming:** each picture is compressed (vp8, or JPEG where the browser can't decode video) and sent over the same WebSocket as the keys, so one port is enough. On a slow link the server skips pictures rather than letting the delay build up.
- **Latency:** a key press shows up after one round trip plus drawing and compressing. With nothing predicted in the browser, play feels as far away as the server is, so host close to your players. The HUD shows the total as `key→picture`.
- **Recovery:** if the renderer crashes or stalls, the server restarts it and the video resumes. If the server restarts, pages reconnect.
- **Limits for now:** one shared match (up to 16 people); no powerups, bombs, gates or portals yet; no name labels over balls; keyboard only.

## Status

| Phase | Status |
|---|---|
| 1. Feel prototype | ✅ built: 18 feel conformance checks pass; feel review with players still to do |
| 3. Netcode (v1) | ✅ playable: server-side rendering and video streaming, one-container hosting |
| 2. Rules and modes | ✅ playable: flags, pops, respawns, overtime, five modes, computer players; powerups, bombs, gates and portals still to do |
