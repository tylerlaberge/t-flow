/** Every step that the server's features use, loaded before each of them: the shared ones, then its own. */
import '@t-flow/testing/features/steps/index';
import { vi } from 'vitest';

import.meta.glob('./**/*.steps.ts', { eager: true });

// Nothing that a step runs by itself starts the real Claude Code: it gets the one that a scenario plays. A
// server that a scenario starts is another process, and says by itself which agents it runs. This has to be here,
// where Vitest puts it before every import, those of the steps included.
vi.mock('@anthropic-ai/claude-agent-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@anthropic-ai/claude-agent-sdk')>()),
  query: (await import('../fakes/claude-code.js')).query,
}));
