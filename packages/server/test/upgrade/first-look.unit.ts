import { describe, expect, test } from 'vitest';
import { StateFolder } from '../../src/server/state-folder.js';
import { type CommandResult, Commands, TOOK_TOO_LONG } from '../../src/system/commands.js';
import { lookFirst } from '../../src/upgrade/first-look.js';

/** Runs nothing, and says that it came to this. */
class SaidCommands extends Commands {
  constructor(private readonly result: CommandResult) {
    super();
  }

  async run(): Promise<CommandResult> {
    return this.result;
  }
}

const look = (result: CommandResult) =>
  lookFirst(new SaidCommands(result), new StateFolder('/repo/.git'));

describe('the program that looks at an old board before T-Flow opens it', () => {
  test('may take for ever, or fall over: the board is not taken then, and T-Flow goes on', async () => {
    const died = { ran: true, exitCode: 1, stdout: '', stderr: '' } as const;

    await expect(look({ ...died, exitCode: TOOK_TOO_LONG })).rejects.toThrow(
      'did not come to an end',
    );
    await expect(look(died)).rejects.toThrow('it cannot be opened');
  });
});
