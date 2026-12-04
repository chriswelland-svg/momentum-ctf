# Momentum CTF (working title)

A browser-first, 3D-rendered team capture-the-flag game with momentum-ball movement.
Plan: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · Research: [reports/TagPro feel and design reference.md](reports/TagPro%20feel%20and%20design%20reference.md)

You need [Node.js](https://nodejs.org) 22.18 or newer. First time only: `npm install`.

## Play

### Multiplayer on your own computer (the normal way)

```powershell
npm run build
npm start
```

Open **http://localhost:8080**. Every browser window that opens it joins the same game, and teams balance automatically. Open two windows to try it yourself.

### With friends on the same Wi-Fi

Run `npm start` as above. The server prints a line like `Same network? Friends can join at: http://192.168.1.213:8080`; send them that link. The first time, Windows may ask whether Node.js can use the network: allow it on **private** networks.

### With friends anywhere (quick, while your PC is on)

Use a tunnel, which gives your local server a temporary public `https://` link. For example, with Cloudflare's free `cloudflared`:

```powershell
cloudflared tunnel --url http://localhost:8080
```

Share the `https://….trycloudflare.com` link it prints. It works only while your PC and `npm start` are running, and anyone with the link can join.

### Always online (hosting)

The repo includes a `Dockerfile`: one container serves the game page and runs the multiplayer server on `$PORT` (WebSockets on `/ws`). Any host that runs Docker containers with WebSockets works, for example Render ("New → Web Service", connect this GitHub repo, it detects the Dockerfile), Fly.io (`fly launch`) or Railway. Pick a region close to your players; ping matters more than server size. `GET /healthz` reports the player count.

### Practice offline

`npm run dev` starts the **Feel Lab** at http://localhost:5173: single player, practice balls, and a live tuning panel for the movement feel.

### Multiplayer while developing (hot reload)

Two terminals: `npm run dev:server` (game server on 8080, restarts on changes) and `npm run dev` (page on 5173). Then open **http://localhost:5173/?online**.

### URL options

| Option | Effect |
|---|---|
| `?online` / `?offline` | force multiplayer or practice mode |
| `?name=Chris` | your player name (remembered) |
| `?server=wss://host/ws` | connect to a different game server |
| `?view=overhead`, `?cam=ortho` | start in the overhead view / orthographic camera |
| `?webgl` | force the WebGL2 renderer |

**Lag simulator:** to test the netcode on a bad connection, start the server with `$env:LAG_MS=60; $env:JITTER_MS=20; npm start` (PowerShell). The HUD's online section shows ping, snapshots per second, unacknowledged inputs and corrections.

## Controls

| Key | Action |
|---|---|
| Arrows / WASD | move (the only gameplay input) |
| R | respawn (practice: reset to spawn) |
| V | view: close third person (default) ↔ wide overhead |
| C | overhead projection: perspective ↔ orthographic |
| H | hide/show the HUD and panel |
| B / G / I | practice only: reset practice balls / toggle Grip / tick interpolation |

## Other tools

```powershell
npm run check      # typecheck + all tests (feel conformance, protocol, multiplayer server)
```

**Trailer:** with `npm run dev` running, open http://localhost:5173/trailer.html. It renders the scripted 38 s trailer frame by frame through the real sim and renderer, encodes an H.264 MP4 in the browser, and shows a download link (add `?bitrate=1800000` for an email-sized file under 10 MB).

## Layout

```
packages/sim       pure TypeScript simulation: feel.ts (the spec), map parsing, Planck walls, Sim.step()
packages/maps      original maps (Feel Lab so far)
packages/protocol  wire format: binary inputs/snapshots, JSON control messages
apps/client        Three.js (WebGPU → WebGL2 fallback) renderer, input, camera rig, HUD, prediction
apps/server        Node game server: authoritative 60 Hz room, WebSocket /ws, serves the built client
```

## How multiplayer works (v1)

- **Server-authoritative:** the server runs the same sim at 60 Hz. Clients send only their keys (6 bytes a tick); the server sends snapshots 20 times a second (28 bytes per ball, about 3–4 KB/s).
- **Prediction:** your ball moves the instant you press a key. Other balls are predicted from the keys the server says they're holding, so bumps happen where you see them.
- **Reconciliation:** each snapshot rewinds the world to the server's state and replays your unconfirmed inputs; any difference is eased out over 0.1 s instead of snapping.
- **Measured:** zero corrections on a local link. With a simulated 150 ms round trip plus jitter, about 2 corrections a second averaging 0.03 tiles, too small to see.
- **Limits for now:** one shared room (up to 16 players) on the Feel Lab map; no flags, tagging or scoring yet (Phase 2); no name labels over balls. If a player's tab freezes, the server releases their keys after half a second.

## Status

| Phase | Status |
|---|---|
| 1. Feel prototype | ✅ built: 18 feel conformance checks pass; feel review with players still to do |
| 3. Netcode (v1) | ✅ playable: prediction, reconciliation, smoothing, lag simulator, server tests |
| 2. Rules (flags, tags, captures) | next |
