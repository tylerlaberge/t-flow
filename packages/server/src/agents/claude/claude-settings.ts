import { resolveSettings } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';

const Named = z.object({ model: z.string().min(1).optional() });

/** What the developer's own Claude Code settings say of the model, for every agent alike. */
export class ClaudeSettings {
  constructor(private readonly environment: NodeJS.ProcessEnv) {}

  /**
   * The model Claude Code is set to use in this folder, as it is written there and in the
   * developer's own settings. `null`: none is named. The settings a repository keeps out of git are left aside: an agent's worktree does not have them.
   */
  async model(directory: string): Promise<string | null> {
    if (this.environment.ANTHROPIC_MODEL) return this.environment.ANTHROPIC_MODEL;
    const { effective } = await resolveSettings({
      cwd: directory,
      settingSources: ['user', 'project'],
    });
    return Named.parse(effective).model ?? null;
  }
}
