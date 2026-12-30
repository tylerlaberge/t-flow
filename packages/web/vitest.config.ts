import { fileURLToPath } from 'node:url';
import { withFeatures } from '@t-flow/testing/features/with-features';

export default withFeatures({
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
