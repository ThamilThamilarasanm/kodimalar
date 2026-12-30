import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['db-tests/**/*.test.ts'],
    // All tests share one database, and some lock the catalog.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
