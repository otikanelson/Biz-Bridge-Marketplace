import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 120000, // the first run downloads a MongoDB binary for mongodb-memory-server
    fileParallelism: false,
  },
});
