import type { Entry, EntryOf, Marker } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { lineIn, SessionLines } from './session-lines.js';

// The transcript of a piece of work, line by line, as T-Flow gives it when it is asked for the session.

/** Every line of it. */
Then('the session has these lines, and no other:', async (world: TFlowWorld, table: DataTable) => {
  const lines = await world.its(SessionLines).all();
  expect(lines.map((line) => lineIn(table, line))).toEqual(table.hashes());
});

/** As many of its last lines as the table has rows. */
Then('the session ends with this/these line(s):', async (world: TFlowWorld, table: DataTable) => {
  const rows = table.hashes();
  const lines = (await world.its(SessionLines).all()).slice(-rows.length);
  expect(lines.map((line) => lineIn(table, line))).toEqual(rows);
});

/** All that it said, whatever else is between. */
Then(
  'the session has what the agent said, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const said = await world.its(SessionLines).only('text');
    expect(said.map(({ text }) => text)).toEqual(table.raw().flat());
  },
);

/** The newest one there is. The words of the human stand with their decision. */
async function noteOf(world: TFlowWorld, marker: Marker): Promise<string | null | undefined> {
  const marks = await world.its(SessionLines).only('marker');
  return marks.findLast((mark) => mark.marker === marker)?.note;
}

Then(
  'the approval in the session has the note {string}',
  async (world: TFlowWorld, note: string) => {
    expect(await noteOf(world, 'approved')).toBe(note);
  },
);

Then(
  'the request for changes in the session has the note {string}',
  async (world: TFlowWorld, note: string) => {
    expect(await noteOf(world, 'changes-requested')).toBe(note);
  },
);

// Tool calls

/** What a tool call says, with nothing left out: the rows of a scenario that names less have to be all there is. */
function callIn(entry: EntryOf<'tool'>): Record<string, string> {
  const { tool, title, state, result, output, diff } = entry;
  const told = { call: `${tool} ${title}`, state, result, output, diff };
  return Object.fromEntries(
    Object.entries(told).flatMap(([what, value]) => (value === null ? [] : [[what, value]])),
  );
}

const rowsOf = (table: DataTable) =>
  Object.fromEntries(table.raw().map(([what = '', value = '']) => [what, value]));

function toolCall(entry: Entry): EntryOf<'tool'> {
  if (entry.kind !== 'tool') throw new Error('That line is no tool call.');
  return entry;
}

/** What the table leaves out, such as a result, the line does not have. */
Given(
  'the session has one line for that call, which says:',
  async (world: TFlowWorld, table: DataTable) => {
    const lines = world.its(SessionLines);
    const calls = await lines.only('tool');
    expect(calls.map(callIn)).toEqual([rowsOf(table)]);
    for (const call of calls) lines.pointAt(call);
  },
);

Then(
  'the same line now says, and there is no other for that call:',
  async (world: TFlowWorld, table: DataTable) => {
    const lines = world.its(SessionLines);
    expect(callIn(toolCall(await lines.thatLine()))).toEqual(rowsOf(table));
    expect(await lines.only('tool')).toHaveLength(1);
  },
);

Then(
  'the session has one line for that call, with the result {string} and this diff:',
  async (world: TFlowWorld, result: string, diff: DocString) => {
    const calls = await world.its(SessionLines).only('tool');
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ state: 'done', result, diff: `${diff}` });
  },
);

/** Every call there is, of the agent and of its subagents, in the order in which they began. `result`: if asked. */
Then(
  'the tool calls of the session stand like this:',
  async (world: TFlowWorld, table: DataTable) => {
    const [columns = []] = table.raw();
    const asksForResult = columns.includes('result');
    const calls = await world.its(SessionLines).only('tool');
    expect(
      calls.map(({ tool, title, state, result }) => ({
        call: `${tool} ${title}`,
        state,
        ...(asksForResult && { result: result ?? '' }),
      })),
    ).toEqual(table.hashes());
  },
);

/** Each call, and the call that it says it was made inside of. Empty: it was made by the agent itself. */
Then('the session has these tool calls:', async (world: TFlowWorld, table: DataTable) => {
  const calls = await world.its(SessionLines).only('tool');
  const nameOf = ({ tool, title }: EntryOf<'tool'>) => `${tool} ${title}`;
  const outerOf = ({ parent }: EntryOf<'tool'>) => {
    if (parent === null) return '';
    const outer = calls.find(({ id }) => id === parent);
    return outer ? nameOf(outer) : 'a call that is not there';
  };
  expect(calls.map((call) => ({ call: nameOf(call), 'made inside of': outerOf(call) }))).toEqual(
    table.hashes(),
  );
});

// Its thoughts, its todo list and its handoff

Then(
  'the session has one thought, which took {int} seconds: {string}',
  async (world: TFlowWorld, seconds: number, text: string) => {
    const thoughts = await world.its(SessionLines).only('thinking');
    expect(thoughts.map((thought) => ({ seconds: thought.seconds, text: thought.text }))).toEqual([
      { seconds, text },
    ]);
  },
);

/** Every list there is, each in a row: its items in their order, by what became of them. */
Then('the session has these todo lists:', async (world: TFlowWorld, table: DataTable) => {
  const lists = await world.its(SessionLines).only('todos');
  const inState = (items: EntryOf<'todos'>['items'], state: string) =>
    items
      .filter((item) => item.state === state)
      .map(({ text }) => text)
      .join(', ');
  expect(
    lists.map(({ items }) => ({
      done: inState(items, 'done'),
      current: inState(items, 'current'),
      pending: inState(items, 'pending'),
    })),
  ).toEqual(table.hashes());
});

Then('that line leads to the handoff that waits to be judged', async (world: TFlowWorld) => {
  const handedOver = (await world.its(SessionLines).only('handoff')).at(-1);
  const { handoff } = await world.workNow();
  expect(handoff).not.toBeNull();
  expect(handedOver?.handoff).toBe(handoff?.id);
});

// Reading a part of it

/** The lines that a reader got who asked for a part of the session. */
class PartRead {
  private given: Entry[] | null = null;

  constructor(private readonly world: TFlowWorld) {}

  get lines(): Entry[] {
    if (this.given === null) throw new Error('Nobody was given any part of a session.');
    return this.given;
  }

  /** `after`: the number of the last line that the reader has. */
  async read(work: string, after: number): Promise<void> {
    const { api } = await this.world.tFlow();
    this.given = (await api.session(work, { after })).entries;
  }
}

When(
  'the session is read from after the line {string}',
  async (world: TFlowWorld, words: string) => {
    const said = (await world.its(SessionLines).only('text')).find(({ text }) => text === words);
    if (!said) throw new Error(`The agent never said "${words}".`);
    await world.request.send(world.its(PartRead).read(world.work.id, said.seq));
  },
);

When('the session is read from after its last line', async (world: TFlowWorld) => {
  const last = (await world.its(SessionLines).all()).at(-1);
  if (!last) throw new Error('The session has no lines.');
  await world.request.send(world.its(PartRead).read(world.work.id, last.seq));
});

When('the session of work that does not exist is read', async (world: TFlowWorld) => {
  await world.request.send(world.its(PartRead).read('no-such-work', 0));
});

Then('the reader gets these lines, and no other:', (world: TFlowWorld, table: DataTable) => {
  const { lines } = world.its(PartRead);
  expect(lines.map((line) => lineIn(table, line))).toEqual(table.hashes());
});

Then('the reader gets no lines', (world: TFlowWorld) => {
  expect(world.its(PartRead).lines).toEqual([]);
});
