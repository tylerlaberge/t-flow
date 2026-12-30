import type { Entry, EntryOf, Marker } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { DataTable } from 'quickpickle';

/** What a line of a session tells, in the words of a scenario. */
const WHAT: Record<Exclude<Entry['kind'], 'marker'> | Marker, string> = {
  added: 'the work was added',
  'step-started': 'the step began',
  approved: 'the human approved',
  'changes-requested': 'the human asked for changes',
  paused: 'the human paused the work',
  resumed: 'the human resumed the work',
  interrupted: 'the human interrupted the agent',
  'server-restarted': 'the server restarted',
  'limit-reached': 'a limit was reached',
  'limit-reset': 'the limit was reset',
  failed: 'the agent failed',
  retried: 'the human retried the work',
  done: 'the work was done',
  instruction: 'the agent was told what to do',
  message: 'the human wrote',
  text: 'the agent said',
  thinking: 'the agent thought',
  tool: 'the agent made a tool call',
  todos: 'the agent wrote a todo list',
  handoff: 'the agent handed over',
  question: 'the agent asked',
};

/** The words of a line: what was said, written or called, or the note that the human decided with. */
function wordsOf(entry: Entry): string {
  switch (entry.kind) {
    case 'instruction':
    case 'message':
    case 'text':
      return entry.text;
    case 'thinking':
      return entry.text ?? '';
    case 'tool':
      return `${entry.tool} ${entry.title}`;
    case 'todos':
      return entry.items.map(({ text }) => text).join(', ');
    case 'handoff':
      return entry.title;
    case 'question':
      return entry.question.question;
    case 'marker':
      return entry.note ?? '';
    default:
      return entry satisfies never;
  }
}

/** What a line says in the columns that a table has. A cell is empty where it says nothing. */
export function lineIn(table: DataTable, entry: Entry): Record<string, string> {
  const told = new Map([
    ['no.', `${entry.seq}`],
    ['what', WHAT[entry.kind === 'marker' ? entry.marker : entry.kind]],
    ['words', wordsOf(entry)],
    ['cycle', `${entry.cycle}`],
    ['stage', entry.stage ?? ''],
    ['step', entry.step ?? ''],
  ]);
  const [columns = []] = table.raw();
  return Object.fromEntries(
    columns.map((column) => {
      const value = told.get(column);
      if (value === undefined) throw new Error(`A line of a session has no "${column}".`);
      return [column, value];
    }),
  );
}

/** The lines of a session that are of one kind, in their order. */
export function only<Kind extends Entry['kind']>(
  entries: readonly Entry[],
  kind: Kind,
): EntryOf<Kind>[] {
  return entries.filter((entry): entry is EntryOf<Kind> => entry.kind === kind);
}

/** The session of the work that was spoken of last, as T-Flow gives it when it is asked anew. */
export class SessionLines {
  /** The id of the line that a step pointed at: "that line", for the steps after it. */
  private pointedAt: string | null = null;

  constructor(private readonly world: TFlowWorld) {}

  async all(): Promise<Entry[]> {
    const { api } = await this.world.tFlow();
    return (await api.session(this.world.work.id)).entries;
  }

  async only<Kind extends Entry['kind']>(kind: Kind): Promise<EntryOf<Kind>[]> {
    return only(await this.all(), kind);
  }

  pointAt(entry: Entry): void {
    this.pointedAt = entry.id;
  }

  /** "That line", as it is now. */
  async thatLine(): Promise<Entry> {
    if (this.pointedAt === null) throw new Error('No step before this one points at a line.');
    const line = (await this.all()).find(({ id }) => id === this.pointedAt);
    if (!line) throw new Error('That line is not in the session any more.');
    return line;
  }
}
