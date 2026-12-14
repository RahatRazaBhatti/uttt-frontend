import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const single = !!process.env.SINGLE;
  // Where the backend runs during development. Requests to /api are forwarded there,
  // so the browser sees one address and no CORS is needed.
  const api = env.API_PROXY_TARGET || 'http://localhost:8787';
  return {
    plugins: [react(), ...(single ? [viteSingleFile()] : [])],
    build: { assetsInlineLimit: single ? 100000000 : 4096 },
    server: { port: 5173, proxy: { '/api': api } },
    preview: { port: 4173, proxy: { '/api': api } },
  };
});
