import { defineConfig } from '@playwright/test';

// Uses the built page with its real security headers, and the local Supabase only.
export default defineConfig({
  testDir: 'e2e',
  workers: 1, // the tests share one database
  timeout: 60_000,
  use: {
    channel: 'chrome', // already installed on GitHub's machines
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 360, height: 740 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    timeout: 60_000,
  },
});
