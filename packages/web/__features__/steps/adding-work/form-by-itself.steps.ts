import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FormByItself } from './form-by-itself';

// The Add work form by itself, with no page: where it says that work goes, and what it tells the human.

Given('these repositories on the board:', (world: TFlowWorld, table: DataTable) => {
  for (const { folder = '', repository = '', standing = '' } of table.hashes()) {
    world.its(FormByItself).hasRepository(folder, repository, standing);
  }
});

Given(
  'the form offers these flows, each for one repository or for all:',
  (world: TFlowWorld, table: DataTable) => {
    const flows = table
      .hashes()
      .map((row) => ({ flow: '', takes: '', for: '', default: '', ...row }));
    world.its(FormByItself).offers(flows);
  },
);

Given('the server finds the repository of the issue nowhere on the board', (world: TFlowWorld) => {
  world.its(FormByItself).isFound = false;
});

Given(
  'the server cannot be reached about the issue for work in {string}',
  (world: TFlowWorld, folder: string) => {
    world.its(FormByItself).cannotAskAbout(folder);
  },
);

Given(
  'the server has yet to say what is so in {string} and in {string}',
  (world: TFlowWorld, ...folders: string[]) => {
    for (const folder of folders) world.its(FormByItself).waitsFor(folder);
  },
);

// What happens to the form

Given('the form is open, with T-Flow opened in no repository', async (world: TFlowWorld) => {
  await world.its(FormByItself).open(null);
});

When(
  'the form is/was given issue #12 of {string}, with T-Flow opened in {string}',
  async (world: TFlowWorld, repository: string, folder: string) => {
    const form = world.its(FormByItself);
    await form.open(folder);
    await form.give(repository);
  },
);

When('the form is given issue #12 of {string}', async (world: TFlowWorld, repository: string) => {
  await world.its(FormByItself).give(repository);
});

When('the human picks/picked {string} for the work', (world: TFlowWorld, folder: string) => {
  world.its(FormByItself).form.pickRepository(folder);
});

When('the human picks/picked the flow {string} for the work', (world: TFlowWorld, name: string) => {
  const { flowChoice } = world.its(FormByItself).form;
  const flow = flowChoice.options.find((one) => one.name === name);
  if (!flow) throw new Error(`The form does not offer the flow "${name}".`);
  flowChoice.pick(flow.id);
});

When(
  '{string} is ready again, and the server finds the issue in it',
  async (world: TFlowWorld, folder: string) => {
    await world.its(FormByItself).comesBack(folder);
  },
);

When(
  'the server says that {string} is on the branch {string}, with the default model {string}',
  async (world: TFlowWorld, folder: string, branch: string, model: string) => {
    await world.its(FormByItself).saysOf(folder, branch, model);
  },
);

// Where the work goes

Then('the work goes to {string}', (world: TFlowWorld, folder: string) => {
  expect(world.its(FormByItself).form.repositoryChoice.repository?.id).toBe(folder);
});

Then('the work goes nowhere yet', (world: TFlowWorld) => {
  expect(world.its(FormByItself).form.repositoryChoice.repository).toBeNull();
});

Then('the human is told {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(FormByItself).form.repositoryChoice.note?.text).toBe(words);
});

Then('the human is told nothing about the repository', (world: TFlowWorld) => {
  expect(world.its(FormByItself).form.repositoryChoice.note).toBeNull();
});

Then(
  'the human is offered to add a repository in a folder called {string}',
  (world: TFlowWorld, folder: string) => {
    const { note } = world.its(FormByItself).form.repositoryChoice;
    expect(note?.remedy).toEqual({ to: 'add', folder });
  },
);

Then('the human is offered nothing to put that right', (world: TFlowWorld) => {
  expect(world.its(FormByItself).form.repositoryChoice.note?.remedy).toBeNull();
});

Then(
  'the form shows that work starts from {string}, with the default model {string}',
  (world: TFlowWorld, base: string, model: string) => {
    const { form, defaultModel } = world.its(FormByItself);
    expect([form.baseBranch, defaultModel]).toEqual([base, model]);
  },
);

// What it asks for, and whether it can start

Then('the work will follow the flow {string}', (world: TFlowWorld, name: string) => {
  expect(world.its(FormByItself).form.flowChoice.flow?.name).toBe(name);
});

Then('what the form asks for is a link', (world: TFlowWorld) => {
  expect(world.its(FormByItself).form.input).toBe('link');
});

Then('the work cannot be started: {string}', (world: TFlowWorld, problem: string) => {
  const { form } = world.its(FormByItself);
  expect(form.lookup.problem).toBe(problem);
  expect(form.canStart).toBe(false);
});

Then(
  'the server was asked about the issue once for {string}, then once for {string}, and no more',
  (world: TFlowWorld, ...folders: string[]) => {
    expect(world.its(FormByItself).askedFor).toEqual(folders);
  },
);
