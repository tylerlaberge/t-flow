import { readFile } from 'node:fs/promises';
import type { Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import { pathExists } from '../../testers/project/temp-project.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// The first time you use this version after the one before it, just as you will: that version still
// runs, with work in every state, and you have no `~/.t-flow` yet. The server here is that version
// itself, and it made everything there is. T-Flow says to stop it, stops it, takes its board over,
// and everything goes on.

test.use({ fromBefore: true, usualWorktrees: true, agentLimit: 2 });

/** Where a text for an agent says that a file is: `- failing.log: /…/failing.log`. */
function pathOf(name: string, told: string): string {
  const [line = ''] = told.split('\n').filter((each) => each.startsWith(`- ${name}: `));
  return line.slice(`- ${name}: `.length);
}

test('the first upgrade: the old server is stopped, its board is yours, and all of its work goes on', async ({
  project,
  earlier,
  others,
  samples,
}) => {
  // The version before: one server in this repository, with work in every state there is.
  const { api: old, agents: oldAgents, works: oldWorks, server: oldServer } = earlier;
  const finished = await oldWorks.finish(await oldWorks.add('Bump Node', { flow: 'quick-fix' }));
  const atGate = await oldWorks.add('Rate-limit the events API');
  await oldAgents.of(atGate).writes('PLAN.md', '# The plan\n');
  await oldAgents
    .of(atGate)
    .handsOver({ title: 'Plan written', summary: 'Hold it to 600.', attachments: ['PLAN.md'] });
  const failed = await oldWorks.add('Fix the flaky test');
  await oldAgents.of(failed).fails('API error 529: overloaded.');
  const paused = await oldWorks.add('Validate the URL');
  await old.pause(paused.id);
  const asking = await oldWorks.add('Encrypt the signing secrets');
  await oldAgents.of(asking).asks('Which key do we wrap them with?', ['KMS', 'Vault']);
  const working = await oldWorks.add('CSV export for the delivery log');
  await oldAgents.of(working).writes('export.ts', 'Not committed yet.\n');
  await old.say(working.id, 'Quote every field.', {
    attachments: [(await old.upload(samples.query)).id],
  });
  const withFile = async (description: string) =>
    oldWorks.add(description, { attachments: [(await old.upload(samples.log)).id] });
  const queued = await withFile('Retry deliveries with backoff');
  const heldBack = await withFile('Show the queue depth');
  await old.pause(heldBack.id);
  const states = async (api: typeof old) =>
    (await api.listWork()).map(({ title, state }) => [title, state]);
  const before = await states(old);
  expect(before).toEqual([
    ['Bump Node', 'done'],
    ['Rate-limit the events API', 'waiting'],
    ['Fix the flaky test', 'failed'],
    ['Validate the URL', 'paused'],
    ['Encrypt the signing secrets', 'asking'],
    ['CSV export for the delivery log', 'working'],
    ['Retry deliveries with backoff', 'queued'],
    ['Show the queue depth', 'paused'],
  ]);
  expect(await pathExists(project.home.directory)).toBe(false);

  // The new version is installed, and typed in the same folder.
  const cli = new TFlowCli(project);
  const refused = await cli.start('--no-open');
  expect(refused.serves).toBe(false);
  expect(refused.stderr).toContain(`still runs in this repository, at ${oldServer.url}`);
  expect(refused.stderr).toContain('t-flow stop');
  expect(oldServer.running).toBe(true);
  expect(await pathExists(project.home.directory)).toBe(false);

  const stopped = await cli.run('stop');
  expect(stopped.stderr).toBe('');
  expect(stopped.stdout).toContain(`Stopped T-Flow at ${oldServer.url}`);
  await expect.poll(() => oldServer.running).toBe(false);

  const { api, agents, server } = await others.startIn(project);
  expect(server.output).toContain(
    'Moved the board of this repository from .git/t-flow to ~/.t-flow: 8 pieces of work.',
  );
  expect(server.output).toContain(
    'Copied .t-flow/flows.yaml and .t-flow/settings.yaml to ~/.t-flow',
  );
  expect(server.output).not.toContain('not trusted yet');
  expect(await states(api)).toEqual(before);
  expect((await api.session(finished.id)).entries.length).toBeGreaterThan(0);

  // And all of it goes on. The agent that worked goes on in its worktree, as it left it.
  const stepOf = async (work: Work) => (await api.work(work.id)).step;
  const { worktree } = await api.work(working.id);
  expect(worktree).toBe(working.worktree);
  expect(await readFile(`${worktree}/export.ts`, 'utf8')).toBe('Not committed yet.\n');
  // It had read a file of yours before, which is in another place now: it is told where.
  const query = pathOf('failure-streak-query.sql', await agents.of(working).lastTold());
  expect(await readFile(query)).toEqual(await samples.bytes(samples.query));
  await agents.of(working).handsOver({ title: 'Exported' });

  // Its place goes to what queued, whose agent is told where the file is that came with the work.
  await expect.poll(async () => (await api.work(queued.id)).state).toBe('working');
  const file = pathOf('vitest-dlq.log', await agents.of(queued).lastTold());
  expect(await readFile(file)).toEqual(await samples.bytes(samples.log));
  expect(file.startsWith(project.home.directory)).toBe(true);
  await agents.of(queued).handsOver({ title: 'Retried' });

  // So is the agent of what was paused before it had begun.
  await api.resume(heldBack.id);
  await expect.poll(async () => (await api.work(heldBack.id)).state).toBe('working');
  expect(await readFile(pathOf('vitest-dlq.log', await agents.of(heldBack).lastTold()))).toEqual(
    await samples.bytes(samples.log),
  );
  await agents.of(heldBack).handsOver({ title: 'Shown' });

  const [handoff] = await api.handoffs(atGate.id);
  const [plan] = handoff?.attachments ?? [];
  expect((await api.download(plan ?? { url: '' })).bytes.toString()).toBe('# The plan\n');
  await api.answer(asking.id, { option: 'KMS' });
  await agents.of(asking).handsOver({ title: 'Encrypted' });
  await api.approve(atGate.id, 'Use a token bucket.');
  expect(await stepOf(atGate)).toBe('Write the tests first');
  await api.retry(failed.id);
  await agents.of(failed).handsOver({ title: 'Fixed' });
  await api.resume(paused.id);
  expect(await agents.of(paused).lastTold()).toContain('resumed you');
  expect((await api.listWork()).filter(({ state }) => state === 'failed')).toEqual([]);

  // Nothing is left of the version before but the mark by which this copy is known.
  expect(Object.keys(await project.modesUnder('.git/t-flow'))).toEqual(['.', 'mark']);
});

test('the version before, started once more after that: start says that its work is only there', async ({
  project,
  earlier,
  others,
}) => {
  await earlier.works.add('Rate-limit the events API');
  await earlier.server.stop();
  const first = await others.startIn(project);
  expect(await first.api.listWork()).toHaveLength(1);
  await first.server.stop();

  // As when a Claude Code that still has the version before is told to enter flow state here.
  await earlier.server.start();
  await earlier.works.add('CSV export');
  await earlier.server.stop();
  const { api, server } = await others.startIn(project);

  expect((await api.listWork()).map(({ title }) => title)).toEqual(['Rate-limit the events API']);
  expect(server.output).toContain('T-Flow does not read .git/t-flow/t-flow.db');
  expect(server.output).toContain(
    'That is the board of an earlier version of T-Flow. Work that was added with it since the move is only there.',
  );
  expect(await project.exists('.git/t-flow/t-flow.db')).toBe(true);
});
