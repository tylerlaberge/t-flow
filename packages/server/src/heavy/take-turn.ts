import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { request } from 'node:http';
import { createInterface } from 'node:readline';
import { z } from 'zod';
import { HAS_TURN, SERVER_FILE, WORK } from './heavy-environment.js';
import { TurnMessage } from './turn-message.js';

// The program that runs in place of a heavy command: `take-turn <the real program> <its name>
// <its arguments>`. It asks T-Flow for a turn, waits until it comes, and then runs the real program
// as if it had been called straight: same input, output, signals and exit code.

/** The exit code of a command that never ran, by which the shell says "try again later". */
const NOT_RUN = 75;
/** How long T-Flow gets to answer: it may be about to listen. */
const TRIES = 20;
const TRY_AGAIN_MS = 250;

const Note = z.object({ url: z.url(), turnKey: z.string() });

const [program = '', name = '', ...args] = process.argv.slice(2);
const command = [name, ...args].join(' ');

/** Waits for the turn. Gives false when T-Flow is gone before it came. */
async function turnComes(): Promise<boolean> {
  for (let tried = 1; tried <= TRIES; tried += 1) {
    const answer = await ask();
    if (answer !== 'no answer') return answer === 'comes';
    await new Promise((resolve) => setTimeout(resolve, TRY_AGAIN_MS));
  }
  return false;
}

/** Asks once, on a connection that stays open until this process ends. */
async function ask(): Promise<'comes' | 'over' | 'no answer'> {
  let note: z.output<typeof Note>;
  try {
    const file = process.env[SERVER_FILE] ?? '';
    note = Note.parse(JSON.parse(await readFile(file, 'utf8')));
  } catch {
    return 'no answer';
  }
  return new Promise((resolve) => {
    const asked = request(new URL('/api/heavy-commands', note.url), {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${note.turnKey}` },
      agent: false,
    });
    // Heard for as long as the connection is open: once the command runs, T-Flow may go.
    asked.on('error', () => resolve('no answer'));
    asked.once('response', (response) => {
      if (response.statusCode !== 200) {
        response.resume();
        return resolve('no answer');
      }
      const over = () => resolve('over');
      response.on('error', over).once('close', over);
      const lines = createInterface({ input: response });
      lines.on('error', over);
      lines.on('line', (line) => {
        const message = TurnMessage.parse(JSON.parse(line));
        if (message.turn === 'comes') return resolve('comes');
        const { running, limit } = message;
        say(`waiting for a turn to run "${command}" (${running} of ${limit} running).`);
      });
    });
    asked.end(JSON.stringify({ work: process.env[WORK] ?? '', command }));
  });
}

function say(words: string): void {
  process.stderr.write(`T-Flow: ${words}\n`);
}

function run(): void {
  // What the command starts itself belongs to its turn, and asks for none.
  const env = { ...process.env, [HAS_TURN]: '1' };
  const running = spawn(program, args, { stdio: 'inherit', env });
  const signals = ['SIGTERM', 'SIGINT', 'SIGHUP'] as const;
  const passOn = (signal: NodeJS.Signals) => running.kill(signal);
  for (const signal of signals) process.on(signal, passOn);
  running.once('error', (error) => {
    process.stderr.write(`${name}: ${error.message}\n`);
    process.exit(126);
  });
  running.once('exit', (code, signal) => {
    if (signal === null) process.exit(code ?? 1);
    // Ended by a signal: this process ends by the same one, so that the shell sees what happened.
    for (const passed of signals) process.off(passed, passOn);
    process.kill(process.pid, signal);
  });
}

if (await turnComes()) {
  run();
} else {
  process.stderr.write(`T-Flow stopped before "${command}" had its turn. It has not run.\n`);
  process.exit(NOT_RUN);
}
