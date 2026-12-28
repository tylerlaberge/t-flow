import type { SQLInputValue } from 'node:sqlite';
import type { WorkState } from '@t-flow/contract';
import { z } from 'zod';
import { FlowSchema } from '../flows/flow.schema.js';
import type { Database } from '../store/database.js';
import { flagColumn, jsonColumn } from '../store/json-column.js';
import type { WorkRecord } from '../work/work-record.js';
import type { Workspace } from '../workspace/workspace.js';
import {
  OpenQuestionSchema,
  PullRequestSchema,
  SentBackSchema,
  StepTimesSchema,
  WorkSourceSchema,
  WorkStateSchema,
} from './work.schema.js';

const WorkRow = z
  .object({
    id: z.string(),
    repository: z.string(),
    title: z.string(),
    description: z.string(),
    note: z.string().nullable(),
    source: jsonColumn(WorkSourceSchema),
    flow: jsonColumn(FlowSchema),
    state: WorkStateSchema,
    cycle: z.number(),
    position: z.number().nullable(),
    step_times: jsonColumn(StepTimesSchema),
    sent_back: jsonColumn(SentBackSchema).nullable(),
    gate_handoff: z.string().nullable(),
    question: jsonColumn(OpenQuestionSchema).nullable(),
    briefing: z.string().nullable(),
    briefing_holds_outside_text: flagColumn,
    notice: z.string().nullable(),
    failure: z.string().nullable(),
    said: z.string().nullable(),
    command: z.string().nullable(),
    resumed: flagColumn,
    over_limit: flagColumn,
    plan_limit: z.enum(['waits', 'tries']).nullable(),
    queue_ticket: z.number().nullable(),
    branch: z.string(),
    base_commit: z.string(),
    worktree: z.string().nullable(),
    pull_request: jsonColumn(PullRequestSchema).nullable(),
    model_picked: z.string().nullable(),
    model_running: z.string().nullable(),
    input_tokens: z.number(),
    output_tokens: z.number(),
    cost_usd: z.number(),
    context_tokens: z.number().nullable(),
    context_window: z.number().nullable(),
    agent_reference: z.string().nullable(),
    added_at: z.string(),
    done_at: z.string().nullable(),
    needs_you_since: z.string().nullable(),
  })
  .transform(
    (row): WorkRecord => ({
      id: row.id,
      repository: row.repository,
      title: row.title,
      description: row.description,
      note: row.note,
      source: row.source,
      flow: row.flow,
      state: row.state,
      cycle: row.cycle,
      position: row.position,
      stepTimes: row.step_times,
      sentBack: row.sent_back,
      gateHandoff: row.gate_handoff,
      question: row.question,
      briefing:
        row.briefing === null
          ? null
          : { text: row.briefing, holdsOutsideText: row.briefing_holds_outside_text },
      notice: row.notice,
      failure: row.failure,
      said: row.said,
      command: row.command,
      resumed: row.resumed,
      overLimit: row.over_limit,
      planLimit: row.plan_limit,
      queueTicket: row.queue_ticket,
      branch: row.branch,
      baseCommit: row.base_commit,
      worktree: row.worktree,
      pullRequest: row.pull_request,
      modelPicked: row.model_picked,
      modelRunning: row.model_running,
      usage: {
        inputTokens: row.input_tokens,
        outputTokens: row.output_tokens,
        costUsd: row.cost_usd,
      },
      context:
        row.context_tokens === null || row.context_window === null
          ? null
          : { tokens: row.context_tokens, window: row.context_window },
      agentReference: row.agent_reference,
      addedAt: row.added_at,
      doneAt: row.done_at,
      needsYouSince: row.needs_you_since,
    }),
  );

/** Reads a row as a piece of work, or throws when it is none. */
export function readWork(row: unknown): WorkRecord {
  return WorkRow.parse(row);
}

/** Each column of a piece of work, with the value a record holds for it. */
const COLUMNS: Record<string, (work: WorkRecord) => SQLInputValue> = {
  id: (work) => work.id,
  repository: (work) => work.repository,
  title: (work) => work.title,
  description: (work) => work.description,
  note: (work) => work.note,
  source: (work) => JSON.stringify(work.source),
  flow: (work) => JSON.stringify(work.flow),
  state: (work) => work.state,
  cycle: (work) => work.cycle,
  position: (work) => work.position,
  step_times: (work) => JSON.stringify(work.stepTimes),
  sent_back: (work) => jsonOrNull(work.sentBack),
  gate_handoff: (work) => work.gateHandoff,
  question: (work) => jsonOrNull(work.question),
  briefing: (work) => work.briefing?.text ?? null,
  briefing_holds_outside_text: (work) => (work.briefing?.holdsOutsideText ? 1 : 0),
  notice: (work) => work.notice,
  failure: (work) => work.failure,
  said: (work) => work.said,
  command: (work) => work.command,
  resumed: (work) => (work.resumed ? 1 : 0),
  over_limit: (work) => (work.overLimit ? 1 : 0),
  plan_limit: (work) => work.planLimit,
  queue_ticket: (work) => work.queueTicket,
  branch: (work) => work.branch,
  base_commit: (work) => work.baseCommit,
  worktree: (work) => work.worktree,
  pull_request: (work) => jsonOrNull(work.pullRequest),
  model_picked: (work) => work.modelPicked,
  model_running: (work) => work.modelRunning,
  input_tokens: (work) => work.usage.inputTokens,
  output_tokens: (work) => work.usage.outputTokens,
  cost_usd: (work) => work.usage.costUsd,
  context_tokens: (work) => work.context?.tokens ?? null,
  context_window: (work) => work.context?.window ?? null,
  agent_reference: (work) => work.agentReference,
  added_at: (work) => work.addedAt,
  done_at: (work) => work.doneAt,
  needs_you_since: (work) => work.needsYouSince,
};

/** Whether a piece of work is in one of the repositories that are given as a JSON list. */
const IS_OF_THESE = 'repository IN (SELECT value FROM json_each(?))';

const NAMES = Object.keys(COLUMNS);
const INSERT = `INSERT INTO work (${NAMES.join(', ')}) VALUES (${NAMES.map(() => '?').join(', ')})`;
const UPDATE = `UPDATE work SET ${NAMES.map((name) => `${name} = ?`).join(', ')} WHERE id = ?`;
const SELECT = `SELECT ${NAMES.join(', ')} FROM work`;

function jsonOrNull(value: object | null): string | null {
  return value === null ? null : JSON.stringify(value);
}

/**
 * Oldest first. The work of a repository may have come to the board long after it was added, so that
 * is told by when it was added, and by the order of the rows for what was added at once.
 */
const OLDEST_FIRST = 'ORDER BY added_at, seq';

/**
 * Every piece of work on the board, in the order it was added.
 *
 * Whatever counts agents, starts them or sets work going asks for the work of some repositories, and
 * says which: those that agents run in now. The work of any other is left alone.
 */
export class WorkRepository {
  constructor(private readonly database: Database) {}

  insert(work: WorkRecord): void {
    this.database.run(INSERT, ...this.valuesOf(work));
  }

  update(work: WorkRecord): void {
    this.database.run(UPDATE, ...this.valuesOf(work), work.id);
  }

  /** Removes a piece of work, and with it its transcript, handoffs, attachments and messages. */
  delete(id: string): void {
    this.database.run('DELETE FROM work WHERE id = ?', id);
  }

  find(id: string): WorkRecord | undefined {
    return this.read('WHERE id = ?', id)[0];
  }

  all(): WorkRecord[] {
    return this.read(OLDEST_FIRST);
  }

  /** The work of a repository, oldest first. */
  ofRepository(repository: string): WorkRecord[] {
    return this.read(`WHERE repository = ? ${OLDEST_FIRST}`, repository);
  }

  /** The work of these repositories that is not done, oldest first: what is taken up when they are. */
  unfinished(repositories: readonly string[]): WorkRecord[] {
    return this.readOf(repositories, "state <> 'done'", OLDEST_FIRST);
  }

  /** The work of these repositories that is in any of these states, oldest first. */
  inStates(repositories: readonly string[], states: readonly WorkState[]): WorkRecord[] {
    const marks = states.map(() => '?').join(', ');
    return this.readOf(repositories, `state IN (${marks})`, OLDEST_FIRST, ...states);
  }

  /** The work of these repositories that waits for a free agent, in the order it starts. */
  queue(repositories: readonly string[]): WorkRecord[] {
    return this.readOf(repositories, "state = 'queued'", 'ORDER BY queue_ticket, seq');
  }

  /** The work of these repositories whose agent waits for a limit of the plan to reset, oldest first. */
  heldUp(repositories: readonly string[]): WorkRecord[] {
    return this.readOf(repositories, "plan_limit = 'waits'", OLDEST_FIRST);
  }

  /**
   * The branches of the unfinished work of a repository. One may be gone, and the work can go on once it
   * is there again.
   */
  branchesInUse(repository: string): Set<string> {
    const rows = this.database.all(
      "SELECT DISTINCT branch FROM work WHERE repository = ? AND state <> 'done'",
      repository,
    );
    return new Set(rows.map((row) => z.object({ branch: z.string() }).parse(row).branch));
  }

  /** The worktrees of all work, whichever repository it is in: they are places on one disk. */
  worktreesInUse(): Set<string> {
    const rows = this.database.all('SELECT worktree FROM work WHERE worktree IS NOT NULL');
    return new Set(rows.map((row) => z.object({ worktree: z.string() }).parse(row).worktree));
  }

  /** The last ticket given to queued work: the next goes behind it. */
  lastTicket(): number {
    const row = this.database.first('SELECT COALESCE(MAX(queue_ticket), 0) AS ticket FROM work');
    return z.object({ ticket: z.number() }).parse(row).ticket;
  }

  /** How many agents of these repositories hold a place that the human gave them beyond the limit. */
  countOverLimit(repositories: readonly string[]): number {
    const found = this.database.first(
      `SELECT COUNT(*) AS count FROM work WHERE ${IS_OF_THESE} AND over_limit = 1`,
      JSON.stringify(repositories),
    );
    return z.object({ count: z.number() }).parse(found).count;
  }

  /** How many pieces of work of these repositories are in each state. */
  countByState(repositories: readonly string[]): Map<WorkState, number> {
    const counted = z.array(z.object({ state: WorkStateSchema, count: z.number() }));
    const rows = this.database.all(
      `SELECT state, COUNT(*) AS count FROM work WHERE ${IS_OF_THESE} GROUP BY state`,
      JSON.stringify(repositories),
    );
    return new Map(counted.parse(rows).map((row) => [row.state, row.count]));
  }

  /** Stores what an agent's runtime needs to pick the agent up again after a restart. */
  keepAgentReference(id: string, reference: string): void {
    this.database.run('UPDATE work SET agent_reference = ? WHERE id = ?', reference, id);
  }

  /** Keeps where the work goes on, in a worktree that was made anew for it. */
  keepWorkspace(id: string, { branch, worktree, baseCommit }: Workspace): void {
    this.database.run(
      'UPDATE work SET branch = ?, worktree = ?, base_commit = ? WHERE id = ?',
      branch,
      worktree,
      baseCommit,
      id,
    );
  }

  /** Keeps where its worktree is, once that was moved. */
  keepWorktree(id: string, worktree: string): void {
    this.database.run('UPDATE work SET worktree = ? WHERE id = ?', worktree, id);
  }

  private readOf(
    repositories: readonly string[],
    where: string,
    order: string,
    ...values: SQLInputValue[]
  ): WorkRecord[] {
    const clause = `WHERE ${IS_OF_THESE} AND ${where} ${order}`;
    return this.read(clause, JSON.stringify(repositories), ...values);
  }

  private read(clause: string, ...values: SQLInputValue[]): WorkRecord[] {
    return this.database.all(`${SELECT} ${clause}`, ...values).map((row) => WorkRow.parse(row));
  }

  private valuesOf(work: WorkRecord): SQLInputValue[] {
    return NAMES.map((name) => COLUMNS[name]?.(work) ?? null);
  }
}
