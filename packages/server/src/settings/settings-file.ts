import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { ZodIssues } from '../errors/zod-issues.js';
import type { TFlowFolder } from '../server/t-flow-folder.js';
import type { Settings } from './settings.js';

const SettingsSchema = z
  .strictObject({
    agents: z
      .strictObject({
        runtime: z
          .enum(['claude', 'puppet'], { error: 'must be claude or puppet' })
          .default('claude'),
        limit: z
          .int({ error: 'must be a whole number of agents, 1 or more' })
          .min(1, 'must be a whole number of agents, 1 or more')
          .default(4),
        model: z.string().min(1).nullable().default(null),
        permissions: z
          .enum(['auto', 'accept-edits', 'ask', 'bypass'], {
            error: 'must be auto, accept-edits, ask or bypass',
          })
          .default('auto'),
      })
      .prefault({}),
    worktrees: z.strictObject({ directory: z.string().min(1).optional() }).prefault({}),
  })
  .prefault({});

/** `.t-flow/settings.yaml`: how many agents run, what runs as one, and where worktrees go. */
export class SettingsFile {
  constructor(
    private readonly folder: TFlowFolder,
    private readonly repositoryRoot: string,
  ) {}

  /** The settings in force: the file's, and the default for whatever it leaves out. */
  async read(): Promise<Settings> {
    const written = this.parsed(await this.text());
    return {
      agents: written.agents,
      worktrees: {
        directory: resolve(
          this.repositoryRoot,
          written.worktrees.directory ?? this.folder.worktrees,
        ),
      },
    };
  }

  /** The settings as lines a developer can read: `agents.limit: 4`. */
  describe(settings: Settings): string[] {
    return [
      `agents.runtime: ${settings.agents.runtime}`,
      `agents.limit: ${settings.agents.limit}`,
      `agents.model: ${settings.agents.model ?? "Claude Code's default"}`,
      `agents.permissions: ${settings.agents.permissions}`,
      `worktrees.directory: ${settings.worktrees.directory}`,
    ];
  }

  private get name(): string {
    return this.folder.named('settings.yaml');
  }

  /** The file's text, or nothing when there is no file: every setting has a default. */
  private async text(): Promise<string> {
    try {
      return await readFile(this.folder.settingsFile, 'utf8');
    } catch {
      return '';
    }
  }

  private parsed(text: string): z.output<typeof SettingsSchema> {
    const result = SettingsSchema.safeParse(this.document(text) ?? undefined);
    if (result.success) return result.data;
    const problems = new ZodIssues(result.error).lines.map((line) => `  ${line}`);
    throw new CannotStart([`${this.name} is not valid:`, ...problems].join('\n'));
  }

  private document(text: string): unknown {
    try {
      return parse(text);
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      throw new CannotStart(`${this.name} is not valid YAML: ${why}`);
    }
  }
}
