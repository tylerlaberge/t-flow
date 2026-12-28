import type { Flow, StepProgress, Work, WorkState } from '@t-flow/contract';
import { githubIssue } from './flows';

/** The moment every fake work is read at: noon, in milliseconds. */
export const NOON = Date.parse('2026-12-27T12:00:00.000Z');

/** A time a number of minutes before noon, as the contract writes times. */
export const minutesAgo = (minutes: number) => new Date(NOON - minutes * 60_000).toISOString();

interface WorkSketch {
  title?: string;
  flow?: Flow;
  /** The name of the step the work stands at. Left out with `state: 'done'`. */
  at?: string;
  state?: WorkState;
  /** How many minutes ago the human's turn began. */
  needsYouFor?: number;
  cycle?: number;
  sentBack?: Work['sentBack'];
  model?: Work['model'];
}

let made = 0;

/**
 * Builds a piece of work standing at a step of its flow. Every step before it is done, each
 * having taken four minutes, and the step it stands at began two minutes ago.
 */
export function workAt(sketch: WorkSketch = {}): Work {
  const flow = sketch.flow ?? githubIssue;
  const state = sketch.state ?? 'working';
  const all = flow.stages.flatMap((stage) => stage.steps.map((step) => ({ stage, step })));
  const at = state === 'done' ? all.length : all.findIndex(({ step }) => step.name === sketch.at);
  if (at === -1) throw new Error(`The flow "${flow.name}" has no step "${sketch.at}".`);
  const current = all[at];
  const needsYou = ['waiting', 'asking', 'failed', 'interrupted'].includes(state);
  made += 1;

  const steps: StepProgress[] = all.map(({ stage, step }, index) => {
    const base = { stage: stage.name, step: step.name, by: step.by };
    if (index < at) {
      const startedAt = minutesAgo(2 + (at - index) * 4);
      return { ...base, state: 'done', startedAt, endedAt: minutesAgo(2 + (at - index - 1) * 4) };
    }
    if (index === at) return { ...base, state, startedAt: minutesAgo(2), endedAt: null };
    return { ...base, state: 'not-started', startedAt: null, endedAt: null };
  });

  return {
    id: `w${made}`,
    repository: 'switchyard',
    title: sketch.title ?? `Work ${made}`,
    description: '',
    note: null,
    source: { kind: 'described' },
    flow,
    state,
    needsYou,
    needsYouSince: needsYou ? minutesAgo(sketch.needsYouFor ?? 2) : null,
    addedAt: minutesAgo(60),
    doneAt: state === 'done' ? minutesAgo(1) : null,
    cycle: sketch.cycle ?? 1,
    stage: current?.stage.name ?? null,
    step: current?.step.name ?? null,
    steps,
    sentBack: sketch.sentBack ?? null,
    live: null,
    queuePosition: state === 'queued' ? 1 : null,
    resumed: false,
    failure: state === 'failed' ? 'API error 529: overloaded.' : null,
    question: null,
    handoff: null,
    branch: `tf/work-${made}`,
    worktree: `/tmp/worktrees/${made}`,
    pullRequest: null,
    attachments: 0,
    model: sketch.model ?? { asked: null, askedBy: null, running: 'claude-opus-5-6' },
    usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
    context: { tokens: 230_000, window: 1_000_000 },
    heavy: [],
  };
}
