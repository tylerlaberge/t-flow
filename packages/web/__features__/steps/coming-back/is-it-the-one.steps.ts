import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { AppByItself } from '../repositories/app-by-itself';

// The question of trust about a repository that may be one of the board, come back in a new copy.

// In the browser

const questionOf = async (world: TFlowWorld) => (await world.app()).trustQuestion;

/** A folder beside quietloop/switchyard, or its own. */
Then(
  'the question says that the other one was in the folder {string}',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.repository();
    const words = `, which was in ${project.outside(folder)}.`;
    await expect(await questionOf(world)).toContainText(words);
  },
);

Then(
  'the question has these buttons, and no other:',
  async (world: TFlowWorld, table: DataTable) => {
    await expect((await questionOf(world)).getByRole('button')).toHaveText(table.raw().flat());
  },
);

When('the human presses {string} in the question', async (world: TFlowWorld, name: string) => {
  await (await questionOf(world)).getByRole('button', { name, exact: true }).click();
});

// In an app by itself

const its = (world: TFlowWorld) => world.its(AppByItself);

/** To be said before that app is opened. */
Given(
  'in that app, {string} may be a new copy of {string}, which has this much unfinished work: {int}',
  (world: TFlowWorld, copy: string, other: string, unfinished: number) => {
    its(world).isMaybe(copy, other, unfinished);
  },
);

When(
  'T-Flow tells that app that {string} is in the folder of {string} now, and {string} on the board no more',
  async (world: TFlowWorld, other: string, copy: string, gone: string) => {
    expectThat(gone).toBe(copy);
    await its(world).turnsOutToBe(copy, other);
  },
);

Then(
  'that app asks whether the human trusts the repository in {string}',
  (world: TFlowWorld, folder: string) => {
    const { trust } = its(world).stores;
    expectThat([trust.isAsked, trust.directory]).toEqual([true, `/code/${folder}`]);
  },
);

Then('that app does not ask whether the human trusts a repository', (world: TFlowWorld) => {
  expectThat(its(world).stores.trust.isAsked).toBe(false);
});

Then(
  'it says that this may be the one that was in {string}, and {string}',
  (world: TFlowWorld, folder: string, words: string) => {
    const { trust } = its(world).stores;
    expectThat(trust.mayBe).toMatchObject({ id: folder, directory: `/code/${folder}` });
    expectThat(trust.unfinishedThere).toBe(words);
  },
);

When('the human answers in that app {string}', async (world: TFlowWorld, answer: string) => {
  const { trust } = its(world).stores;
  switch (answer) {
    case 'Trust it as another repository':
      return trust.give();
    case 'Trust it, and go on with its work':
      return trust.giveAsTheSame();
    default:
      throw new Error(`The question has no answer "${answer}".`);
  }
});

When('the human leaves that question for later', async (world: TFlowWorld) => {
  its(world).stores.trust.putOff();
  await its(world).settles();
});

Then(
  'that app has sent this to T-Flow, and nothing else: trust {string}, as a repository of its own',
  (world: TFlowWorld, folder: string) => {
    const { sent } = its(world).services.http;
    expectThat(sent).toEqual([{ path: `/api/project/trust?in=${folder}`, body: undefined }]);
  },
);

Then(
  'that app has sent this to T-Flow, and nothing else: trust {string}, as {string}',
  (world: TFlowWorld, folder: string, as: string) => {
    const { sent } = its(world).services.http;
    expectThat(sent).toEqual([{ path: `/api/project/trust?in=${folder}`, body: { as } }]);
  },
);
