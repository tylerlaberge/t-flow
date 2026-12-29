import { asWritten } from '@t-flow/testing/features/characters';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { GivenLink } from '../../../src/links/given-link.js';

/** The link that a scenario is about, and what T-Flow makes of it. */
class LinkLookedAt {
  given = '';
  made: () => unknown = () => {
    throw new Error('No step before this one is about a link.');
  };
}

// Asked of the server, as the Add work form does

When('T-Flow is asked about the link {string}', async (world: TFlowWorld, link: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.link(link));
  world.its(LinkLookedAt).made = () => world.request.answer;
});

// Asked of the one class that knows links, with no server

When('T-Flow looks at the address {string}', (world: TFlowWorld, text: string) => {
  const looked = world.its(LinkLookedAt);
  looked.given = asWritten(text);
  looked.made = () => GivenLink.read(looked.given).link();
});

Then(
  'it is a {word} on {word}, called {string}',
  (world: TFlowWorld, kind: string, site: string, name: string) => {
    expect(world.its(LinkLookedAt).made()).toMatchObject({ kind, site, name });
  },
);

Then(
  'it is a page on no site that T-Flow knows, called {string}',
  (world: TFlowWorld, name: string) => {
    expect(world.its(LinkLookedAt).made()).toMatchObject({ kind: 'page', site: null, name });
  },
);

Then('the link is kept as {string}', (world: TFlowWorld, url: string) => {
  expect(world.its(LinkLookedAt).made()).toMatchObject({ url });
});

Then('it is no link', (world: TFlowWorld) => {
  expect(GivenLink.in(world.its(LinkLookedAt).given)).toBeNull();
});

Then('whoever gave it is told {string}', (world: TFlowWorld, words: string) => {
  expect(() => GivenLink.read(world.its(LinkLookedAt).given)).toThrow(words);
});

// The repository that it is of. Those on the board go by their folder.

Then(
  'the link is of the repository {string}, which on the board is {string}',
  (world: TFlowWorld, name: string, folder: string) => {
    expect(world.its(LinkLookedAt).made()).toMatchObject({ repository: { name, known: [folder] } });
  },
);

Then(
  'the link is of the repository {string}, which is not on the board',
  (world: TFlowWorld, name: string) => {
    expect(world.its(LinkLookedAt).made()).toMatchObject({ repository: { name, known: [] } });
  },
);
