/** Every step that the server's features use, loaded before each of them: the shared ones, then its own. */
import '@t-flow/testing/features/steps/index';
import { vi } from 'vitest';

import.meta.glob('./**/*.steps.ts', { eager: true });

// No feature starts the real Claude Code: whatever would, gets the one that a scenario plays. This has to be
// here, where Vitest puts it before every import, those of the steps included.
vi.mock('@anthropic-ai/claude-agent-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@anthropic-ai/claude-agent-sdk')>()),
  query: (await import('../fakes/claude-code.js')).query,
}));
