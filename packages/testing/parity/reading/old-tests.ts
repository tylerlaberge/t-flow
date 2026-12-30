import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

/** A test that was there before the features. */
export interface OldTest {
  /** From the root of the repository: `e2e/test/api/cycles.e2e.ts`. */
  file: string;
  /** The names of the groups it is in and its own: `the note > is required`. */
  name: string;
}

interface VitestReport {
  testResults: { name: string; assertionResults: { ancestorTitles: string[]; title: string }[] }[];
}

interface PlaywrightSuite {
  title: string;
  specs?: { file: string; title: string }[];
  suites?: PlaywrightSuite[];
}

/** Every old test, each row of a table by itself. The unit tests are run for it: only then are their rows told. */
export async function oldTests(root: string): Promise<OldTest[]> {
  const lists = await Promise.all([
    unitTests(root, 'packages/server'),
    unitTests(root, 'packages/web'),
    endToEndTests(root),
  ]);
  return lists.flat();
}

async function unitTests(root: string, folder: string): Promise<OldTest[]> {
  const place = await mkdtemp(join(tmpdir(), 't-flow-parity-'));
  try {
    const file = join(place, 'report.json');
    const args = ['vitest', 'run', '--project', 'tests', '--reporter=json', `--outputFile=${file}`];
    // One that fails is in the report as well, by its name. Without a report the reading of it fails.
    await run('npx', args, { cwd: join(root, folder) }).catch(() => undefined);
    const report: VitestReport = JSON.parse(await readFile(file, 'utf8'));
    return report.testResults.flatMap((result) =>
      result.assertionResults.map((test) => ({
        file: relative(root, result.name),
        name: [...test.ancestorTitles, test.title].join(' > '),
      })),
    );
  } finally {
    await rm(place, { recursive: true, force: true });
  }
}

/** The tests of a real agent are listed with the others, and none is run. */
async function endToEndTests(root: string): Promise<OldTest[]> {
  const { stdout } = await run('npx', ['playwright', 'test', '--list', '--reporter=json'], {
    cwd: join(root, 'e2e'),
    env: { ...process.env, T_FLOW_LIVE: '1' },
    maxBuffer: 64 * 1024 * 1024,
  });
  const report: { suites: PlaywrightSuite[] } = JSON.parse(stdout);
  // The outermost suite is the file.
  return report.suites.flatMap((file) => testsIn(file, []));
}

function testsIn(suite: PlaywrightSuite, groups: string[]): OldTest[] {
  const own = (suite.specs ?? []).map((spec) => ({
    file: `e2e/test/${spec.file}`,
    name: [...groups, spec.title].join(' > '),
  }));
  const inner = (suite.suites ?? []).flatMap((one) => testsIn(one, [...groups, one.title]));
  return [...own, ...inner];
}
