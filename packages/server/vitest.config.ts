import { withFeatures } from '@t-flow/testing/features/with-features';

export default withFeatures({
  test: {
    include: ['test/**/*.unit.ts', 'test/**/*.integration.ts'],
    passWithNoTests: true,
  },
});
