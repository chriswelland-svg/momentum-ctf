/**
 * Game server: runs the multiplayer room, draws every player's view and streams it to them.
 *   PORT=8080            port for the page, the game and the video
 *   RENDER_WIDTH / RENDER_HEIGHT / RENDER_FPS   largest picture and rate (1280 x 720, 30)
 *   RENDER_QUALITY       auto | high | low; auto picks low when there is no graphics card
 *   VIDEO_KBPS           video bandwidth per player (4000)
 *   CHROMIUM_PATH        browser to draw with, if not found automatically
 *   CHROMIUM_FLAGS       extra switches for it, separated by spaces
 *   RENDER=off           no renderer; only for Feel Lab development
 *   LAG_MS / JITTER_MS   lag simulator for testing netcode (dev only)
 */
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { DEFAULT_RENDERER, type RendererOptions } from './renderer.ts';
import { DEFAULT_STATIC_ROOT, startServer } from './server.ts';

const env = process.env;

function number(name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    console.error(`${name}=${raw} is not a whole number from ${min} to ${max}; using ${fallback}.`);
    return fallback;
  }
  return n;
}

function choice<T extends string>(name: string, options: readonly T[], fallback: T): T {
  const raw = env[name];
  if (!raw) return fallback;
  if ((options as readonly string[]).includes(raw)) return raw as T;
  console.error(`${name}=${raw} is not one of ${options.join(', ')}; using ${fallback}.`);
  return fallback;
}

// Video needs even dimensions.
const even = (n: number) => n - (n % 2);
const renderer: RendererOptions = {
  chromium: env.CHROMIUM_PATH || undefined,
  flags: env.CHROMIUM_FLAGS?.split(' ').filter(Boolean) ?? [],
  quality: choice('RENDER_QUALITY', ['auto', 'high', 'low'], DEFAULT_RENDERER.quality),
  width: even(number('RENDER_WIDTH', DEFAULT_RENDERER.width, 320, 1920)),
  height: even(number('RENDER_HEIGHT', DEFAULT_RENDERER.height, 180, 1080)),
  fps: number('RENDER_FPS', DEFAULT_RENDERER.fps, 5, 60),
  bitrate: number('VIDEO_KBPS', DEFAULT_RENDERER.bitrate / 1000, 200, 50_000) * 1000,
};

const server = await startServer({
  port: number('PORT', 8080, 0, 65535),
  staticRoot: DEFAULT_STATIC_ROOT,
  lagMs: Number(env.LAG_MS ?? 0),
  jitterMs: Number(env.JITTER_MS ?? 0),
  renderer: env.RENDER === 'off' ? undefined : renderer,
});

const lan = Object.values(networkInterfaces())
  .flat()
  .filter((a) => a && a.family === 'IPv4' && !a.internal)
  .map((a) => `http://${a!.address}:${server.port}`);
console.log(`Momentum CTF server on http://localhost:${server.port}`);
// Inside a container these are Docker's private addresses, no use to anyone outside.
if (lan.length && !existsSync('/.dockerenv')) console.log(`Same network? Friends can join at: ${lan.join('  ')}`);
if (env.LAG_MS || env.JITTER_MS) {
  console.log(`Lag simulator on: ${env.LAG_MS ?? 0} ms ± ${env.JITTER_MS ?? 0} ms each way`);
}

const shutdown = async () => {
  await server.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
