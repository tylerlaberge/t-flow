import type { SQLInputValue } from 'node:sqlite';
import type { WorkState } from '@t-flow/contract';
import { z } from 'zod';
import { FlowSchema } from '../flows/flow.schema.js';
import type { Database } from '../store/database.js';
import { flagColumn, jsonColumn } from '../store/json-column.js';
import type { WorkRecord } from '../work/work-record.js';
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
    failure: z.string().nullable(),
    said: z.string().nullable(),
    command: z.string().nullable(),
    resumed: flagColumn,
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
      failure: row.failure,
      said: row.said,
      command: row.command,
      resumed: row.resumed,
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

/** Each column of a piece of work, with the value a record holds for it. */
const COLUMNS: Record<string, (work: WorkRecord) => SQLInputValue> = {
  id: (work) => work.id,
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
  failure: (work) => work.failure,
  said: (work) => work.said,
  command: (work) => work.command,
  resumed: (work) => (work.resumed ? 1 : 0),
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

const NAMES = Object.keys(COLUMNS);
const INSERT = `INSERT INTO work (${NAMES.join(', ')}) VALUES (${NAMES.map(() => '?').join(', ')})`;
const UPDATE = `UPDATE work SET ${NAMES.map((name) => `${name} = ?`).join(', ')} WHERE id = ?`;
const SELECT = `SELECT ${NAMES.join(', ')} FROM work`;

function jsonOrNull(value: object | null): string | null {
  return value === null ? null : JSON.stringify(value);
}

/** Every piece of work on the board, in the order it was added. */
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
    return this.read('ORDER BY seq');
  }

  /** The work that is not done, oldest first: what a server takes over when it starts. */
  unfinished(): WorkRecord[] {
    return this.read("WHERE state <> 'done' ORDER BY seq");
  }

  /** The work in any of these states, oldest first. */
  inStates(states: readonly WorkState[]): WorkRecord[] {
    const marks = states.map(() => '?').join(', ');
    return this.read(`WHERE state IN (${marks}) ORDER BY seq`, ...states);
  }

  /** The work that waits for a free agent, in the order it starts. */
  queue(): WorkRecord[] {
    return this.read("WHERE state = 'queued' ORDER BY queue_ticket");
  }

  /** The work whose agent waits for a limit of the plan to reset, oldest first. */
  heldUp(): WorkRecord[] {
    return this.read("WHERE plan_limit = 'waits' ORDER BY seq");
  }

  /** The last ticket given to queued work: the next goes behind it. */
  lastTicket(): number {
    const row = this.database.first('SELECT COALESCE(MAX(queue_ticket), 0) AS ticket FROM work');
    return z.object({ ticket: z.number() }).parse(row).ticket;
  }

  /** How many pieces of work are in each state. */
  countByState(): Map<WorkState, number> {
    const counted = z.array(z.object({ state: WorkStateSchema, count: z.number() }));
    const rows = this.database.all('SELECT state, COUNT(*) AS count FROM work GROUP BY state');
    return new Map(counted.parse(rows).map((row) => [row.state, row.count]));
  }

  /** Stores what an agent's runtime needs to pick the agent up again after a restart. */
  keepAgentReference(id: string, reference: string): void {
    this.database.run('UPDATE work SET agent_reference = ? WHERE id = ?', reference, id);
  }

  private read(clause: string, ...values: SQLInputValue[]): WorkRecord[] {
    return this.database.all(`${SELECT} ${clause}`, ...values).map((row) => WorkRow.parse(row));
  }

  private valuesOf(work: WorkRecord): SQLInputValue[] {
    return NAMES.map((name) => COLUMNS[name]?.(work) ?? null);
  }
}
