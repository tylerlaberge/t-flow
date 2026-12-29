import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmod, mkdir } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import type { ApiClient } from '../../testers/api/api-client.js';
import type { Work } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';
import { type RecordedAnswers, RecordedBoard } from '../../testers/project/recorded-board.js';
import { flowsOf, type TempProject } from '../../testers/project/temp-project.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// Before there was one board, each repository had its own, in its git folder: `.git/t-flow`. The
// next time T-Flow is opened in such a repository, that board becomes part of yours: every piece of
// work, its session and its files. It is yours already, since nothing that is cloned or pulled can
// put a file in a git folder. It arrives whole or not at all. The flows and the settings of the
// repository come along as `home-folder.e2e.ts` says.
//
// The boards here were recorded with the last version that kept them so (`fixtures/boards`), and
// so was what that version answered of each piece of work.

test.use({ fromBefore: true, trusted: false, agentLimit: 2 });

const cliEntry = fileURLToPath(new URL('../../../packages/server/bin/t-flow.js', import.meta.url));

/** A piece of work as that version told it: with an issue or a pull request, and no list of links. */
type WorkBefore = Omit<Work, 'source' | 'links' | 'flow'> & {
  source: { kind: 'described' } | { kind: 'issue'; number: number; url: string };
  pullRequest: null;
  flow: Omit<Work['flow'], 'input'> & { input: 'issue' | 'description' };
};

/** What is true of a piece of work whether or not its agent has been picked up since. */
function asItWas(work: Work): Partial<Work> {
  const {
    resumed: _,
    live: __,
    pullRequest: ___,
    source,
    flow,
    ...kept
  } = work as unknown as WorkBefore;
  const input = flow.input === 'issue' ? ('link' as const) : flow.input;
  if (source.kind === 'described') return { ...kept, source, links: [], flow: { ...flow, input } };
  const { number, url } = source;
  return {
    ...kept,
    source: { kind: 'link', url },
    links: [{ url, kind: 'ticket', site: 'github', name: `#${number}` }],
    flow: { ...flow, input },
  };
}

/** Holds the board against what the version before answered, piece by piece and file by file. */
async function expectWhole(api: ApiClient, before: RecordedAnswers): Promise<void> {
  const board = await api.listWork();
  const arrived = before.work.map(({ id }) => board.find((work) => work.id === id));
  expect(arrived).toMatchObject(before.work.map(asItWas));
  for (const { id, title } of before.work) {
    const { entries, queued } = await api.session(id);
    const told = before.sessions[id];
    expect(entries.slice(0, told?.entries.length), title).toEqual(told?.entries);
    expect(queued, title).toEqual(told?.queued);
    expect(await api.history(id), title).toEqual(before.histories[id]);
    expect(await api.handoffs(id), title).toEqual(before.handoffs[id]);
    expect(await api.attachments(id), title).toEqual(before.attachments[id]);
    for (const attachment of before.attachments[id] ?? []) {
      const { status, bytes } = await api.download(attachment);
      expect([attachment.name, status, bytes.length]).toEqual([
        attachment.name,
        200,
        attachment.size,
      ]);
    }
  }
}

/**
 * The same board, arriving where others hold every place for an agent: the work that an agent was on
 * queues, behind what queued already. Nothing else about it is another.
 */
function withNoPlaceFree(before: RecordedAnswers): RecordedAnswers {
  return {
    ...before,
    work: before.work.map((work) => {
      if (work.state !== 'working') return work;
      const steps = work.steps.map((step) =>
        step.state === 'working' ? { ...step, state: 'queued' as const } : step,
      );
      return { ...work, state: 'queued', steps, queuePosition: 2 };
    }),
  };
}

/** Leaves the recorded board of `switchyard` in the project, and gives what was known of it. */
async function leaveBoardIn(
  project: TempProject,
  how: Parameters<RecordedBoard['leaveIn']>[1] = {},
): Promise<RecordedAnswers> {
  const board = await RecordedBoard.read('switchyard');
  await board.leaveIn(project, how);
  return board.answersIn(project);
}

/** Makes `ledger`, a second repository that an earlier version of T-Flow ran in. */
async function ledgerWithItsBoard(
  project: TempProject,
): Promise<{ ledger: TempProject; before: RecordedAnswers }> {
  const ledger = await project.another('ledger');
  await ledger.write('.t-flow/flows.yaml', await flowsOf('ledger.yaml'));
  const board = await RecordedBoard.read('ledger');
  await board.leaveIn(ledger);
  return { ledger, before: await board.answersIn(ledger) };
}

test.describe('the board that a repository kept in its git folder', () => {
  for (const server of ['stopped', 'killed'] as const) {
    test(`arrives whole after a server that was ${server}: work, sessions, history, handoffs, files`, async ({
      project,
      others,
    }) => {
      const before = await leaveBoardIn(project, { server });

      const { api } = await others.startIn(project);

      await expectWhole(api, before);
      expect(await project.home.exists('t-flow.db')).toBe(true);
    });
  }

  test('goes on where it was: agents pick up their steps, and gates, questions and pauses stand', async ({
    project,
    others,
  }) => {
    await leaveBoardIn(project);

    const { api, agents } = await others.startIn(project);

    const board = await api.listWork();
    expect(board.map(({ title, state, repository }) => [title, state, repository])).toEqual([
      ['Rate-limit the events API per API key', 'waiting', 'switchyard'],
      ['Bump Node to 22', 'done', 'switchyard'],
      ['Flaky: delivery-worker integration test', 'failed', 'switchyard'],
      ['Endpoint settings: validate the URL', 'paused', 'switchyard'],
      ['CSV export for the delivery log', 'working', 'switchyard'],
      ['Move signing secrets to envelope encryption', 'asking', 'switchyard'],
      ['Retry webhook deliveries with backoff', 'queued', 'switchyard'],
    ]);
    const working = board.find((work) => work.state === 'working');
    expect(await agents.of(working ?? { id: '' }).lastTold()).toContain('restarted');
    expect((await api.project()).restored).toEqual({ resumed: 2, waitingOnYou: 0, gatesOpen: 1 });
  });

  test('is in your home folder then, for you alone, and nothing of it is left in the repository', async ({
    project,
    others,
  }) => {
    const before = await leaveBoardIn(project);

    await others.startIn(project);

    const modes = await project.home.modes();
    const files = Object.values(before.attachments).flat();
    expect(files.length).toBeGreaterThan(0);
    for (const { id, name } of files) expect(modes[`files/${id}/${name}`]).toBe('600');
    expect(Object.entries(modes).filter(([, mode]) => !mode.endsWith('00'))).toEqual([]);
    expect(Object.keys(await project.modesUnder('.git/t-flow'))).toEqual(['.', 'mark']);
  });

  test('is told of by start: what was moved, from where, and to where', async ({
    project,
    others,
  }) => {
    await leaveBoardIn(project);

    const { server } = await others.startIn(project);

    expect(server.output).toContain(
      'Moved the board of this repository from .git/t-flow to ~/.t-flow: 7 pieces of work.',
    );
    await server.restart();
    expect(server.output.match(/Moved the board/g)).toHaveLength(1);
  });

  test('is trusted if you trusted the repository: T-Flow does not ask again', async ({
    project,
    others,
  }) => {
    await leaveBoardIn(project);

    const { api, server } = await others.startIn(project);

    expect((await api.project()).trust.isGiven).toBe(true);
    expect(server.output).not.toContain('not trusted yet');
    expect(await project.home.exists('t-flow.db')).toBe(true);
  });
});

test.describe('a board whose repository was not trusted', () => {
  for (const trust of ['not-given', 'never-asked'] as const) {
    const why = trust === 'not-given' ? 'you had not said so yet' : 'that version did not ask';

    test(`(${why}) arrives, and nothing on it moves before you say so`, async ({
      project,
      others,
    }) => {
      const before = await leaveBoardIn(project, { trust });
      await project.home.write('settings.yaml', 'agents:\n  runtime: puppet\n');

      const { api } = await others.startIn(project);

      await expectWhole(api, before);
      expect((await api.repositories()).map(({ standing }) => standing)).toEqual(['not-trusted']);
      expect((await api.listWork()).filter((work) => work.resumed)).toEqual([]);
      await api.trust();
      expect((await api.listWork()).filter((work) => work.resumed)).toHaveLength(2);
    });
  }
});

test.describe('several repositories that each kept a board', () => {
  for (const first of ['switchyard', 'ledger'] as const) {
    test(`come together on one board, when ${first} is opened first`, async ({
      project,
      others,
    }) => {
      const inSwitchyard = await leaveBoardIn(project);
      const { ledger, before: inLedger } = await ledgerWithItsBoard(project);
      const [opened, later] = first === 'switchyard' ? [project, ledger] : [ledger, project];

      const { api } = await others.startIn(opened);
      expect(new Set((await api.listWork()).map((work) => work.repository))).toEqual(
        new Set([first]),
      );
      const joined = await new TFlowCli(later).start('--no-open');

      expect(joined.serves).toBe(false);
      expect(joined.stdout).toContain('Moved the board of this repository from .git/t-flow');
      // Two agents may run, and the board that was there first has them, or a question counts for one.
      const [there, arrived] =
        first === 'switchyard' ? [inSwitchyard, inLedger] : [inLedger, inSwitchyard];
      await expectWhole(api, there);
      await expectWhole(api, withNoPlaceFree(arrived));
      expect((await api.listWork()).filter((work) => work.repository === 'ledger')).toHaveLength(3);
      expect((await api.repositories()).map(({ standing }) => standing)).toEqual([
        'ready',
        'ready',
      ]);
    });
  }

  test('the flows of the second are added to yours: none is lost, and none takes the place of another', async ({
    project,
    others,
  }) => {
    await leaveBoardIn(project);
    const { ledger } = await ledgerWithItsBoard(project);

    const { api } = await others.startIn(project);
    await new TFlowCli(ledger).start('--no-open');

    const { flows, problem } = await api.flows();
    expect(problem).toBeNull();
    expect(flows.map((flow) => [flow.id, flow.name, flow.default])).toEqual([
      ['github-issue', 'GitHub issue', true],
      ['quick-fix', 'Quick fix', false],
      ['hardened-change', 'Hardened change', false],
      ['quick-fix-2', 'Quick fix (ledger)', false],
      ['close-the-month', 'Close the month', false],
    ]);
    expect((await project.home.read('flows.yaml')).startsWith(await flowsOf('owner.yaml'))).toBe(
      true,
    );
  });

  test('a flow that both have, word for word, is there once', async ({ project, others }) => {
    await leaveBoardIn(project);
    const { ledger } = await ledgerWithItsBoard(project);
    await ledger.write('.t-flow/flows.yaml', await project.readFlows());

    const { api } = await others.startIn(project);
    await new TFlowCli(ledger).start('--no-open');

    expect((await api.flows()).flows.map((flow) => flow.id)).toEqual([
      'github-issue',
      'quick-fix',
      'hardened-change',
    ]);
    expect(await project.home.exists('flows.yaml')).toBe(true);
  });

  test('the settings of the first stay yours, and start says that those of the second are not used', async ({
    project,
    others,
  }) => {
    await leaveBoardIn(project);
    const { ledger } = await ledgerWithItsBoard(project);
    await ledger.write('.t-flow/settings.yaml', 'agents:\n  runtime: puppet\n  limit: 9\n');

    const { api } = await others.startIn(project);
    const joined = await new TFlowCli(ledger).start('--no-open');

    expect(joined.stdout).toContain(
      'T-Flow does not read .t-flow/settings.yaml: your settings are in ~/.t-flow/settings.yaml',
    );
    expect((await api.in('ledger').project()).agents.limit).toBe(2);
  });

  test('a repository you have not opened since keeps its board where it is, until you do', async ({
    project,
    others,
  }) => {
    await leaveBoardIn(project);
    const { ledger } = await ledgerWithItsBoard(project);

    await others.startIn(project);

    expect(await project.home.exists('t-flow.db')).toBe(true);
    expect(await ledger.exists('.git/t-flow/t-flow.db')).toBe(true);
  });
});

test.describe('a move that is cut off', () => {
  test('loses nothing and doubles nothing, whenever it is: the next start has all of it', async ({
    project,
    others,
  }) => {
    const before = await leaveBoardIn(project, { server: 'killed' });

    // A power cut a little later each time, until one start got through.
    for (let after = 40; after <= 400; after += 40) {
      const child = spawn(process.execPath, [cliEntry, 'start', '--port', '0', '--no-open'], {
        cwd: project.directory,
        env: project.environment,
        stdio: 'ignore',
      });
      await sleep(after);
      child.kill('SIGKILL');
      if (child.exitCode === null && child.signalCode === null) await once(child, 'exit');
    }
    const { api } = await others.startIn(project);

    expect(await api.listWork()).toHaveLength(before.work.length);
    for (const { id } of before.work) {
      const told = before.sessions[id]?.entries ?? [];
      expect((await api.session(id)).entries.slice(0, told.length)).toEqual(told);
      expect(await api.attachments(id)).toEqual(before.attachments[id]);
    }
    expect((await api.repositories()).map(({ id }) => id)).toEqual(['switchyard']);
    expect(Object.keys(await project.modesUnder('.git/t-flow'))).toEqual(['.', 'mark']);
  });

  test('for want of a place to write leaves the board as it was, and the next start moves it', async ({
    project,
    cli,
    others,
  }) => {
    const before = await leaveBoardIn(project);
    await mkdir(project.home.directory, { recursive: true });
    await chmod(project.home.directory, 0o500);

    const refused = await cli.start('--no-open');

    expect(refused.serves).toBe(false);
    expect(refused.exitCode).toBe(1);
    expect(refused.stderr).toContain('The board of this repository is still in .git/t-flow');
    expect(await project.exists('.git/t-flow/t-flow.db')).toBe(true);
    await chmod(project.home.directory, 0o700);
    await expectWhole((await others.startIn(project)).api, before);
    expect(await project.home.exists('t-flow.db')).toBe(true);
  });
});

test.describe('an earlier version of T-Flow that still runs in a repository', () => {
  test('has its board left alone: start says to stop it first, and stop there ends that one', async ({
    project,
    others,
    formerServer,
  }) => {
    await leaveBoardIn(project);
    await project.home.write('settings.yaml', 'agents:\n  runtime: puppet\n');
    const mine = await others.startIn(await project.another('ledger'));
    const cli = new TFlowCli(project);

    const start = await cli.start('--no-open');
    const boardThen = await mine.api.listWork();
    const stop = await cli.run('stop');

    expect(start.exitCode).toBe(1);
    expect(start.stderr).toContain(
      `An earlier version of T-Flow still runs in this repository, at ${formerServer.url}`,
    );
    expect(start.stderr).toContain('t-flow stop');
    expect(boardThen).toEqual([]);
    expect(await project.exists('.git/t-flow/t-flow.db')).toBe(true);
    expect(stop.stdout).toContain(`Stopped T-Flow at ${formerServer.url}`);
    await expect.poll(() => formerServer.running).toBe(false);
    expect(mine.server.running).toBe(true);
    expect((await cli.start('--no-open')).stdout).toContain('Moved the board of this repository');
    expect(await mine.api.listWork()).toHaveLength(7);
  });

  test('is found by status there, as long as no other T-Flow runs', async ({
    project,
    cli,
    formerServer,
  }) => {
    await leaveBoardIn(project);

    const status = await cli.run('status');

    expect(status.stdout).toContain(`T-Flow is running at ${formerServer.url}`);
    expect(status.stdout).toContain('It is an earlier version');
  });
});

test.describe('a board that an earlier version makes anew after the move', () => {
  test('is not read and not touched, and start says so', async ({ project, others }) => {
    await leaveBoardIn(project);
    const first = await others.startIn(project);
    await first.server.stop();
    // As when a Claude Code that still has the version before was used here once more.
    await project.write('.git/t-flow/t-flow.db', 'made by the version before');

    const { api, server } = await others.startIn(project);

    expect(await api.listWork()).toHaveLength(7);
    expect(server.output).toContain(
      'T-Flow does not read .git/t-flow/t-flow.db: the board of this repository is in ~/.t-flow already',
    );
    expect(await project.read('.git/t-flow/t-flow.db')).toBe('made by the version before');
  });
});

test.describe('state that an even earlier version kept in the checkout', () => {
  test('is in your home folder once it was moved as told, and T-Flow was started', async ({
    project,
    cli,
    others,
  }) => {
    const before = await leaveBoardIn(project, { in: '.t-flow/state' });
    const refused = await cli.start('--no-open');
    const move = refused.stderr.split('\n').find((line) => line.startsWith('  mv ')) ?? '';

    expect((await cli.type(move.trim())).exitCode).toBe(0);
    const { api } = await others.startIn(project);

    await expectWhole(api, before);
    expect(await project.home.exists('t-flow.db')).toBe(true);
    expect(await project.exists('.t-flow/state')).toBe(false);
  });
});
