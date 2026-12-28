import { expect, test } from '../../testers/fixtures.js';
import { BUG_FIX } from '../../testers/flow/written-flows.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// The flows file is yours to edit at any time, and which repositories a flow is for is one more line
// of it. It says what is offered for new work. Work that is on the board goes on as it began.

test.use({ flows: 'for-repositories.yaml' });

test('work goes on with its flow when that is for another repository from then on', async ({
  api,
  agents,
  project,
  server,
}) => {
  const work = await api.addWork({ description: 'Bump Node to 22', flow: 'quick-fix' });
  const file = await project.readFlows();
  await project.writeFlows(file.replace('[quietloop/switchyard]', '[ledger]'));
  await expect
    .poll(async () => (await api.flows()).flows.find(({ id }) => id === 'quick-fix')?.repositories)
    .toEqual(['ledger']);
  await expect(
    api.addWork({ description: 'Bump it to 24', flow: 'quick-fix' }),
  ).rejects.toMatchObject({ status: 400 });
  await server.restart();

  await agents.of(work).handsOver({ title: 'Node 22' });
  await expect.poll(async () => (await api.work(work.id)).state).toBe('waiting');
  await api.requestChanges(work.id, 'The lock file is missing.');
  await expect.poll(async () => (await api.work(work.id)).state).toBe('working');
  await agents.of(work).handsOver({ title: 'Node 22, with its lock file' });
  await expect.poll(async () => (await api.work(work.id)).state).toBe('waiting');
  await api.approve(work.id);

  await expect
    .poll(async () => api.work(work.id))
    .toMatchObject({ state: 'done', repository: 'switchyard', flow: { name: 'Quick fix' } });
});

test('a repository that is not trusted yet is not named to Claude: somebody else may have chosen the name', async ({
  api,
  flowWriter,
  project,
}) => {
  const ledger = await project.another('ledger');
  await new TFlowCli(ledger).start('--no-open');
  const described = { description: 'A bug fix, only for this repository.' };
  await flowWriter.writesEach([BUG_FIX, BUG_FIX]);

  await api.in('ledger').draftFlow(described);
  const before = await flowWriter.lastAsked();
  await api.in('ledger').trust();
  await api.in('ledger').draftFlow(described);

  expect(before).not.toContain('The person is in the repository');
  expect(await flowWriter.lastAsked()).toContain(
    'The person is in the repository quietloop/ledger.',
  );
});
