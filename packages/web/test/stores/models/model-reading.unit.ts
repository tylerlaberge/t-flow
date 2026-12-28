import type { Work } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import type { LinkStore } from '../../../src/stores/link/link-store';
import { ModelReading } from '../../../src/stores/models/model-reading';
import { ModelsStore } from '../../../src/stores/models/models-store';
import { workAt } from '../../fakes/works';
import { World } from '../../fakes/world';

const neverLinked: Pick<LinkStore, 'whenLinked'> = { whenLinked: () => () => undefined };

const inNoRepository = { naming: null };

/** The models of a small world, once the app has read them. */
async function knownModels(): Promise<ModelsStore> {
  const { models } = new World();
  const store = new ModelsStore({ models: async () => models }, neverLinked, inNoRepository);
  await store.refresh();
  return store;
}

/** The models before the server has said which there are. */
const unknownModels = () =>
  new ModelsStore(
    { models: () => Promise.reject(new Error('offline')) },
    neverLinked,
    inNoRepository,
  );

const working = (model: Work['model']) => workAt({ at: 'Implement', model });
const done = (model: Work['model']) => workAt({ state: 'done', model });

describe('work that was finished before T-Flow kept models', () => {
  test('has no model to name: the default of today may not be what did it', async () => {
    const work = done({ asked: null, askedBy: null, running: null });

    expect(new ModelReading(work, await knownModels()).name).toBeNull();
  });
});

describe('work whose agent has not said its model yet', () => {
  test('is named by the one it will be started with', async () => {
    const models = await knownModels();

    const picked = working({ asked: 'haiku', askedBy: 'you', running: null });
    const unpicked = working({ asked: null, askedBy: null, running: null });

    expect(new ModelReading(picked, models).name).toBe('Haiku 5.5');
    expect(new ModelReading(unpicked, models).name).toBe('Opus 5.6');
  });
});

describe('a model asked for by its short name', () => {
  const asOfAnOlderModel = { asked: 'opus', askedBy: 'you', running: 'claude-opus-5-5' } as const;

  test('is the one that runs when the name comes to it', async () => {
    const work = working({ asked: 'haiku', askedBy: 'flow', running: 'claude-haiku-5-5' });

    expect(new ModelReading(work, await knownModels()).why).toBe('named by the flow');
  });

  test('is told apart from the one that runs, while the work goes on', async () => {
    const reading = new ModelReading(working(asOfAnOlderModel), await knownModels());

    expect(reading.why).toBe('Opus 5.6 was asked for');
  });

  test('is not held against finished work: the name may have meant that model then', async () => {
    const reading = new ModelReading(done(asOfAnOlderModel), await knownModels());

    expect(reading.why).toBe('picked for this work');
  });
});

describe('before the server has said which models there are', () => {
  test('a model goes by its id, and nothing is said of another being asked for', () => {
    const work = working({ asked: 'haiku', askedBy: 'you', running: 'claude-haiku-5-5' });

    const reading = new ModelReading(work, unknownModels());

    expect(reading.name).toBe('claude-haiku-5-5');
    expect(reading.why).toBe('picked for this work');
  });
});
