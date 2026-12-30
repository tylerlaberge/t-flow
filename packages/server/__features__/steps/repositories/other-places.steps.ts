import { Elsewhere } from '@t-flow/testing/features/elsewhere';
import { Ledger } from '@t-flow/testing/features/ledger';
import { NewCopy } from '@t-flow/testing/features/new-copy';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { TFlowCli } from '@t-flow/testing/server/t-flow-server';
import { type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { filledIn } from '../starting/filled-in.js';
import { Places } from '../starting/places.js';

// T-Flow, stopped where it runs and started in another place, and repositories that go meanwhile. It has
// the same address there, so that whatever a scenario asks it goes on to be asked of the one that runs.

const startsInLedger = async (world: TFlowWorld): Promise<void> => {
  const { project } = await world.its(Ledger).onTheBoard();
  const { server } = await world.tFlow();
  await server.stop();
  await server.startAndAskIn(project);
};

Given('T-Flow is/was stopped, and started next in quietloop\\/ledger', startsInLedger);

/** What the server had printed when it was started there. */
class PrintedBefore {
  output = '';
}

Given(
  'T-Flow is/was stopped, and started in a folder that is in no repository',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    await server.stop();
    world.its(PrintedBefore).output = server.output;
    await server.startAndAskIn(await world.its(Places).noRepository());
  },
);

Then(
  'T-Flow has printed nothing of a repository that is not trusted since it started there',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    const since = server.output.slice(world.its(PrintedBefore).output.length);
    expect(since).toContain('T-Flow is listening at');
    expect(since).not.toContain('not trusted');
  },
);

Given(
  'T-Flow is/was stopped, quietloop\\/switchyard is/was deleted, and T-Flow is/was started in quietloop\\/ledger',
  async (world: TFlowWorld) => {
    await world.its(NewCopy).firstIsDeleted();
    await startsInLedger(world);
  },
);

Given(
  'T-Flow is/was stopped, the folder "switchyard" is/was moved to {string}, and T-Flow is/was started in quietloop\\/ledger',
  async (world: TFlowWorld, folder: string) => {
    await world.its(NewCopy).isMovedTo(folder);
    await startsInLedger(world);
  },
);

Given(
  'the folder {string} is/was moved back to "switchyard"',
  async (world: TFlowWorld, folder: string) => {
    const { project } = world.its(NewCopy);
    expect(project.directory).toBe(project.outside(folder));
    await project.moveTo('switchyard');
  },
);

/** T-Flow goes on to run. */
Given('the folder of quietloop\\/switchyard was deleted', async (world: TFlowWorld) => {
  const { project, server } = await world.tFlow();
  await project.deleteLocalCopy();
  expect(server.running).toBe(true);
});

/** The command, typed in the repository that is on the board already. It points at the T-Flow that runs. */
When(
  'the human types "t-flow start --no-open" in quietloop\\/ledger, which T-Flow knows',
  async (world: TFlowWorld) => {
    const { cli } = await world.its(Ledger).onTheBoard();
    expect(await cli.start('--no-open')).toMatchObject({ exitCode: 0, serves: false });
  },
);

Given(
  'quietloop\\/ledger has a link in the place of {string}',
  async (world: TFlowWorld, place: string) => {
    const ledger = await world.its(Places).ledger();
    await ledger.link(place, ledger.outside('theirs'));
  },
);

When(
  'T-Flow is opened in another repository, in the folder {string}',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.tFlow();
    const another = await project.another(folder);
    const { exitCode, serves } = await new TFlowCli(another).start('--no-open');
    expect({ exitCode, serves }).toEqual({ exitCode: 0, serves: false });
  },
);

Given(
  'the human cloned it a second time into {string}, opened T-Flow there and trusts it',
  async (world: TFlowWorld, folder: string) => {
    const { project, api } = await world.tFlow();
    const again = await project.cloneFromRemote(folder);
    await new TFlowCli(again).start('--no-open');
    await api.in(again.id).trust();
  },
);

/** What each of two starts at the same moment came to. */
class BothStarts {
  came: PromiseSettledResult<unknown>[] = [];
}

When(
  'the human starts T-Flow in quietloop\\/switchyard and in quietloop\\/ledger at the same moment',
  async (world: TFlowWorld) => {
    const { server } = await world.repository();
    const ledger = await world.its(Places).ledger();
    world.its(BothStarts).came = await Promise.allSettled([
      server.startAndAsk().then(() => server.url),
      world
        .its(Elsewhere)
        .startIn(ledger)
        .then((other) => other.server.url),
    ]);
  },
);

Then(
  'one of them runs, and the other has ended and says that T-Flow is already running at the address of the first',
  (world: TFlowWorld) => {
    const { came } = world.its(BothStarts);
    const addresses = came.flatMap((start) => (start.status === 'fulfilled' ? [start.value] : []));
    const complaints = came.flatMap((start) =>
      start.status === 'rejected' ? [String(start.reason)] : [],
    );
    expect([addresses.length, complaints.length]).toEqual([1, 1]);
    expect(complaints[0]).toContain(`T-Flow is already running at ${addresses[0]}`);
  },
);

Then('T-Flow still runs', async (world: TFlowWorld) => {
  const { server, api } = await world.tFlow();
  expect(server.running).toBe(true);
  expect(await api.health()).toMatchObject({ status: 'ok' });
});

/** Whole, and to the letter. */
Then(
  'the refusal says this, where \\{folder} is where quietloop\\/switchyard was:',
  async (world: TFlowWorld, words: DocString) => {
    const { project } = await world.repository();
    const said = `${words}`.replaceAll('{folder}', project.directory);
    expect(world.request.refusal.message).toBe(`409 repository_not_there: ${said}`);
  },
);

// The browser of the human

Then(
  'the browser was told to open just {string}, with a pass of 32 bytes',
  async (world: TFlowWorld, address: string) => {
    const { project } = await world.repository();
    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [opened = ''] = await project.addressesOpened();
    const pass = new URL(opened).searchParams.get('pass') ?? '';
    expect(opened).toBe((await filledIn(world, address)).replace('{pass}', pass));
    expect(pass).toMatch(/^[\w-]+$/);
    expect(Buffer.from(pass, 'base64url')).toHaveLength(32);
  },
);

Then('what the browser was told does not hold the key', async (world: TFlowWorld) => {
  const { project, server } = await world.repository();
  const opened = await project.addressesOpened();
  expect(opened).not.toEqual([]);
  expect(opened.join('\n')).not.toContain(server.key);
});
