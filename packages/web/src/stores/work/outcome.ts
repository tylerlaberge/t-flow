import type { Handoff, Work } from '@t-flow/contract';

/** What the footer says once the human has decided. `lead` is set in heavier type. */
export interface Outcome {
  kind: 'approved' | 'returned';
  lead: string;
  rest: string;
  /** The handoff that was judged, kept so it stays on the page under the outcome. */
  judged: Handoff | null;
  /** Where the decision left the work. The outcome is told until the work moves on from there. */
  at: string;
}

/** Where a piece of work stands in its flow, as one comparable word. */
export const placeOf = (work: Work) => `${work.cycle}:${work.stage}:${work.step}`;

/** Says what became of the work after a decision, from the work the server answered with. */
export function whatFollows(work: Work): string {
  const next = `${work.stage} · ${work.step}`;
  switch (work.state) {
    case 'done':
      return 'The work is done.';
    case 'working':
      return `The agent is starting ${next}.`;
    case 'queued':
      return `${next} starts when an agent is free.`;
    case 'waiting':
      return `Next is ${work.step}, which is yours.`;
    case 'asking':
    case 'paused':
    case 'interrupted':
    case 'failed':
      return `The work is at ${next}.`;
    default:
      return work.state satisfies never;
  }
}
