import { quickpickle } from 'quickpickle';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

// The server and the app import this package without naming it as a dependency. Named there, the first
// run of the plugin would install it, and Playwright and QuickPickle with it, for whoever uses T-Flow.

/** How long a step may take: most of it is for a server that starts on a busy machine. */
const STEP_MS = 25_000;
const SCENARIO_MS = 30_000;

/** A tag that no scenario has. */
const NONE = '@-';

/**
 * How a package runs its tests as `config` says, and beside them the features of its `__features__`.
 * They are two projects of Vitest, `tests` and `features`, so that a test never loads a step.
 *
 * `__features__/steps/index.ts` is loaded before each feature: it sets the world, and imports every step.
 */
export function withFeatures({ test, ...config }: ViteUserConfig): ViteUserConfig {
  return defineConfig({
    test: {
      projects: [
        { ...config, test: { ...test, name: 'tests' } },
        {
          ...config,
          plugins: [
            quickpickle({
              stepTimeout: STEP_MS,
              // No tag may keep a scenario from being run, or have it pass because it fails.
              skipTags: [NONE],
              todoTags: [NONE, NONE],
              failTags: [NONE, NONE, NONE],
              softFailTags: [NONE, NONE],
            }),
          ],
          test: {
            name: 'features',
            include: ['__features__/**/*.feature'],
            setupFiles: ['./__features__/steps/index.ts'],
            testTimeout: SCENARIO_MS,
            // Each scenario may run a server and a browser beside the worker that it is in.
            maxWorkers: '50%',
          },
        },
      ],
    },
  });
}
