import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AgentShell } from '../agents/agent-runtime.js';
import type { HeavySetting } from '../settings/settings.js';
import { HAS_TURN, SERVER_FILE, WORK } from './heavy-environment.js';

const TAKE_TURN = join(import.meta.dirname, 'take-turn.js');

/** Where the programs are written, and where a command finds the server. */
export interface HeavyPlaces {
  /** A folder of T-Flow's own, made anew each time the server starts. */
  folder: string;
  serverFile: string;
}

/**
 * Makes heavy commands ask for their turn, however an agent starts them. For each program the
 * settings name there is a small one of the same name, first on the PATH of every agent's shell.
 * It lets what is not heavy straight through to the real program, and has the rest take a turn.
 */
export class HeavyPrograms {
  constructor(
    private readonly setting: HeavySetting | null,
    private readonly places: HeavyPlaces,
  ) {}

  /** Writes the programs. Without heavy commands there is nothing to write. */
  async write(): Promise<void> {
    if (this.setting === null) return;
    await rm(this.places.folder, { recursive: true, force: true });
    await mkdir(this.programs, { recursive: true });
    await writeFile(this.startup, this.startupLines);
    for (const [program, beginnings] of this.byProgram(this.setting.commands)) {
      const file = join(this.programs, program);
      await writeFile(file, this.standInFor(program, beginnings), { mode: 0o755 });
    }
  }

  /** What the shell of a work's agent is given. Nothing, when no command is heavy. */
  shellOf(work: string): AgentShell | undefined {
    if (this.setting === null) return undefined;
    return {
      environment: { [WORK]: work, [SERVER_FILE]: this.places.serverFile },
      startup: this.startup,
    };
  }

  private get programs(): string {
    return join(this.places.folder, 'bin');
  }

  private get startup(): string {
    return join(this.places.folder, 'shell.sh');
  }

  /** Each command begins outside any turn, even when this server itself runs inside one. */
  private get startupLines(): string {
    return `unset ${HAS_TURN}\nexport PATH=${quoted(this.programs)}:"$PATH"\n`;
  }

  /** The arguments that make each program heavy: `npm` with `test`, and `run build`. */
  private byProgram(commands: readonly string[]): Map<string, string[]> {
    const programs = new Map<string, string[]>();
    for (const command of commands) {
      const [program = '', ...rest] = command.split(/\s+/);
      programs.set(program, [...(programs.get(program) ?? []), rest.join(' ')]);
    }
    return programs;
  }

  private standInFor(program: string, beginnings: readonly string[]): string {
    const heavy = beginnings.map((words) => (words === '' ? '*' : `${quoted(`${words} `)}*`));
    return `#!/bin/sh
# Written by T-Flow. It stands in for ${program}, so that a heavy command waits for its turn.
here=${quoted(this.programs)}
real=
set -f
IFS=:
for folder in $PATH; do
  if [ "$folder" != "$here" ] && [ -f "$folder/${program}" ] && [ -x "$folder/${program}" ]; then
    real=$folder/${program}
    break
  fi
done
unset IFS
set +f
if [ -z "$real" ]; then
  echo "${program}: command not found" >&2
  exit 127
fi
if [ -z "$${HAS_TURN}" ]; then
  case "$* " in
    ${heavy.join(' | ')}) exec ${quoted(process.execPath)} ${quoted(TAKE_TURN)} "$real" ${quoted(program)} "$@" ;;
  esac
fi
exec "$real" "$@"
`;
  }
}

/** A word as a shell takes it literally. */
function quoted(word: string): string {
  return `'${word.replaceAll("'", "'\\''")}'`;
}
