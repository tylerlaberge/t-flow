import { ApiClient } from '@t-flow/testing/api/api-client';
import type { EventStream } from '@t-flow/testing/api/event-stream';
import { ClaudesAnswers } from '@t-flow/testing/features/claudes-answers';
import { FlowsFileBefore } from '@t-flow/testing/features/flows-file-before';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import {
  BUG_FIX,
  NOT_YAML,
  STAGE_WITH_NO_STEPS,
  TWO_FLOWS,
} from '@t-flow/testing/flow/written-flows';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ANY_FLOW, Drafts } from './drafts.js';

// The human adds a draft to the flows, and what becomes of the flows and of their file.

/** Someone who found the server, and has no key to show. */
async function stranger(world: TFlowWorld): Promise<ApiClient> {
  const { server } = await world.tFlow();
  return new ApiClient({ url: server.url, cookie: null });
}

/** The stream that the app reads, opened before anything happens. */
class Listening {
  private stream: EventStream | null = null;

  constructor(private readonly world: TFlowWorld) {}

  async begin(): Promise<void> {
    const { api } = await this.world.tFlow();
    const stream = await api.events();
    await this.world.closing.add(() => stream.close());
    this.stream = stream;
  }

  /** The first that it hears of the flows. */
  async ofFlows(): Promise<unknown> {
    if (this.stream === null) throw new Error('Nobody listens.');
    return (await this.stream.next((event) => event.type === 'flows')).data;
  }
}

const adds = (world: TFlowWorld, yaml?: string) => world.request.send(world.its(Drafts).add(yaml));

Given('the human added the draft', async (world: TFlowWorld) => {
  await world.its(Drafts).add();
});

Given('the human added the flow "Bug fix"', async (world: TFlowWorld) => {
  await world.its(ClaudesAnswers).write(BUG_FIX);
  await world.its(Drafts).describe();
  expect(await world.its(Drafts).add()).toMatchObject({ id: 'bug-fix', name: 'Bug fix' });
});

Given(
  'the flows file has the comment {string} at its top',
  async (world: TFlowWorld, comment: string) => {
    const { project } = await world.repository();
    await project.writeFlows(`${comment}\n${await project.readFlows()}`);
  },
);

Given('the app listens to what changes', async (world: TFlowWorld) => {
  await world.its(Listening).begin();
});

Given('the human does not trust the repository yet', (world: TFlowWorld) => {
  world.startsWith({ trusts: false });
});

When('the human adds the draft', (world: TFlowWorld) => adds(world));
When('the human adds the flow "Bug fix"', (world: TFlowWorld) => adds(world, BUG_FIX));
When('the human adds a flow whose stage has no steps', (world: TFlowWorld) =>
  adds(world, STAGE_WITH_NO_STEPS),
);
When('the human adds text that is not YAML', (world: TFlowWorld) => adds(world, NOT_YAML));
When('the human adds two flows', (world: TFlowWorld) => adds(world, TWO_FLOWS));

When('a caller without the key describes a flow', async (world: TFlowWorld) => {
  await world.request.send((await stranger(world)).draftFlow({ description: ANY_FLOW }));
});

When('a caller without the key adds the flow "Bug fix"', async (world: TFlowWorld) => {
  await world.request.send((await stranger(world)).addFlow({ yaml: BUG_FIX }));
});

When('a caller without the key answers in the place of Claude', async (world: TFlowWorld) => {
  const answer = (await stranger(world)).post('/puppet/flow-writer/answers', { text: BUG_FIX });
  await world.request.send(answer);
});

Then(
  'the flow that was added is called {string}, has the id {string} and is the default',
  (world: TFlowWorld, name: string, id: string) => {
    expect(world.its(Drafts).added).toMatchObject({ name, id, default: true });
  },
);

Then(
  'the flow that was added is called {string}, has the id {string} and is not the default',
  (world: TFlowWorld, name: string, id: string) => {
    expect(world.its(Drafts).added).toMatchObject({ name, id, default: false });
  },
);

Then(
  'the flow that was added is in everything the one that the draft showed',
  (world: TFlowWorld) => {
    const { added, draft } = world.its(Drafts);
    expect(added).toEqual(draft.flow);
  },
);

Then('the flow that was added has {int} stages', (world: TFlowWorld, count: number) => {
  expect(world.its(Drafts).added.stages).toHaveLength(count);
});

Then(
  'the app is told that nothing is wrong with the flows file {string}, and of these flows:',
  async (world: TFlowWorld, file: string, table: DataTable) => {
    expect(await world.its(Listening).ofFlows()).toMatchObject({
      file,
      problem: null,
      flows: table.raw().map(([id]) => ({ id })),
    });
  },
);

Then(
  'the refusal, or a problem that it names, says {string}',
  (world: TFlowWorld, words: string) => {
    const { message, issues } = world.request.refusal;
    expect([message, ...issues].join('\n')).toContain(words);
  },
);

// What the flows file says.

const flowsFile = async (world: TFlowWorld) => (await world.repository()).project.readFlows();

Then(
  'the flows file says what it said before, and after an empty line:',
  async (world: TFlowWorld, added: DocString) => {
    const before = world.its(FlowsFileBefore).said.trimEnd();
    expect(await flowsFile(world)).toBe(`${before}\n\n${added}\n`);
  },
);

Then('the flows file still says:', async (world: TFlowWorld, text: DocString) => {
  expect(await flowsFile(world)).toBe(`${text}\n`);
});

Then('the flows file begins with {string}', async (world: TFlowWorld, text: string) => {
  expect((await flowsFile(world)).startsWith(text)).toBe(true);
});

Then('the flows file contains each of these:', async (world: TFlowWorld, table: DataTable) => {
  const written = await flowsFile(world);
  for (const [text] of table.raw()) expect(written).toContain(text);
});

Then(
  'the flows file ends with an empty line, "flows:" and the flow as the draft has it',
  async (world: TFlowWorld) => {
    const { yaml } = world.its(Drafts).draft;
    expect(yaml.startsWith('flows:\n  bug-fix:\n    name: Bug fix\n')).toBe(true);
    expect((await flowsFile(world)).endsWith(`\n\n${yaml}`)).toBe(true);
  },
);
