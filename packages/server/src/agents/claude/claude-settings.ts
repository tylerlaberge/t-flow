import { resolveSettings } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';

const Named = z.object({ model: z.string().min(1).optional() });

/** What the developer's own Claude Code settings say of the model, for every agent alike. */
export class ClaudeSettings {
  constructor(
    /** The repository's folder. */
    private readonly directory: string,
    private readonly environment: NodeJS.ProcessEnv,
  ) {}

  /**
   * The model Claude Code is set to use, as it is written there. `null`: none is named. The
   * settings a repository keeps out of git are left aside: an agent's worktree does not have them.
   */
  async model(): Promise<string | null> {
    if (this.environment.ANTHROPIC_MODEL) return this.environment.ANTHROPIC_MODEL;
    const { effective } = await resolveSettings({
      cwd: this.directory,
      settingSources: ['user', 'project'],
    });
    return Named.parse(effective).model ?? null;
  }
}
