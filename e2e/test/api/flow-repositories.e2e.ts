import { expect, test } from '../../testers/fixtures.js';
import { BUG_FIX } from '../../testers/flow/written-flows.js';

// Your flows are the same everywhere, and some of them are for one repository alone: the way its
// tests are run, the way it is released. Such a flow names its repositories in the flows file:
//
//   repositories: [switchyard]
//
// It is then a flow to follow there and nowhere else. A flow that names none is for every
// repository, as every flow was before it could name any.
//
// In `for-repositories.yaml` one flow is for `ledger`, one for `quietloop/switchyard`, and one names
// none. The repository of the tests is `quietloop/switchyard`.

test.use({ flows: 'for-repositories.yaml' });

/** The same flows with other words in place of the ones that name `quietloop/switchyard`. */
const naming = (file: string, repositories: string) =>
  file.replace('repositories: [quietloop/switchyard]', `repositories: ${repositories}`);

test.describe('the repositories a flow is for', () => {
  test('are the ones it names, and every one when it names none', async ({ api }) => {
    const { flows, problem } = await api.flows();

    expect(problem).toBeNull();
    expect(flows.map((flow) => [flow.name, flow.repositories])).toEqual([
      ['Close the month', ['ledger']],
      ['Quick fix', ['quietloop/switchyard']],
      ['Chore', null],
    ]);
  });

  for (const { what, written, why } of [
    { what: 'no name in the list', written: '[]', why: /name at least one repository, or leave/ },
    { what: 'a name that is not in a list', written: 'switchyard', why: /list.*\[switchyard\]/ },
    {
      what: 'an address in place of a name',
      written: '[https://github.com/quietloop/switchyard]',
      why: /a name.*quietloop\/switchyard/,
    },
  ]) {
    test(`${what} makes the file invalid, and the problem says what to write`, async ({
      api,
      project,
    }) => {
      await project.writeFlows(naming(await project.readFlows(), written));

      await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
      const { problem } = await api.flows();
      expect(problem?.issues).toHaveLength(1);
      expect(problem?.issues[0]).toContain('flows.quick-fix.repositories');
      expect(problem?.issues[0]).toMatch(why);
    });
  }
});

test.describe('a flow that names its repositories', () => {
  for (const name of ['switchyard', 'quietloop/switchyard', 'QuietLoop/Switchyard']) {
    test(`is followed by work in the one it names, as ${name}`, async ({ api, project }) => {
      await project.writeFlows(naming(await project.readFlows(), `[ledger, ${name}]`));
      await expect
        .poll(async () => (await api.flows()).flows[1]?.repositories)
        .toEqual(['ledger', name]);

      const work = await api.addWork({ description: 'Bump Node to 22', flow: 'quick-fix' });

      expect(work).toMatchObject({ state: 'working', step: 'Make the fix' });
    });
  }

  test('is refused for work in any other, with what it is for, and nothing is made', async ({
    api,
    project,
  }) => {
    const branches = await project.branches();

    const refused = api.addWork({ description: 'Close November', flow: 'close-the-month' });

    await expect(refused).rejects.toMatchObject({
      status: 400,
      code: 'invalid_input',
      message: expect.stringContaining(
        '"Close the month" is for ledger, and not for quietloop/switchyard.',
      ),
    });
    expect(await api.listWork()).toEqual([]);
    expect(await project.branches()).toEqual(branches);
  });

  test('is not for a repository that has only a part of the name, or another owner', async ({
    api,
    project,
  }) => {
    await project.writeFlows(naming(await project.readFlows(), '[switch, somebody/switchyard]'));
    await expect.poll(async () => (await api.flows()).flows[1]?.repositories).toContain('switch');

    await expect(
      api.addWork({ description: 'Bump Node to 22', flow: 'quick-fix' }),
    ).rejects.toMatchObject({ code: 'invalid_input' });
  });
});

test.describe('the flow that work follows when it names none', () => {
  test('is the default, where that is for the repository', async ({ api, project }) => {
    const file = await project.readFlows();
    await project.writeFlows(
      file
        .replace('    default: true\n', '')
        .replace('    name: Chore\n', '    name: Chore\n    default: true\n'),
    );
    await expect.poll(async () => (await api.flows()).flows[2]?.default).toBe(true);

    expect((await api.addWork({ description: 'Tidy up' })).flow.name).toBe('Chore');
  });

  test('is else the first in the file that is for the repository', async ({ api }) => {
    expect((await api.flows()).flows[0]).toMatchObject({ name: 'Close the month', default: true });

    expect((await api.addWork({ description: 'Tidy up' })).flow.name).toBe('Quick fix');
  });

  test('is none where no flow is for the repository: work is refused, and start says so', async ({
    project,
    others,
  }) => {
    const ofLedger = (await project.readFlows()).split('  quick-fix:')[0] ?? '';
    await project.writeFlows(ofLedger);

    const { api, server } = await others.startIn(project, { trusts: true });

    await expect(api.addWork({ description: 'Tidy up' })).rejects.toMatchObject({
      status: 400,
      code: 'unknown_flow',
      message: expect.stringContaining('No flow is for quietloop/switchyard yet. Add one first.'),
    });
    expect(server.output).toContain(
      'No flow is for this repository yet: add one on the Flows page of the app.',
    );
  });
});

test.describe('two repositories on the board', () => {
  test('have flows and a default of their own, out of the one file', async ({ api, ledger }) => {
    const inLedger = await ledger.api.addWork({ description: 'Close November' });
    const inSwitchyard = await api.in('switchyard').addWork({ description: 'Bump Node to 22' });

    expect([inLedger, inSwitchyard].map((work) => [work.repository, work.flow.name])).toEqual([
      ['ledger', 'Close the month'],
      ['switchyard', 'Quick fix'],
    ]);
    await expect(
      ledger.api.addWork({ description: 'Close November', flow: 'quick-fix' }),
    ).rejects.toThrow('"Quick fix" is for quietloop/switchyard, and not for quietloop/ledger.');
  });
});

test.describe('a flow that Claude writes', () => {
  test('names a repository only when you say so: Claude is told how, and which one you are in', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(BUG_FIX);

    await api.draftFlow({ description: 'A bug fix, only for this repository.' });

    const asked = await flowWriter.lastAsked();
    expect(asked).toContain('The person is in the repository quietloop/switchyard.');
    expect(asked).toContain('repositories: [');
    expect(asked).toContain('Name repositories only when the description does');
  });

  test('is told of the repository you ask from, where there are several', async ({
    flowWriter,
    ledger,
  }) => {
    await flowWriter.writes(BUG_FIX);

    await ledger.api.draftFlow({ description: 'A bug fix, only for this repository.' });

    expect(await flowWriter.lastAsked()).toContain(
      'The person is in the repository quietloop/ledger.',
    );
  });

  test('keeps the repositories it names, in the draft and in the file', async ({
    api,
    flowWriter,
  }) => {
    await flowWriter.writes(
      BUG_FIX.replace('    input:', '    repositories: [quietloop/switchyard]\n    input:'),
    );

    const draft = await api.draftFlow({ description: 'A bug fix, only for this repository.' });
    await api.addFlow(draft);

    expect(draft.flow.repositories).toEqual(['quietloop/switchyard']);
    expect((await api.flows()).flows.at(-1)).toMatchObject({
      name: 'Bug fix',
      repositories: ['quietloop/switchyard'],
    });
  });
});
