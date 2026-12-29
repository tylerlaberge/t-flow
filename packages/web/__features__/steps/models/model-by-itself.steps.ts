import type { Work } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import type { LinkStore } from '../../../src/stores/link/link-store';
import { ModelReading } from '../../../src/stores/models/model-reading';
import { ModelsStore } from '../../../src/stores/models/models-store';
import { workAt } from '../../fakes/works';
import { World } from '../../fakes/world';

// What the app says of the model of a piece of work, by itself. The models there are: "Opus 5.6", which "opus"
// means now and which is the default, and "Haiku 5.5", which "haiku" means.

const neverLinked: Pick<LinkStore, 'whenLinked'> = { whenLinked: () => () => undefined };
const inNoRepository = { naming: null };

/** The work of a scenario, and the models that the app knows of. */
class ReadModel {
  private work: Work | null = null;
  private models = this.storeOf(async () => new World().models);

  is(state: 'working' | 'done', model: Work['model']): void {
    this.work = state === 'done' ? workAt({ state, model }) : workAt({ at: 'Implement', model });
  }

  /** The server has not answered, so the app knows of none. */
  hasNoList(): void {
    this.models = this.storeOf(() => Promise.reject(new Error('offline')));
  }

  async read(): Promise<ModelReading> {
    if (this.work === null) throw new Error('No step before this one has any work.');
    await this.models.refresh();
    return new ModelReading(this.work, this.models);
  }

  private storeOf(models: () => Promise<World['models']>): ModelsStore {
    return new ModelsStore({ models }, neverLinked, inNoRepository);
  }
}

const NAMED_BY: Record<string, NonNullable<Work['model']['askedBy']>> = {
  'the human': 'you',
  'its flow': 'flow',
};

Given('the app does not know yet which models there are', (world: TFlowWorld) => {
  world.its(ReadModel).hasNoList();
});

Given(
  /^work that is (at work|done), for which (the human|its flow) named "(.*)", and whose agent (?:runs|ran) with "(.*)"$/,
  (world: TFlowWorld, state: string, by: string, asked: string, running: string) => {
    const model = { asked, askedBy: NAMED_BY[by] ?? null, running };
    world.its(ReadModel).is(state === 'done' ? 'done' : 'working', model);
  },
);

Given(
  'work that is at work, for which the human named {string}, and whose agent has not said its model yet',
  (world: TFlowWorld, asked: string) => {
    world.its(ReadModel).is('working', { asked, askedBy: 'you', running: null });
  },
);

Given(
  'work that is at work, for which nobody named a model, and whose agent has not said its model yet',
  (world: TFlowWorld) => {
    world.its(ReadModel).is('working', { asked: null, askedBy: null, running: null });
  },
);

Given('work that is done, of which no model was kept', (world: TFlowWorld) => {
  world.its(ReadModel).is('done', { asked: null, askedBy: null, running: null });
});

Then('the app calls its model {string}', async (world: TFlowWorld, name: string) => {
  expect((await world.its(ReadModel).read()).name).toBe(name);
});

Then('the app names no model for it', async (world: TFlowWorld) => {
  expect((await world.its(ReadModel).read()).name).toBeNull();
});

/** After the name of the model, in the details of the work. */
Then('it says of that model {string}', async (world: TFlowWorld, words: string) => {
  expect((await world.its(ReadModel).read()).why).toBe(words);
});
