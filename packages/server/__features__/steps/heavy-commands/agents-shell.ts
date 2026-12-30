import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { HeavyPrograms } from '../../../src/heavy/heavy-programs.js';

const run = promisify(execFile);

/** What says to a command that it is part of a heavy one, whose turn has come. */
const HAS_TURN = { T_FLOW_HAS_TURN: '1' };

/** It prints its arguments, each in brackets. */
const GREET = '#!/bin/sh\nprintf "<%s>" "$@"\n';

interface Machine {
  /** The folder of the real programs. */
  programs: string;
  heavy: HeavyPrograms;
}

/** The shell of an agent, with the programs that T-Flow puts before those of the machine. */
export class AgentsShell {
  private made: Promise<Machine> | null = null;
  private environment: Record<string, string> = {};
  private printed: string | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** The server that starts the agent was itself started by a heavy command. */
  isStartedInsideATurn(): void {
    this.environment = HAS_TURN;
  }

  async runs(command: string): Promise<void> {
    this.made ??= this.make();
    const { programs, heavy } = await this.made;
    const shell = heavy.shellOf('work-1');
    if (!shell) throw new Error('No command is heavy here, so the shell is as any other.');
    const { stdout, stderr } = await run('/bin/sh', ['-c', `. "$STARTUP"\n${command}`], {
      env: {
        ...shell.environment,
        ...this.environment,
        STARTUP: shell.startup,
        PATH: `${programs}:/usr/bin:/bin`,
      },
    });
    this.printed = stdout + stderr;
  }

  /** As a command that a heavy one starts. */
  runsInsideATurn(command: string): Promise<void> {
    return this.runs(`export T_FLOW_HAS_TURN=1\n${command}`);
  }

  /** All that the last command printed, what went wrong after the rest. */
  get output(): string {
    if (this.printed === null) throw new Error('No step before this one runs a command.');
    return this.printed;
  }

  private async make(): Promise<Machine> {
    const root = await mkdtemp(join(tmpdir(), "t-flow it's "));
    await this.world.closing.add(() => rm(root, { recursive: true, force: true }));
    const programs = join(root, 'bin');
    await mkdir(programs);
    await writeFile(join(programs, 'greet'), GREET);
    await chmod(join(programs, 'greet'), 0o755);
    const heavy = new HeavyPrograms(
      { limit: 1, commands: ['greet loudly', 'missing'] },
      { folder: join(root, 'heavy'), serverFile: join(root, 'server.json') },
    );
    await heavy.write();
    return { programs, heavy };
  }
}
