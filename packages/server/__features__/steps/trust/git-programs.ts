import { rm } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';

/** Each way in which the config of a repository has git run a program. */
const WAYS = [
  'core.sshCommand',
  'core.fsmonitor',
  'core.pager',
  'core.askPass',
  'credential.helper',
  'diff.external',
  'filter.trap.smudge',
  'filter.trap.clean',
];

const SETTINGS = '.claude/settings.json';

/**
 * A repository whose own config has git run a program in each way there is, and whose git lacks a file of
 * the last commit. Each program leaves a file behind, by which it is seen that it ran.
 */
export class GitPrograms {
  constructor(private readonly world: TFlowWorld) {}

  async areSet(): Promise<void> {
    const { project } = await this.world.repository();
    await project.write(SETTINGS, '{ "hooks": {} }\n');
    await project.write('.gitattributes', '* filter=trap diff=trap\n');
    await project.git('add', SETTINGS, '.gitattributes');
    await project.git('commit', '--quiet', '--message', 'Bring settings');
    for (const way of WAYS) {
      await project.git('config', way, `touch '${this.markOf(project, way)}'; false`);
    }
    await lacks(project, SETTINGS);
  }

  /** Has git do what runs two of them, so that it is known that they would run, and tidies up after it. */
  async areSeenToRun(): Promise<string[]> {
    const { project } = await this.world.repository();
    await project.git('status').catch(() => '');
    await project.git('cat-file', '-p', `HEAD:${SETTINGS}`).catch(() => '');
    const ran = await this.thatRan();
    for (const way of WAYS) await rm(this.markOf(project, way), { force: true });
    return ran;
  }

  /** The ways in which a program has run, by the name that the config has for each. */
  async thatRan(): Promise<string[]> {
    const { project } = await this.world.repository();
    const ran = await Promise.all(
      WAYS.map(async (way) => ((await project.exists(`../${markFor(way)}`)) ? [way] : [])),
    );
    return ran.flat();
  }

  private markOf(project: TempProject, way: string): string {
    return project.outside(markFor(way));
  }
}

const markFor = (way: string) => `ran-${way}`;

/** Takes a file of the last commit from what git has, and says of it that the remote has it. */
export async function lacks(project: TempProject, file: string): Promise<void> {
  const blob = await project.git('rev-parse', `HEAD:${file}`);
  await project.git('config', 'core.repositoryFormatVersion', '1');
  await project.git('config', 'remote.origin.promisor', 'true');
  await project.git('config', 'extensions.partialClone', 'origin');
  await rm(project.path('.git/objects', blob.slice(0, 2), blob.slice(2)));
}
