import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.unit.ts', 'test/**/*.integration.ts'],
    passWithNoTests: true,
  },
});
