import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { DrawnLinks } from './drawn-links';

// How the app draws links by itself, with no server and no page. "nothing" stands for what is not drawn.

const orNothing = (words: string | null | undefined) => words ?? 'nothing';

When(
  'the app draws the link {string} to {string}, which is a {word} on {word}',
  (world: TFlowWorld, name: string, address: string, kind: string, site: string) => {
    world.its(DrawnLinks).draw(name, address, kind, site);
  },
);

When(
  'the app draws the link {string} to {string}, which is a {word} on no known site',
  (world: TFlowWorld, name: string, address: string, kind: string) => {
    world.its(DrawnLinks).draw(name, address, kind, '');
  },
);

Then(
  'it has the icon {string}, and {string} beside its name',
  (world: TFlowWorld, icon: string, beside: string) => {
    const { drawn } = world.its(DrawnLinks);
    expect(drawn.icon).toBe(icon);
    expect(orNothing(drawn.place)).toBe(beside);
  },
);

Then(
  'it is called {string}, leads to {string}, and says {string} when pointed at',
  (world: TFlowWorld, name: string, href: string, hint: string) => {
    expect(world.its(DrawnLinks).drawn).toMatchObject({ name, href, hint });
  },
);

Given('work with the links {string}', (world: TFlowWorld, names: string) => {
  world.its(DrawnLinks).has(names);
});

Then('the links there is room for are {string}', (world: TFlowWorld, names: string) => {
  expect(world.its(DrawnLinks).firstLinks).toBe(names);
});

Then(
  'the rest is written as {string}, and read out as {string}',
  (world: TFlowWorld, short: string, inWords: string) => {
    const { more } = world.its(DrawnLinks);
    expect(orNothing(more?.short)).toBe(short);
    expect(orNothing(more?.inWords)).toBe(inWords);
  },
);

Then('the links in its details are {string}', (world: TFlowWorld, names: string) => {
  expect(world.its(DrawnLinks).allLinks).toBe(names);
});

Then(
  'the links to open at a step such as Merge are {string}',
  (world: TFlowWorld, names: string) => {
    expect(world.its(DrawnLinks).changes).toBe(names);
  },
);

Given(
  'work {string} that came from {string}, and whose agent handed over {string}',
  (world: TFlowWorld, title: string, source: string, handedOver: string) => {
    world.its(DrawnLinks).cameFrom(title, source, handedOver);
  },
);

Then('{string} stands beside its title', (world: TFlowWorld, ticket: string) => {
  expect(orNothing(world.its(DrawnLinks).besideTheTitle)).toBe(ticket);
});

Then('the link that it was started from is {string}', (world: TFlowWorld, link: string) => {
  expect(orNothing(world.its(DrawnLinks).startedFrom)).toBe(link);
});
