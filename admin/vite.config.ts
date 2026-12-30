import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { securityHeaders } from './headers.ts';

export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, import.meta.dirname);
  return {
    plugins: [react()],
    preview: { headers: VITE_API_URL ? securityHeaders(VITE_API_URL) : {} },
    test: {
      projects: [
        {
          test: {
            name: 'node',
            include: ['src/**/*.test.ts'],
            exclude: ['src/**/*.browser.test.ts'],
          },
        },
        {
          test: {
            name: 'browser',
            include: ['src/**/*.browser.test.ts'],
            browser: {
              enabled: true,
              headless: true,
              screenshotFailures: false,
              provider: playwright({ launchOptions: { channel: 'chrome' } }),
              instances: [{ browser: 'chromium' }],
            },
          },
        },
      ],
    },
  };
});
