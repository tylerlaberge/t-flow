/** Every step that the app's features use, loaded before each of them: the shared ones, then its own. */
import '@t-flow/testing/features/steps/index';

import.meta.glob('./**/*.steps.ts', { eager: true });
