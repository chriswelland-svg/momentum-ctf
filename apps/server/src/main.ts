/**
 * Game server: serves the built client and runs the multiplayer room.
 *   PORT=8080            port for both the page and the WebSocket (/ws)
 *   LAG_MS / JITTER_MS   lag simulator for testing netcode (dev only)
 */
import { networkInterfaces } from 'node:os';
import { DEFAULT_STATIC_ROOT, startServer } from './server.ts';

const port = Number(process.env.PORT ?? 8080);
const server = await startServer({
  port,
  staticRoot: DEFAULT_STATIC_ROOT,
  lagMs: Number(process.env.LAG_MS ?? 0),
  jitterMs: Number(process.env.JITTER_MS ?? 0),
});

const lan = Object.values(networkInterfaces())
  .flat()
  .filter((a) => a && a.family === 'IPv4' && !a.internal)
  .map((a) => `http://${a!.address}:${server.port}`);
console.log(`Momentum CTF server on http://localhost:${server.port}`);
if (lan.length) console.log(`Same network? Friends can join at: ${lan.join('  ')}`);
if (process.env.LAG_MS || process.env.JITTER_MS) {
  console.log(`Lag simulator on: ${process.env.LAG_MS ?? 0} ms ± ${process.env.JITTER_MS ?? 0} ms each way`);
}

const shutdown = async () => {
  await server.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
