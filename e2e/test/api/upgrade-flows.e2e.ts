import { expect, test } from '../../testers/fixtures.js';
import { RecordedBoard } from '../../testers/project/recorded-board.js';
import { flowsOf, type TempProject } from '../../testers/project/temp-project.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// Before there was one board, each repository had flows of its own. The first repository you open after
// the upgrade brings its file as it is, for every repository. A second one's flows were never meant for
// the others, so they come along naming the repository they are from: they are offered there and nowhere
// else. `upgrade.e2e.ts` says how the rest comes along.

test.use({ fromBefore: true, trusted: false, agentLimit: 4 });

/** Makes `ledger`, which an earlier version was trusted in, with these flows in its checkout. */
async function ledgerWith(project: TempProject, flows: string): Promise<TempProject> {
  const ledger = await project.another('ledger');
  await ledger.write('.t-flow/flows.yaml', flows);
  await (await RecordedBoard.read('ledger')).leaveIn(ledger);
  return ledger;
}

test.beforeEach(async ({ project }) => {
  await (await RecordedBoard.read('switchyard')).leaveIn(project);
});

test.describe('the flows of a second repository that is opened after the upgrade', () => {
  test('name it, so that they are offered there and nowhere else', async ({ project, others }) => {
    const ledger = await ledgerWith(project, await flowsOf('ledger.yaml'));

    const { api } = await others.startIn(project);
    const joined = await new TFlowCli(ledger).start('--no-open');

    expect((await api.flows()).flows.map((flow) => [flow.name, flow.repositories])).toEqual([
      ['GitHub issue', null],
      ['Quick fix', null],
      ['Hardened change', null],
      ['Quick fix (ledger)', ['quietloop/ledger']],
      ['Close the month', ['quietloop/ledger']],
    ]);
    expect(joined.stdout).toContain(
      'Added the flows of .t-flow/flows.yaml to ~/.t-flow/flows.yaml, for quietloop/ledger alone: Quick fix (ledger), Close the month.',
    );
    await expect(
      api.in('switchyard').addWork({ description: 'Close it', flow: 'close-the-month' }),
    ).rejects.toThrow(
      '"Close the month" is for quietloop/ledger, and not for quietloop/switchyard.',
    );
    const work = await api
      .in('ledger')
      .addWork({ description: 'Close November', flow: 'close-the-month' });
    expect(work.flow.name).toBe('Close the month');
  });

  test('keep the repositories that they name already', async ({ project, others }) => {
    const flows = (await flowsOf('ledger.yaml')).replace(
      '    name: Close the month\n',
      '    name: Close the month\n    repositories: [ledger, quietloop/books]\n',
    );
    const ledger = await ledgerWith(project, flows);

    const { api } = await others.startIn(project);
    await new TFlowCli(ledger).start('--no-open');

    expect((await api.flows()).flows.at(-1)).toMatchObject({
      name: 'Close the month',
      repositories: ['ledger', 'quietloop/books'],
    });
  });

  test('come along when the id of one is a number, and leave the default as it was', async ({
    project,
    others,
  }) => {
    const flows = (await flowsOf('ledger.yaml')).replace('  close-the-month:', '  404:');
    const ledger = await ledgerWith(project, flows);

    const { api } = await others.startIn(project);
    const before = (await api.flows()).flows.find((flow) => flow.default)?.id;
    const joined = await new TFlowCli(ledger).start('--no-open');

    expect(joined.exitCode).toBe(0);
    const after = (await api.flows()).flows;
    expect(after.map((flow) => flow.id)).toEqual([
      'github-issue',
      'quick-fix',
      'hardened-change',
      'quick-fix-2',
      '404',
    ]);
    expect(after.find((flow) => flow.default)?.id).toBe(before);
    expect((await api.in('ledger').listWork()).length).toBeGreaterThan(0);
  });

  test('are there once and for every repository, where the first has the same, word for word', async ({
    project,
    others,
  }) => {
    const ledger = await ledgerWith(project, await project.readFlows());

    const { api } = await others.startIn(project);
    await new TFlowCli(ledger).start('--no-open');

    expect((await api.flows()).flows.map((flow) => [flow.id, flow.repositories])).toEqual([
      ['github-issue', null],
      ['quick-fix', null],
      ['hardened-change', null],
    ]);
    expect(await project.home.read('flows.yaml')).toBe(await flowsOf('owner.yaml'));
  });
});

test('the flows of the first repository stay as they are written, for every repository', async ({
  project,
  others,
}) => {
  const { api } = await others.startIn(project);

  expect(await project.home.read('flows.yaml')).toBe(await flowsOf('owner.yaml'));
  expect((await api.flows()).flows.map((flow) => flow.repositories)).toEqual([null, null, null]);
});
