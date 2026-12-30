import type { OpenedRepository } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AppByItself, repositoryIn, standingCalled } from '../repositories/app-by-itself';

// A repository that the human adds in an app by itself, and what T-Flow answers. More of that app is in
// `repositories/app-by-itself.steps.ts`.

const its = (world: TFlowWorld) => world.its(AppByItself);
const storeOf = (world: TFlowWorld) => its(world).stores.addRepository;

/** T-Flow's answer to a folder that it is given, as the steps make it up. */
class AnswerToAdding {
  private readonly app: AppByItself;
  private answer: OpenedRepository | null = null;
  private come: ((answer: OpenedRepository) => void) | null = null;

  constructor(world: TFlowWorld) {
    this.app = its(world);
  }

  isA(folder: string, standing: string): void {
    const repository = repositoryIn(folder, standingCalled(standing));
    this.app.knowsOf(repository);
    this.gives({ repository, told: [], lacks: [] });
  }

  /** A line beside it, for the human to read. */
  says(line: string, isLacking: boolean): void {
    if (this.answer === null)
      throw new Error('No step before this one says which repository it is.');
    const { told = [], lacks = [] } = this.answer;
    this.gives({
      ...this.answer,
      told: [...told, line],
      lacks: isLacking ? [...lacks, line] : lacks,
    });
  }

  takesItsTime(): void {
    const late = new Promise<OpenedRepository>((come) => {
      this.come = come;
    });
    this.app.answersWith('POST /api/repositories', late);
  }

  async comesNow(folder: string, standing: string): Promise<void> {
    if (this.come === null)
      throw new Error('No step before this one has the answer take its time.');
    this.come({ repository: repositoryIn(folder, standingCalled(standing)), told: [], lacks: [] });
    await this.app.settles();
  }

  private gives(answer: OpenedRepository): void {
    this.answer = answer;
    this.app.answersWith('POST /api/repositories', answer);
  }
}

Given(
  'asked by that app to add a repository, T-Flow will answer with {string}, which is {string}',
  (world: TFlowWorld, folder: string, standing: string) => {
    world.its(AnswerToAdding).isA(folder, standing);
  },
);

Given('T-Flow will say with that answer {string}', (world: TFlowWorld, line: string) => {
  world.its(AnswerToAdding).says(line, false);
});

Given(
  'T-Flow will say with that answer {string}, which it counts as lacking',
  (world: TFlowWorld, line: string) => {
    world.its(AnswerToAdding).says(line, true);
  },
);

Given('asked by that app to add a repository, T-Flow will take its time', (world: TFlowWorld) => {
  world.its(AnswerToAdding).takesItsTime();
});

When(
  'T-Flow answers that app with {string}, which is {string}',
  (world: TFlowWorld, folder: string, standing: string) =>
    world.its(AnswerToAdding).comesNow(folder, standing),
);

// What the human does

When(
  'the human adds/added the folder {string} in that app',
  async (world: TFlowWorld, folder: string) => {
    const addRepository = storeOf(world);
    addRepository.open();
    addRepository.write(folder);
    addRepository.send();
    await its(world).settles();
  },
);

Given('the human shuts/shut the question for the folder in that app', (world: TFlowWorld) => {
  expect(storeOf(world).isOpen).toBe(true);
  storeOf(world).close();
  expect(storeOf(world).isOpen).toBe(false);
});

When('the human shuts what that app says', (world: TFlowWorld) => {
  storeOf(world).close();
});

// What the app makes of it

Then(
  'that app has sent this to T-Flow, and nothing else: add the repository in {string}',
  (world: TFlowWorld, directory: string) => {
    const { sent } = its(world).services.http;
    expect(sent).toEqual([{ path: '/api/repositories', body: { directory } }]);
  },
);

Then('that app has sent nothing to T-Flow', (world: TFlowWorld) => {
  expect(its(world).services.http.sent).toEqual([]);
});

Then('that app still asks for the folder', (world: TFlowWorld) => {
  expect([storeOf(world).isOpen, storeOf(world).told]).toEqual([true, []]);
});

Then('that app does not ask for a folder any more', (world: TFlowWorld) => {
  expect(storeOf(world).isOpen).toBe(false);
});

Then('in place of the folder that app says {string}', (world: TFlowWorld, line: string) => {
  expect([storeOf(world).isOpen, storeOf(world).told]).toEqual([true, [line]]);
});

/** By their folders, in their order. */
Then('that app has these repositories on the board:', (world: TFlowWorld, table: DataTable) => {
  const known = its(world).stores.repositories.known?.map(({ id }) => id);
  expect(known).toEqual(table.raw().flat());
});

Then('another folder can be added in that app', (world: TFlowWorld) => {
  storeOf(world).open();
  expect([storeOf(world).isAdding, storeOf(world).canAdd]).toEqual([false, true]);
});
