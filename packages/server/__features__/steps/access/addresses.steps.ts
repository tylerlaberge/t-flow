import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { filledIn } from '../starting/filled-in.js';
import { Answers } from './answers.js';

// What is asked of T-Flow by an address, and what comes with the answer.

const addressOf = (world: TFlowWorld, file: string) => world.its(AttachedFiles).called(file).url;

When(
  'a caller without the key asks for the address {string}',
  async (world: TFlowWorld, address: string) => {
    await world.tFlow();
    await world.its(Answers).ask(await filledIn(world, address), { withKey: false });
  },
);

When('a caller with the key asks for the address {string}', (world: TFlowWorld, address: string) =>
  world.its(Answers).ask(address, { withKey: true }),
);

When(
  'a caller without the key asks for the head of {string} alone',
  (world: TFlowWorld, address: string) =>
    world.its(Answers).ask(address, { withKey: false, method: 'HEAD' }),
);

When('a caller without the key asks for the stream of what changes', (world: TFlowWorld) =>
  world.its(Answers).ask('/api/events', { withKey: false }),
);

When(
  'a page of {string} in a browser without the key asks for the address {string}',
  (world: TFlowWorld, origin: string, address: string) =>
    world.its(Answers).ask(address, { withKey: false, headers: { origin } }),
);

When(
  'a page of {string} in a browser with the key asks for the address {string}',
  (world: TFlowWorld, origin: string, address: string) =>
    world.its(Answers).ask(address, { withKey: true, headers: { origin } }),
);

When(
  'a caller with the key asks for the script that the page of the app names',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const script = /src="(\/assets\/[^"]+\.js)"/.exec((await api.page()).body)?.[1];
    if (!script) throw new Error('The page names no built script.');
    await world.its(Answers).ask(script, { withKey: true });
  },
);

// A file that is attached

When('a caller without the key asks for the file {string}', (world: TFlowWorld, name: string) =>
  world.its(Answers).ask(addressOf(world, name), { withKey: false }),
);

When('a caller with the key asks for the file {string}', (world: TFlowWorld, name: string) =>
  world.its(Answers).ask(addressOf(world, name), { withKey: true }),
);

When('a caller with the key asks for all of the file {string}', (world: TFlowWorld, name: string) =>
  world.its(Answers).ask(addressOf(world, name), { withKey: true }),
);

When(
  'a caller with the key asks for {string} of the file {string}',
  (world: TFlowWorld, range: string, name: string) =>
    world.its(Answers).ask(addressOf(world, name), { withKey: true, headers: { range } }),
);

// The answer

Then('T-Flow answers with the status {int}', (world: TFlowWorld, status: number) => {
  expect(world.its(Answers).last.status).toBe(status);
});

Then(
  'T-Flow answers with the status {int} and the code {string}, as JSON',
  (world: TFlowWorld, status: number, code: string) => {
    const { last } = world.its(Answers);
    expect(last.status).toBe(status);
    expect(last.headers['content-type']).toContain('application/json');
    expect(JSON.parse(last.body)).toMatchObject({ error: { code } });
  },
);

Then(
  'T-Flow answers with the page of the app, just as it does to who has the key',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const { status, headers, body } = world.its(Answers).last;
    expect({ status, contentType: headers['content-type'], body }).toEqual(await api.page('/'));
    expect(status).toBe(200);
    expect(body).toContain('<title>T-Flow</title>');
  },
);

Then('the answer is said to be {string}', (world: TFlowWorld, mediaType: string) => {
  const [said] = (world.its(Answers).last.headers['content-type'] ?? '').split(';');
  expect(said).toBe(mediaType);
});

Then('the browser is told this with the answer:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(Answers).last.headers).toMatchObject(table.rowsHash());
});

/** What the policy of the last answer allows, by the name of each rule. */
function policyOf(world: TFlowWorld): Record<string, string> {
  const header = world.its(Answers).last.headers['content-security-policy'];
  if (typeof header !== 'string') throw new Error('The answer has not just one policy.');
  return Object.fromEntries(
    header.split(';').map((rule) => {
      const [name = '', ...allowed] = rule.trim().split(' ');
      return [name, allowed.join(' ')];
    }),
  );
}

Then(
  'the policy of the answer has these rules, among others:',
  (world: TFlowWorld, table: DataTable) => {
    expect(policyOf(world)).toMatchObject(table.rowsHash());
  },
);

Then(
  'the policy of the answer has these rules, and no other:',
  (world: TFlowWorld, table: DataTable) => {
    expect(policyOf(world)).toEqual(table.rowsHash());
  },
);
