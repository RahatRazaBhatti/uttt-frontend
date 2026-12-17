import { defineConfig } from '@playwright/test';

// The backend (Group 8) must already be running on API_PROXY_TARGET (default http://localhost:8787).
// This config builds our app and serves it with vite preview, which forwards /api to the backend.
export default defineConfig({
  testDir: 'e2e', timeout: 120000, workers: 1, use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'npm run build && npm run preview -- --strictPort', url: 'http://localhost:4173/api/v1/health', reuseExistingServer: true, timeout: 120000 },
});
