import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { securityHeaders } from './headers.ts';

export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, import.meta.dirname);
  return {
    plugins: [react()],
    preview: { headers: VITE_API_URL ? securityHeaders(VITE_API_URL) : {} },
    test: { include: ['src/**/*.test.ts'] },
  };
});
