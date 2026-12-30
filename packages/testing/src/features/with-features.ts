import { quickpickle } from 'quickpickle';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

// The server and the app import this package without naming it as a dependency. Named there, the first
// run of the plugin would install it, and Playwright and QuickPickle with it, for whoever uses T-Flow.

interface Patience {
  /** How long a step may take, in milliseconds. */
  step: number;
  scenario: number;
}

/** Most of it is for a server that starts on a busy machine. */
const AS_USUAL: Patience = { step: 25_000, scenario: 30_000 };

/** A real agent takes minutes over a step of its own. */
const OF_A_REAL_AGENT: Patience = { step: 300_000, scenario: 600_000 };

/** The features that run a real agent. Each spends some of the Claude plan of whoever runs it. */
const LIVE = '__features__/**/*.live.feature';

/** A tag that no scenario has. */
const NONE = '@-';

const OF_EVERY_FEATURE = {
  // Vitest keeps what a feature was made into, and takes it again while the feature is the same. What is said
  // here is in that too, so a longer time for a step would come to no feature that was run before.
  fsModuleCache: false,
  // As long as Playwright's own `expect` waits.
  expect: { poll: { timeout: 5_000 } },
};

/** Every feature is told in the same steps, those of a real agent too. */
function gherkin({ step }: Patience) {
  return quickpickle({
    stepTimeout: step,
    // No tag may keep a scenario from being run, or have it pass because it fails.
    skipTags: [NONE],
    todoTags: [NONE, NONE],
    failTags: [NONE, NONE, NONE],
    softFailTags: [NONE, NONE],
  });
}

const STEPS = ['./__features__/steps/index.ts'];

/**
 * How a package runs its tests as `config` says, and beside them the features of its `__features__`.
 * They are projects of Vitest: `tests` and `features`, so that a test never loads a step, and `live`, which is
 * there only where the environment has `T_FLOW_LIVE=1`.
 *
 * `__features__/steps/index.ts` is loaded before each feature: it sets the world, and imports every step.
 */
export function withFeatures({ test, ...config }: ViteUserConfig): ViteUserConfig {
  const live = {
    ...config,
    plugins: [gherkin(OF_A_REAL_AGENT)],
    test: {
      ...OF_EVERY_FEATURE,
      name: 'live',
      include: [LIVE],
      setupFiles: STEPS,
      testTimeout: OF_A_REAL_AGENT.scenario,
      // Two at once: more would come to a limit of the plan sooner.
      maxWorkers: 2,
    },
  };
  return defineConfig({
    test: {
      projects: [
        { ...config, test: { ...test, name: 'tests' } },
        {
          ...config,
          plugins: [gherkin(AS_USUAL)],
          test: {
            ...OF_EVERY_FEATURE,
            name: 'features',
            include: ['__features__/**/*.feature'],
            exclude: [LIVE],
            setupFiles: STEPS,
            testTimeout: AS_USUAL.scenario,
            // Each scenario may run a server and a browser beside the worker that it is in.
            maxWorkers: '50%',
          },
        },
        ...(process.env.T_FLOW_LIVE === '1' ? [live] : []),
      ],
    },
  });
}
