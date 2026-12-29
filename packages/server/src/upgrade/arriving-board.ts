import { createHash } from 'node:crypto';
import type { SQLInputValue } from 'node:sqlite';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { z } from 'zod';
import { readWork } from '../board/work.repository.js';
import { OpenQuestionSchema } from '../board/work.schema.js';
import { FlowCourse } from '../flows/flow-course.js';
import type { BoardToCheck } from '../repositories/register.repository.js';
import { type EntryBody, EntryBodySchema } from '../session/entry.schema.js';
import type { Database } from '../store/database.js';
import type { IdGenerator } from '../system/id-generator.js';
import { inOneLine } from '../text/in-one-line.js';
import { Instructions } from '../work/instructions.js';
import type { WorkRecord } from '../work/work-record.js';
import { CannotTakeBoard } from './cannot-take-board.js';
import { withNewPlaces } from './moved-paths.js';
import { rehearse } from './rehearsal.js';

type Row = Record<string, SQLInputValue>;

/**
 * The ids T-Flow makes. They are names of folders as well, and many a disk takes two that differ only
 * in the case of a letter for one: so none has a capital.
 */
const Id = z.string().regex(/^[a-z0-9-]{1,64}$/);
const Commit = z.string().regex(/^[0-9a-f]{40,64}$/);
/** A branch as git may be given it: never an option, and one word. */
const Branch = z.string().regex(/^(?!-)[^\s~^:?*[\\]+$/);

/** A time as T-Flow writes one. Times are compared as text, so no other way to write one will do. */
const Moment = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);

/**
 * Numbers that T-Flow adds to, or adds up. SQLite holds larger ones than JavaScript can, and one that
 * is too large to read is on the board for good. So each is far from that, and so is what an old
 * board has of them together.
 */
const Count = z.number().int().min(0).max(1e9);
const MOST_SPENT = 1e13;
const Cost = z.number().min(0).max(MOST_SPENT);
const Spent = z.object({
  work_id: Id,
  at: Moment,
  input_tokens: Cost,
  output_tokens: Cost,
  cost_usd: Cost,
});
const WorkNumbers = z.object({
  cycle: Count,
  queue_ticket: z.number().nullable(),
  input_tokens: Cost,
  output_tokens: Cost,
  cost_usd: Cost,
  context_tokens: Cost.nullable(),
  context_window: Cost.nullable(),
  added_at: Moment,
  done_at: Moment.nullable(),
  needs_you_since: Moment.nullable(),
});

/**
 * The rows that belong to work of the board. By the sign, SQLite reads the table from one end to the
 * other. It would go by the index of the work else, and sort all of it first while everybody waits.
 */
const OF_ITS_WORK = '+work_id IN (SELECT id FROM work)';

/** After how many rows whoever else waits gets a turn: one server serves every repository. */
const ROWS_AT_ONCE = 200;

/** The columns of work that an old board has, once it is brought up to date. */
const WORK_BEFORE =
  'id, title, description, note, source, links, flow, state, cycle, position, step_times, sent_back, gate_handoff, question, briefing, briefing_holds_outside_text, failure, said, command, resumed, plan_limit, queue_ticket, branch, base_commit, worktree, model_picked, model_running, input_tokens, output_tokens, cost_usd, context_tokens, context_window, agent_reference, added_at, done_at, needs_you_since';

const WORK = `${WORK_BEFORE}, notice`;

/** The tables of a board, with their columns, in the order their rows can be put in. */
const TABLES = {
  work: WORK,
  entries: 'id, work_id, seq, at, cycle, stage, step, body, call, handoff_id',
  handoffs:
    'id, work_id, at, cycle, stage, step, title, brief, summary, links, attachments, decision',
  attachments: 'id, work_id, name, media_type, size, added_by, stage, cycle, caption, digest',
  messages: 'id, work_id, text, attachments, state',
  usage: 'work_id, at, input_tokens, output_tokens, cost_usd',
} as const;

type Table = keyof typeof TABLES;
const NAMES = Object.keys(TABLES).filter((name): name is Table => name in TABLES);

/** Those whose ids are the names of things on the whole board. */
const WITH_IDS = ['work', 'entries', 'handoffs', 'attachments', 'messages'] as const;

/** An attached file of the board, under the id it had and the one it gets. */
export interface ArrivingFile {
  was: string;
  id: string;
  name: string;
  /** Whether the human gave it, for the agent of its work to read. */
  isGiven: boolean;
}

/** Where an agent of the repository finds an attached file from now on. */
export type FilePlace = (file: { id: string; name: string }) => string;

/** What has to be known of the board that a board arrives at. */
export interface Arrival {
  /** `null`: everything keeps its id. Otherwise all of it gets new ones, being on the board already. */
  newIds: IdGenerator | null;
  /** The time it is. Nothing was done or spent after that. */
  now: string;
  /** Whether the worktree a row names is one of the repository's. */
  isOwn: WorktreeCheck;
  placeOf: FilePlace;
}

/** Whether the worktree a row names is one of the repository's. */
export type WorktreeCheck = (worktree: string) => Promise<boolean>;

/**
 * The rows of a board that a repository kept itself, made ready to be rows of the one board. They come
 * out of a file in the repository's git folder, so nothing in them is taken for more than it is:
 * every row belongs to a piece of work that comes along, a worktree is one of that repository, and
 * the files a handoff or a message names are those of its own work. Which repository they are in is
 * not theirs to say at all: that is written as they are taken in.
 */
export class ArrivingBoard {
  readonly files: ArrivingFile[] = [];
  works = 0;
  /** The names of the work that had a worktree, and comes without it. */
  readonly withoutWorktree: string[] = [];
  /** The id each thing gets in place of the one it had. */
  private readonly ids = new Map<string, string>();
  /** The work each attachment and each handoff belongs to, by the ids they had. */
  private readonly owners = new Map<string, string>();
  /** The files that the human gave with each piece of work, by their ids and with their names. */
  private readonly given = new Map<string, Map<string, string>>();
  private readonly instructions = new Instructions();

  constructor(
    private readonly old: Database,
    private readonly arriving: Database,
    private readonly arrival: Arrival,
  ) {}

  private get newIds(): IdGenerator | null {
    return this.arrival.newIds;
  }

  async make(): Promise<void> {
    // Nothing here outlives this: a server that is cut off begins anew. So no row waits for the disk.
    this.arriving.execute('PRAGMA foreign_keys = OFF; PRAGMA synchronous = OFF;');
    for (const { id, work_id } of this.old.each('SELECT id, work_id FROM handoffs')) {
      this.owners.set(`handoffs ${id}`, String(work_id));
    }
    const files = this.old.each('SELECT id, work_id, name, added_by FROM attachments');
    for (const { id, work_id, name, added_by } of files) {
      this.owners.set(`attachments ${id}`, String(work_id));
      if (added_by !== 'you') continue;
      const given = this.given.get(String(work_id)) ?? new Map<string, string>();
      this.given.set(String(work_id), given.set(String(id), String(name)));
    }
    await this.bringWork();
    await this.bringEach('handoffs', (row) => ({
      ...row,
      id: this.idOf(row.id),
      attachments: this.ownFiles(row.attachments, row.work_id),
    }));
    await this.bringEach('attachments', (row) => {
      const id = this.idOf(row.id);
      const isGiven = row.added_by === 'you';
      this.files.push({ was: String(row.id), id, name: String(row.name), isGiven });
      return { ...row, id };
    });
    await this.bringEach('messages', (row) => ({
      ...row,
      id: this.idOf(row.id),
      attachments: this.ownFiles(row.attachments, row.work_id),
    }));
    await this.bringEach('entries', (row) => ({
      ...row,
      id: this.idOf(row.id),
      body: this.bodyOf(row),
      handoff_id: this.ownHandoff(row.handoff_id, row.work_id),
    }));
    await this.bringEach('usage', (row) => this.spent(row));
    // Nothing was spent after now. A clock that was wrong once may say so, and somebody who lies.
    this.arriving.run('DELETE FROM usage WHERE at > ?', this.arrival.now);
    rehearse(this.arriving, '', ['']);
  }

  /** How much was spent so far, over every row. */
  private readonly sums = { input_tokens: 0, output_tokens: 0, cost_usd: 0 };

  private spent(row: Row): Row {
    const spent = Spent.safeParse(row);
    if (!spent.success) throw new CannotTakeBoard('what its work cost cannot be read');
    for (const what of ['input_tokens', 'output_tokens', 'cost_usd'] as const) {
      this.sums[what] += spent.data[what];
      if (this.sums[what] > MOST_SPENT) {
        throw new CannotTakeBoard('its work cost more than there can be');
      }
    }
    return spent.data;
  }

  private async bringWork(): Promise<void> {
    const { isOwn } = this.arrival;
    const taken = new Set<string>();
    const places = this.queue();
    for (const row of this.old.all(`SELECT ${WORK_BEFORE} FROM work ORDER BY seq`)) {
      const work = this.valid(row);
      const { worktree } = work;
      const comesAlong = worktree !== null && !taken.has(worktree) && (await isOwn(worktree));
      if (comesAlong) taken.add(worktree);
      else if (worktree !== null) this.withoutWorktree.push(work.title);
      const question = OpenQuestionSchema.nullable().parse(work.question);
      this.put('work', {
        ...(row as Row),
        id: this.idOf(row.id),
        worktree: comesAlong ? worktree : null,
        queue_ticket: places.get(row.id) ?? null,
        gate_handoff: this.ownHandoff(work.gateHandoff, row.id),
        question:
          question &&
          JSON.stringify({
            ...question,
            entry: question.entry && this.idOf(question.entry),
            answer: undefined,
          }),
        // An agent goes on with one piece of work: that which is on the board already.
        agent_reference: this.newIds === null ? work.agentReference : null,
        ...this.filesToldOf(work, String(row.id)),
      });
      this.works += 1;
    }
  }

  /**
   * What an agent hears of the files that the human gave with its work, which were in a folder of the
   * repository and are in another place now. What it has yet to be told says where they are. If it knew of
   * them before, it is told so with the next thing it hears.
   */
  private filesToldOf(work: WorkRecord, was: string): Row {
    const given = this.given.get(was) ?? new Map<string, string>();
    const toldNow = new Set<string>();
    const placeOf = (id: string) => {
      const name = given.get(id);
      if (name === undefined) return null;
      return { name, path: this.arrival.placeOf({ id: this.idOf(id), name }) };
    };
    const briefing =
      work.briefing &&
      withNewPlaces(work.briefing.text, (id) => {
        const place = placeOf(id);
        if (place) toldNow.add(id);
        return place;
      });
    const others = [...given.keys()].filter((id) => !toldNow.has(id));
    const moved = others.flatMap((id) => placeOf(id) ?? []);
    const hasMore = work.state !== 'done' && moved.length > 0;
    return {
      briefing,
      command: work.command && withNewPlaces(work.command, placeOf),
      notice: hasMore ? this.instructions.ofMovedFiles(moved) : null,
    };
  }

  /** The places in its queue, given out anew: first to last, from one on. */
  private queue(): Map<unknown, number> {
    const queued = "SELECT id FROM work WHERE state = 'queued' ORDER BY queue_ticket, seq";
    return new Map(this.old.all(queued).map(({ id }, index) => [id, index + 1]));
  }

  /** Every row of a table that belongs to work of this board, each as `change` makes it. */
  private async bringEach(table: Exclude<Table, 'work'>, change: (row: Row) => Row): Promise<void> {
    const found = this.old.each(
      `SELECT ${TABLES[table]} FROM ${table}${table === 'usage' ? '' : ` WHERE ${OF_ITS_WORK}`} ORDER BY rowid`,
    );
    const bring = (row: Record<string, unknown>) => {
      const { cycle = 0, seq = 0 } = row;
      if (!Count.safeParse(cycle).success || !Count.safeParse(seq).success) {
        throw new CannotTakeBoard('it holds a number that T-Flow never counted to');
      }
      this.put(table, { ...change(row as Row), work_id: this.idOf(row.work_id) });
    };
    /** Brings some in one transaction, which costs as much as bringing one does. False: there are no more. */
    const bringSome = () => {
      for (let brought = 0; brought < ROWS_AT_ONCE; brought += 1) {
        const next = found.next();
        if (next.done) return false;
        bring(next.value);
      }
      return true;
    };
    while (this.arriving.transaction(bringSome)) await nextTurn();
  }

  private put(table: Table, row: Row): void {
    const columns = TABLES[table].split(', ');
    const marks = columns.map(() => '?').join(', ');
    const values = columns.map((column) => row[column] ?? null);
    this.arriving.run(`INSERT INTO ${table} (${TABLES[table]}) VALUES (${marks})`, ...values);
  }

  /** The row as a piece of work, by the rules that the board reads its own by. */
  private valid(row: Record<string, unknown>) {
    try {
      Branch.parse(row.branch);
      Commit.parse(row.base_commit);
      WorkNumbers.parse(row);
      const work = readWork({ ...row, repository: '', over_limit: 0, notice: null });
      // Work is on a step of its flow until it is done, and on none from then on.
      if (work.position !== null) new FlowCourse(work.flow).at(work.position);
      if ((work.position === null) !== (work.state === 'done')) throw new Error('It is nowhere.');
      return work;
    } catch {
      throw new CannotTakeBoard(
        `it holds work that cannot be read: ${inOneLine(String(row.title))}`,
      );
    }
  }

  private idOf(value: unknown): string {
    const id = Id.safeParse(value);
    if (!id.success) throw new CannotTakeBoard('it holds an id that T-Flow never made');
    if (this.newIds === null) return id.data;
    const known = this.ids.get(id.data);
    if (known !== undefined) return known;
    const made = this.newIds.next();
    this.ids.set(id.data, made);
    return made;
  }

  private ownHandoff(handoff: unknown, work: unknown): string | null {
    if (typeof handoff !== 'string') return null;
    return this.owners.get(`handoffs ${handoff}`) === work ? this.idOf(handoff) : null;
  }

  private isOwnFile(file: string, work: unknown): boolean {
    return this.owners.get(`attachments ${file}`) === work;
  }

  private ownFiles(written: unknown, work: unknown): string {
    const named = z.array(z.string()).parse(JSON.parse(String(written)));
    return JSON.stringify(
      named.filter((file) => this.isOwnFile(file, work)).map((file) => this.idOf(file)),
    );
  }

  /**
   * What a line of a transcript says, with the ids in it as they are from now on. A line in a form
   * that is not known comes along as it is, and that transcript cannot be read, as before.
   */
  private bodyOf(row: Row): string {
    const written = String(row.body);
    const read = EntryBodySchema.safeParse(parsed(written));
    if (!read.success) return written;
    const body: EntryBody = read.data;
    if (body.kind === 'message') {
      const attachments = body.attachments
        .filter((file) => this.isOwnFile(file.id, row.work_id))
        .map((file) => {
          const id = this.idOf(file.id);
          return { ...file, id, url: `/api/attachments/${id}` };
        });
      return JSON.stringify({ ...body, attachments });
    }
    if (this.newIds === null) return written;
    if (body.kind === 'handoff') {
      return JSON.stringify({ ...body, handoff: this.idOf(body.handoff) });
    }
    if (body.kind === 'tool' && body.parent !== null) {
      return JSON.stringify({ ...body, parent: this.idOf(body.parent) });
    }
    return written;
  }
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Puts the rows of the board that is at hand as `arriving` among those of a repository, in one go.
 * Gives which rows say what its work cost.
 */
export function takeIn(board: Database, repository: string): BoardToCheck['spent'] {
  const after = lastSpent(board);
  board.run(
    `INSERT INTO work (${WORK}, repository) SELECT ${WORK.replace(
      'queue_ticket',
      // Behind the work that queues already, in the order they had among themselves.
      'queue_ticket + (SELECT COALESCE(MAX(queue_ticket), 0) FROM main.work)',
    ).replace(
      'agent_reference',
      'CASE WHEN agent_reference IN (SELECT agent_reference FROM main.work WHERE agent_reference IS NOT NULL) THEN NULL ELSE agent_reference END',
    )}, ? FROM arriving.work ORDER BY seq`,
    repository,
  );
  for (const table of NAMES) {
    if (table === 'work') continue;
    board.run(
      `INSERT INTO ${table} (${TABLES[table]}) SELECT ${TABLES[table]} FROM arriving.${table} ORDER BY rowid`,
    );
  }
  return { after, upTo: lastSpent(board) };
}

const lastSpent = (board: Database) =>
  z
    .object({ seq: z.number() })
    .parse(board.first('SELECT COALESCE(MAX(seq), 0) AS seq FROM main.usage')).seq;

/** Whether something that arrives has an id that is taken on the board. */
export function clashes(board: Database): boolean {
  // The folder of an uploaded file is named as that of an attached one is.
  const uploaded =
    'SELECT id FROM arriving.attachments WHERE id COLLATE NOCASE IN (SELECT id FROM main.uploads)';
  if (board.first(uploaded) !== undefined) return true;
  return WITH_IDS.some(
    (table) =>
      board.first(
        `SELECT a.id FROM arriving.${table} a WHERE a.id COLLATE NOCASE IN (SELECT id FROM main.${table}) LIMIT 1`,
      ) !== undefined,
  );
}

/**
 * A digest of the rows of a board, but for what is changed as it is taken in, and for what the work
 * cost, which is kept of work that is long removed and so is of no repository. `of`: the rows of one
 * repository, or `null` for all there are. Two that are the same hold the same.
 */
export async function digestOfRows(board: Database, of: string | null): Promise<string> {
  const hash = createHash('sha256');
  let rows = 0;
  for (const table of WITH_IDS) {
    const columns = TABLES[table].replace(', queue_ticket', '').replace(', agent_reference', '');
    // Read from one end to the other, as in `OF_ITS_WORK`.
    const work = table === 'work' ? '+id' : '+work_id';
    const where = of === null ? '' : `WHERE ${work} IN (SELECT id FROM work WHERE repository = ?)`;
    const values = of === null ? [] : [of];
    // In the order they were put in, which is the same here and there, and needs nothing to be sorted.
    for (const row of board.each(
      `SELECT ${columns} FROM ${table} ${where} ORDER BY rowid`,
      ...values,
    )) {
      hash.update(JSON.stringify(row));
      rows += 1;
      if (rows % ROWS_AT_ONCE === 0) await nextTurn();
    }
  }
  return hash.digest('hex');
}
