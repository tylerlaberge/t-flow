import type { DescribeFlow, Flow, FlowDraft } from '@t-flow/contract';
import { observable } from 'mobx';
import { describe, expect, test } from 'vitest';
import { ApiRefusal, ServerUnreachable } from '../../../src/services/api/api-refusal';
import { AddFlowStore } from '../../../src/stores/add-flow/add-flow-store';
import { quickFix } from '../../fakes/flows';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A server that answers a request for a flow when the test says so. */
class SlowApi {
  readonly asked: { described: DescribeFlow; until: AbortSignal }[] = [];
  readonly added: string[] = [];
  answer: (draft: FlowDraft) => void = () => {};
  refuse: (error: Error) => void = () => {};

  draftFlow(described: DescribeFlow, until: AbortSignal): Promise<FlowDraft> {
    this.asked.push({ described, until });
    return new Promise((resolve, reject) => {
      this.answer = resolve;
      this.refuse = reject;
    });
  }

  async addFlow({ yaml }: { yaml: string }): Promise<Flow> {
    this.added.push(yaml);
    return quickFix;
  }
}

const DRAFT: FlowDraft = { yaml: 'flows: ...', flow: quickFix };

function openForm() {
  const api = new SlowApi();
  const link = observable({ canAct: true });
  const here = { naming: null };
  const store = new AddFlowStore(api, { link, here, models: { nameOf: (model) => model } });
  store.open();
  return { api, link, store };
}

async function openDraft() {
  const form = openForm();
  form.store.write('A quick fix.');
  void form.store.ask();
  form.api.answer(DRAFT);
  await settle();
  return form;
}

describe('an example', () => {
  test('fills an empty box, and takes the place of another example', () => {
    const { store } = openForm();
    const [issue, task] = store.examples;
    if (!issue || !task) throw new Error('There are two examples.');

    store.takeExample(issue);
    store.takeExample(task);

    expect(store.description).toBe(task.description);
  });

  test('never takes the place of the human’s own words', () => {
    const { store } = openForm();
    const [issue] = store.examples;
    if (!issue) throw new Error('There is an example.');
    store.write('My own flow.');

    store.takeExample(issue);

    expect(store.canTakeExample).toBe(false);
    expect(store.description).toBe('My own flow.');
  });
});

describe('a request that is let go of', () => {
  test('ends when the form is shut, and an answer that still comes changes nothing', async () => {
    const { api, store } = openForm();
    store.write('A quick fix.');
    void store.ask();

    store.close();
    api.answer(DRAFT);
    await settle();

    expect(api.asked[0]?.until.aborted).toBe(true);
    expect(store.draft).toBeNull();
    expect(store.isWriting).toBe(false);
  });

  test('says nothing of its end in the form that was opened since', async () => {
    const { api, store } = openForm();
    store.write('A quick fix.');
    void store.ask();
    const { refuse } = api;
    store.close();
    store.open();

    refuse(new ServerUnreachable());
    await settle();

    expect(store.problem).toBeNull();
  });
});

describe('a click beside the form', () => {
  test('shuts it while there is nothing to lose', () => {
    const { store } = openForm();

    store.leave();

    expect(store.isOpen).toBe(false);
  });

  test('does nothing while Claude writes, nor once there is a draft', async () => {
    const { api, store } = openForm();
    store.write('A quick fix.');
    void store.ask();

    store.leave();
    expect(store.isOpen).toBe(true);
    api.answer(DRAFT);
    await settle();
    store.leave();

    expect(store.isOpen).toBe(true);
    expect(store.draft).toEqual(DRAFT);
  });
});

describe('command and Enter', () => {
  test('ask for the flow, then add it', async () => {
    const { api, store } = openForm();
    store.write('A quick fix.');

    store.goOn();
    expect(store.isWriting).toBe(true);
    api.answer(DRAFT);
    await settle();
    store.goOn();
    await settle();

    expect(api.added).toEqual([DRAFT.yaml]);
    expect(store.isOpen).toBe(false);
  });

  test('have it changed, and do not add it, when a change is typed', async () => {
    const { api, store } = await openDraft();
    store.writeChanges('One more gate.');

    store.goOn();

    expect(api.added).toEqual([]);
    expect(api.asked[1]?.described.revises).toEqual({
      yaml: DRAFT.yaml,
      changes: 'One more gate.',
    });
  });
});

describe('what cannot be done', () => {
  test('asking twice at once, or adding a flow while Claude writes the next', async () => {
    const { api, store } = await openDraft();
    store.writeChanges('One more gate.');
    void store.rewrite();

    void store.rewrite();
    await store.add();

    expect(api.asked).toHaveLength(2);
    expect(api.added).toEqual([]);
  });

  test('anything while the server is out of reach', async () => {
    const { link, store } = await openDraft();
    store.writeChanges('One more gate.');

    link.canAct = false;

    expect([store.canOpen, store.canAsk, store.canRewrite, store.canAdd]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('what went wrong', () => {
  test('is told in the server’s words, with each thing that was wrong', async () => {
    const { api, store } = openForm();
    store.write('A quick fix.');
    void store.ask();

    api.refuse(new ApiRefusal(502, 'flow_not_written', 'No valid flow.', ['a stage needs a step']));
    await settle();

    expect(store.problem).toEqual({ message: 'No valid flow.', issues: ['a stage needs a step'] });
    expect(store.canAsk).toBe(true);
  });

  test('is that the server is out of reach when nothing answered', async () => {
    const { api, store } = openForm();
    store.write('A quick fix.');
    void store.ask();

    api.refuse(new ServerUnreachable());
    await settle();

    expect(store.problem?.message).toBe('The server could not be reached.');
  });
});
