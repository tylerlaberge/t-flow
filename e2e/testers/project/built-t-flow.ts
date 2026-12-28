import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const cliEntry = fileURLToPath(new URL('../../../packages/server/bin/t-flow.js', import.meta.url));

// SCAFFOLDING, to be deleted with the change it waits for.
//
// The tests of the home folder were written before it was. Until T-Flow reads the developer's flows
// and settings there, a project's are put where T-Flow does read them, in the checkout, so that
// every test that is about something else goes on passing. Once it reads them at home, this answers
// yes, and the harness puts them there with no change to a test. Then this file goes, and with it
// each `filesAreAtHome` of `TempProject`.

let answer: Promise<boolean> | undefined;

/** Whether the T-Flow that is built reads the flows and the settings of the home folder. */
export function readsFilesAtHome(): Promise<boolean> {
  answer ??= ask();
  return answer;
}

async function ask(): Promise<boolean> {
  const root = await mkdtemp(join(tmpdir(), 't-flow-e2e-asks-'));
  try {
    const home = join(root, 'home', '.t-flow');
    await mkdir(home, { recursive: true });
    await writeFile(join(home, 'settings.yaml'), 'agents:\n  limit: 97\n');
    // Asked in an empty folder: in the home itself, a T-Flow that reads a checkout's files says yes.
    const elsewhere = join(root, 'elsewhere');
    await mkdir(elsewhere);
    const path = [dirname(process.execPath), '/usr/bin', '/bin'].join(':');
    const { stdout } = await run(process.execPath, [cliEntry, 'settings'], {
      cwd: elsewhere,
      env: { PATH: path, HOME: join(root, 'home'), T_FLOW_HOME: home },
    });
    return stdout.includes('agents.limit: 97');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
