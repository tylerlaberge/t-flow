import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // As in vite.config.ts: the contract is read from its source.
    alias: {
      '@t-flow/contract': fileURLToPath(new URL('../contract/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['test/**/*.unit.ts'],
    environment: 'node',
  },
});
