import type { Entry, EntryOf } from '@t-flow/contract';

/** The agent's own todo list, as the strip and the Details tab show it. */
export interface TodoList {
  items: EntryOf<'todos'>['items'];
  done: number;
  total: number;
  /** The item the agent is on, or the next one. */
  now: string | null;
  /** `Todo 4/7: Cap a replay at 500 deliveries` */
  name: string;
}

/** The newest todo list among a session's entries. `null`: the agent has written none. */
export function todoListOf(entries: Entry[]): TodoList | null {
  const lists = entries.filter((entry): entry is EntryOf<'todos'> => entry.kind === 'todos');
  const items = lists.at(-1)?.items;
  if (!items || items.length === 0) return null;
  const done = items.filter((item) => item.state === 'done').length;
  const current = items.find((item) => item.state === 'current');
  const now = (current ?? items.find((item) => item.state === 'pending'))?.text ?? null;
  const count = `Todo ${done}/${items.length}`;
  return { items, done, total: items.length, now, name: now ? `${count}: ${now}` : count };
}
