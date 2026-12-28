import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { ZodIssues } from '../errors/zod-issues.js';
import type { TFlowFolder } from '../server/t-flow-folder.js';
import type { Settings } from './settings.js';

const HeavySchema = z.strictObject({
  limit: z
    .int({ error: 'must be a whole number of commands, 1 or more' })
    .min(1, 'must be a whole number of commands, 1 or more')
    .default(2),
  commands: z
    .array(
      z
        .string()
        .trim()
        .regex(
          /^\w[\w.+-]*(\s.*)?$/,
          'must be the name of a program, not a path, and any first arguments: npm test',
        )
        .transform((command) => command.replaceAll(/\s+/g, ' ')),
      { error: 'must list the commands that are heavy, such as npm test' },
    )
    .min(1, 'must name at least one command, such as npm test'),
});

const SettingsSchema = z
  .strictObject({
    agents: z
      .strictObject({
        runtime: z.enum(['claude', 'puppet'], { error: 'must be claude' }).default('claude'),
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
        heavy: HeavySchema.nullable().default(null),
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
    const { heavy, permissions } = settings.agents;
    return [
      `agents.runtime: ${settings.agents.runtime}`,
      `agents.limit: ${settings.agents.limit}`,
      `agents.model: ${settings.agents.model ?? "Claude Code's default"}`,
      permissions === 'bypass'
        ? 'agents.permissions: bypass, in force only when started with --allow-bypass'
        : `agents.permissions: ${permissions}`,
      ...(heavy === null
        ? ['agents.heavy: none']
        : [
            `agents.heavy.limit: ${heavy.limit}`,
            `agents.heavy.commands: ${heavy.commands.join(', ')}`,
          ]),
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
