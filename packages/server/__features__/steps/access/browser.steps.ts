import { ApiClient } from '@t-flow/testing/api/api-client';
import type { Project } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { filledIn } from '../starting/filled-in.js';
import { Answers } from './answers.js';

// A browser that opens an address of T-Flow, and what it is given there. A slash between two words offers a
// choice in a step.

/** The address that T-Flow had the browser open at its first start. */
class OpenedAddress {
  address = '';

  get pass(): string {
    return new URL(this.address).searchParams.get('pass') ?? '';
  }

  /** What a browser asks T-Flow for. */
  get path(): string {
    const { pathname, search } = new URL(this.address);
    return `${pathname}${search}`;
  }
}

Given(
  'T-Flow was started with "t-flow start", and had the browser open an address',
  async (world: TFlowWorld) => {
    world.startsWith({ opensBrowser: true });
    const { project } = await world.tFlow();
    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [address = ''] = await project.addressesOpened();
    world.its(OpenedAddress).address = address;
  },
);

Given('T-Flow was started with "t-flow start --no-open"', async (world: TFlowWorld) => {
  world.startsWith({ opensBrowser: false });
  await world.tFlow();
});

async function opens(world: TFlowWorld, path: string): Promise<void> {
  await world.tFlow();
  await world.its(Answers).ask(await filledIn(world, path), { withKey: false });
}

When('a browser without the key opens/opened {string}', opens);

When('a/another browser without the key opens/opened that address', (world: TFlowWorld) =>
  opens(world, world.its(OpenedAddress).path),
);

// What it is given

/** The cookie that the last answer gives, and what that says of itself. `null`: it gives none. */
function cookieIn(world: TFlowWorld): { cookie: string; says: string[] } | null {
  const given = world.its(Answers).last.headers['set-cookie'] ?? [];
  if (given.length > 1) throw new Error(`The browser was given ${given.length} cookies.`);
  const [header] = given;
  if (header === undefined) return null;
  const [cookie = '', ...says] = header.split('; ');
  return { cookie, says };
}

async function isGivenTheKey(world: TFlowWorld): Promise<string[]> {
  const { server } = await world.tFlow();
  const given = cookieIn(world);
  expect(given?.cookie).toBe(`t-flow-key-${new URL(server.url).port}=${server.key}`);
  return given?.says ?? [];
}

Then("it is given the key in the cookie of T-Flow's port", async (world: TFlowWorld) => {
  await isGivenTheKey(world);
});

/** This, in any order, and nothing else. */
Then(
  "it is given the key in the cookie of T-Flow's port, which says of itself:",
  async (world: TFlowWorld, table: DataTable) => {
    const says = await isGivenTheKey(world);
    expect(says.sort()).toEqual(table.raw().flat().sort());
  },
);

Then('it is given no cookie', (world: TFlowWorld) => {
  expect(cookieIn(world)).toBeNull();
});

/** Not that it is to be kept for a while: the browser may store nothing of it at all. */
Then(
  'it is sent on to {string} of T-Flow, and keeps nothing of that answer',
  async (world: TFlowWorld, path: string) => {
    const { server } = await world.tFlow();
    const { status, headers } = world.its(Answers).last;
    expect({ status, location: headers.location, kept: headers['cache-control'] }).toEqual({
      status: 303,
      location: `${server.url}${path}`,
      kept: 'no-store',
    });
  },
);

When('it asks for the repository with the cookie that it was given', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  const [name = '', value = ''] = cookieIn(world)?.cookie.split('=') ?? [];
  const browser = new ApiClient({ url: server.url, cookie: { name, value } });
  await world.request.send(browser.project());
});

Then('T-Flow tells it of quietloop\\/switchyard', async (world: TFlowWorld) => {
  const { directory } = (await world.repository()).project;
  const told: Pick<Project, 'repository' | 'directory'> = {
    repository: 'quietloop/switchyard',
    directory,
  };
  expect(world.request.answer).toMatchObject(told);
});

// The address that T-Flow had the browser open

Then(
  'that address is {string}, with a pass of 32 bytes',
  async (world: TFlowWorld, address: string) => {
    const opened = world.its(OpenedAddress);
    expect(opened.address).toBe((await filledIn(world, address)).replace('{pass}', opened.pass));
    expect(opened.pass).toMatch(/^[\w-]+$/);
    expect(Buffer.from(opened.pass, 'base64url')).toHaveLength(32);
  },
);

Then('that address does not hold the key', async (world: TFlowWorld) => {
  expect(world.its(OpenedAddress).address).not.toContain((await world.tFlow()).server.key);
});

Then('T-Flow did not print the pass', async (world: TFlowWorld) => {
  const { pass } = world.its(OpenedAddress);
  expect(pass).not.toBe('');
  expect((await world.tFlow()).server.output).not.toContain(pass);
});

Then('T-Flow has had the browser open nothing', async (world: TFlowWorld) => {
  expect(await (await world.repository()).project.addressesOpened()).toEqual([]);
});
