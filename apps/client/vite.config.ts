import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    // In dev, the page comes from Vite and the game server runs separately on 8080.
    proxy: { '/ws': { target: 'ws://localhost:8080', ws: true } },
  },
  build: {
    target: 'es2022',
    rolldownOptions: {
      // index: what players open. render: what the server's own browser opens.
      // lab.html and trailer.html are development pages and stay out of the build.
      input: ['index.html', 'render.html'],
    },
  },
});
