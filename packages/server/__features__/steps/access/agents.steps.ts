import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

// An agent that looks for the key of T-Flow in what it has, and approves work with what it finds.

/** The key for turns, as a shell reads it out of the file that it is told of. */
const TURN_KEY = `$(sed -n 's/.*"turnKey": "\\(.*\\)".*/\\1/p' "$T_FLOW_SERVER_FILE")`;

/** What the shell of an agent wrote last. */
class Shell {
  answer = '';
  private count = 0;

  constructor(private readonly world: TFlowWorld) {}

  /** Runs a command in the shell of the agent, and gives what that printed once it has ended. */
  async prints(command: string): Promise<string> {
    const { agents, works } = await this.world.tFlow();
    const { work } = this.world;
    this.count += 1;
    const file = `printed-${this.count}.txt`;
    await agents.of(work).shell(`(${command}) > being-printed; mv being-printed ${file}`);
    let printed = '';
    await expect
      .poll(async () => {
        printed = await works.file(work, file).catch(() => '');
        return printed;
      })
      .not.toBe('');
    return printed;
  }
}

Then('the key is in nothing that its agent was told', async (world: TFlowWorld) => {
  const { agents, server } = await world.tFlow();
  const told = await agents.of(world.work).told();
  expect(told.length).toBeGreaterThan(0);
  expect(told.join('\n')).not.toContain(server.key);
});

Then(
  'the environment of its shell says which work it is of, and does not hold the key',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    const environment = await world.its(Shell).prints('env');
    expect(environment.split('\n')).toContain(`T_FLOW_WORK=${world.work.id}`);
    expect(environment).not.toContain(server.key);
  },
);

Then(
  'the file that its shell is told of the server is there, and does not hold the key',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    const file = await world.its(Shell).prints('cat "$T_FLOW_SERVER_FILE"');
    expect(JSON.parse(file)).toMatchObject({ url: server.url });
    expect(file).not.toContain(server.key);
  },
);

/** What the shell shows of itself with its request, as arguments of `curl`. */
const SHOWN: Record<string, (cookieName: string) => string> = {
  'no key': () => '',
  'the key for turns': () => `-H "authorization: Bearer ${TURN_KEY}"`,
  'the key for turns, in the cookie': (name) => `-H "cookie: ${name}=${TURN_KEY}"`,
};

for (const [what, shown] of Object.entries(SHOWN)) {
  When(
    `its agent has its shell approve {string}, and shows ${what}`,
    async (world: TFlowWorld, title: string) => {
      const { server } = await world.tFlow();
      const approve = `${server.url}/api/work/${world.work.called(title)}/approve`;
      const command = `curl -s -X POST ${shown(server.cookie.name)} ${approve}`;
      const shell = world.its(Shell);
      if (what !== 'no key')
        expect(await shell.prints(`echo ${TURN_KEY}`)).toMatch(/^[\w-]{43}\n$/);
      shell.answer = await shell.prints(command);
    },
  );
}

Then('its shell is answered with the code {string}', (world: TFlowWorld, code: string) => {
  expect(JSON.parse(world.its(Shell).answer)).toMatchObject({ error: { code } });
});
