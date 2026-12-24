# One container runs the game, draws it and streams it to players, all on $PORT.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY packages ./packages
COPY apps ./apps
RUN npm ci && npm run build && npm prune --omit=dev

FROM node:24-slim
# Chromium draws the game. Mesa lets it use a graphics card passed in as /dev/dri, and
# draws on the CPU when there is none. tini cleans up after Chromium's helper processes.
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium libegl1 libgles2 libgl1-mesa-dri tini \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app ./
ENV NODE_ENV=production PORT=8080 CHROMIUM_PATH=/usr/bin/chromium
EXPOSE 8080
USER node
# Healthy once the renderer is up, not just the web server.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/healthz`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
ENTRYPOINT ["tini", "--"]
CMD ["node", "apps/server/src/main.ts"]
