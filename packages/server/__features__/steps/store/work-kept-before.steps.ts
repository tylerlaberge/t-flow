import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { twoStageFlow } from '../../fakes/flows.js';
import { type KeptLink, WorkKeptBefore } from './work-kept-before.js';

// One piece of work that a version of T-Flow kept which knew of no models, links or limits, as it is read
// once T-Flow was updated.

const its = (world: TFlowWorld) => world.its(WorkKeptBefore);

Given('the work was kept as it was described, with no pull request', (world: TFlowWorld) => {
  expect(its(world)).toMatchObject({ issue: null, pullRequest: null });
});

Given(
  'the work was kept with the issue {int} at {string}',
  (world: TFlowWorld, number: number, url: string) => {
    its(world).issue = { number, url };
  },
);

Given(
  'the work was kept with the pull request {int} at {string}',
  (world: TFlowWorld, number: number, url: string) => {
    its(world).pullRequest = { number, url };
  },
);

/** An address that is empty was not kept at all. A number may be anything. */
Given(
  'the work was kept with an issue and a pull request that both have the number {string} and the address {string}',
  (world: TFlowWorld, number: string, url: string) => {
    const link: KeptLink = {
      number: /^\d+$/.test(number) ? Number(number) : number,
      ...(url === '' ? {} : { url }),
    };
    its(world).issue = link;
    its(world).pullRequest = link;
  },
);

When('T-Flow is updated', (world: TFlowWorld) => its(world).update());

// What is read of it now

Then('the work comes from the link {string}', (world: TFlowWorld, url: string) => {
  expect(its(world).work.source).toEqual({ kind: 'link', url });
});

Then('the work is still on the board, as work that was described', (world: TFlowWorld) => {
  const { title, source, state } = its(world).work;
  expect({ title, source, state }).toEqual({
    title: 'Bump Node to 22',
    source: { kind: 'described' },
    state: 'working',
  });
});

/** All that it has. A page is on no site that T-Flow knows. */
Then('the work has these links now, and no other:', (world: TFlowWorld, table: DataTable) => {
  const links = its(world).work.links.map(({ url, kind, site, name }) => ({
    link: url,
    'what it is': site === null ? kind : `a ${kind} on ${site}`,
    'its name': name,
  }));
  expect(links).toEqual(table.hashes());
});

Then('the work has no links now', (world: TFlowWorld) => {
  expect(its(world).work.links).toEqual([]);
});

Then('its flow takes a {word} now', (world: TFlowWorld, input: string) => {
  expect(its(world).work.flow.input).toBe(input);
});

Then(
  'it is on the flow that it was on, for which no model is named, and none was picked for the work or is known to run',
  (world: TFlowWorld) => {
    const { flow, modelPicked, modelRunning } = its(world).work;
    expect(flow).toMatchObject({ name: twoStageFlow().name, model: null });
    expect({ modelPicked, modelRunning }).toEqual({ modelPicked: null, modelRunning: null });
  },
);

Then('it is not known how full the context of its agent is', (world: TFlowWorld) => {
  expect(its(world).work.context).toBeNull();
});

When(
  'its agent says that it has {int} of {int} tokens in its context',
  (world: TFlowWorld, tokens: number, window: number) => {
    const { works, work } = its(world);
    works.update({ ...work, context: { tokens, window } });
  },
);

Then(
  'the work says that {int} of {int} tokens are in its context',
  (world: TFlowWorld, tokens: number, window: number) => {
    expect(its(world).work.context).toEqual({ tokens, window });
  },
);

Then('no limit of the plan holds it up, nor anything else on the board', (world: TFlowWorld) => {
  expect(its(world).work.planLimit).toBeNull();
  expect(its(world).planHold).toBeNull();
});

// What its agent has yet to be told

Given('its agent was still to be told {string}', (world: TFlowWorld, words: string) => {
  its(world).briefing = words;
});

Given(
  'its agent had begun, and was still to be told {string}',
  (world: TFlowWorld, words: string) => {
    its(world).briefing = words;
    its(world).agentReference = 'puppet:work-1';
  },
);

Then(
  'its agent is still to be told {string}, as text that is quoted from outside',
  (world: TFlowWorld, text: string) => {
    expect(its(world).work.briefing).toEqual({ text, holdsOutsideText: true });
  },
);

Then(
  "its agent is still to be told {string}, as T-Flow's own words",
  (world: TFlowWorld, text: string) => {
    expect(its(world).work.briefing).toEqual({ text, holdsOutsideText: false });
  },
);
