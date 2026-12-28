import { isAbsolute, relative, sep } from 'node:path';
import type { Brought } from '@t-flow/contract';
import { z } from 'zod';
import { onDisk } from '../workspace/on-disk.js';
import type { RepositoryFiles } from './repository-files.js';

const SETTINGS_FILES = ['.claude/settings.json', '.claude/settings.local.json'];
const MCP_FILE = '.mcp.json';

const NOT_JSON = 'it is not valid JSON';
const NOT_KNOWN = 'it is not in a form T-Flow knows';

const Named = z.record(z.string(), z.unknown());
const Matchers = z.array(z.object({ hooks: z.array(z.unknown()) }));

/** An entry that says no more than which program to run. */
const Program = z.strictObject({
  type: z.string().optional(),
  command: z.string(),
  args: z.array(z.string()).default([]),
  env: z.record(z.string(), z.string()).default({}),
  timeout: z.number().optional(),
});
/** An entry that says no more than which address to call. */
const Address = z.strictObject({ type: z.string().optional(), url: z.string() });

/**
 * What the repository brings that runs by itself or reaches beyond it, for the human to read
 * before they trust it. The files are read as data: nothing in them is run, loaded or followed.
 * Nothing is passed over in silence: what T-Flow cannot read it names, and an entry of a shape it
 * does not know it tells as it is written.
 */
export class Inventory {
  constructor(
    private readonly files: Pick<RepositoryFiles, 'read'>,
    private readonly repositoryRoot: string,
    /** The folder the agents' worktrees go in, as the developer's settings say it. */
    private readonly worktrees: string,
  ) {}

  async take(): Promise<Brought> {
    const unreadable: Brought['unreadable'] = [];
    const settings = await Promise.all(
      SETTINGS_FILES.map(async (file) => ({ file, versions: await this.read(file, unreadable) })),
    );
    const servers = await this.read(MCP_FILE, unreadable);
    return {
      hooks: unique(
        settings.flatMap(({ file, versions }) =>
          versions.flatMap(({ hooks }) => this.hooksIn(hooks).map((hook) => ({ file, ...hook }))),
        ),
      ),
      mcpServers: unique(
        servers.flatMap((version) => {
          const named = Named.safeParse(version.mcpServers);
          if (!named.success) {
            unreadable.push({ file: MCP_FILE, why: NOT_KNOWN });
            return [];
          }
          return Object.entries(named.data).map(([name, entry]) => ({
            file: MCP_FILE,
            name,
            runs: this.runsOf(entry),
          }));
        }),
      ),
      otherSettings: settings
        .map(({ file, versions }) => ({ file, names: unique(versions.flatMap(this.otherNames)) }))
        .filter(({ names }) => names.length > 0),
      worktreesOutside: await this.worktreesOutside(),
      unreadable: unique(unreadable),
    };
  }

  /** What each version of a file holds. One that cannot be read is named in `unreadable`. */
  private async read(
    file: string,
    unreadable: Brought['unreadable'],
  ): Promise<Record<string, unknown>[]> {
    const { texts, problem } = await this.files.read(file);
    if (problem) unreadable.push({ file, why: problem });
    return texts.flatMap((text) => {
      const parsed = parse(text);
      if (parsed === undefined) {
        unreadable.push({ file, why: NOT_JSON });
        return [];
      }
      const named = Named.safeParse(parsed);
      if (!named.success) unreadable.push({ file, why: NOT_KNOWN });
      return named.success ? [named.data] : [];
    });
  }

  private hooksIn(hooks: unknown): { event: string; runs: string }[] {
    if (hooks === undefined) return [];
    const events = Named.safeParse(hooks);
    if (!events.success) return [{ event: 'hooks', runs: JSON.stringify(hooks) }];
    return Object.entries(events.data).flatMap(([event, written]) => {
      const matchers = Matchers.safeParse(written);
      const entries = matchers.success ? matchers.data.flatMap(({ hooks }) => hooks) : [written];
      return entries.map((entry) => ({ event, runs: this.runsOf(entry) }));
    });
  }

  private runsOf(entry: unknown): string {
    const program = Program.safeParse(entry);
    if (program.success) {
      const { command, args, env } = program.data;
      const given = Object.entries(env).map(([name, value]) => `${name}=${value}`);
      return [...given, command, ...args].join(' ');
    }
    const address = Address.safeParse(entry);
    return address.success ? address.data.url : JSON.stringify(entry);
  }

  private otherNames(settings: Record<string, unknown>): string[] {
    return Object.keys(settings).filter((name) => name !== 'hooks' && name !== '$schema');
  }

  private async worktreesOutside(): Promise<string | null> {
    const [root, folder] = await Promise.all([onDisk(this.repositoryRoot), onDisk(this.worktrees)]);
    const fromRoot = relative(root, folder);
    const isOutside = isAbsolute(fromRoot) || fromRoot.split(sep)[0] === '..';
    return isOutside ? folder : null;
  }
}

/** What a text holds as JSON, or `undefined` when it is none. */
function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Each thing once: the checkout and the last commit mostly say the same. */
function unique<Thing>(things: Thing[]): Thing[] {
  const written = new Map(things.map((thing) => [JSON.stringify(thing), thing]));
  return [...written.values()];
}
