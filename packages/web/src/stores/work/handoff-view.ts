import type { Handoff } from '@t-flow/contract';
import type { WorkReading } from '../works/work-reading';
import type { Outcome } from './outcome';

/** The few words shown when the Handoff tab has nothing for the human to decide. */
export interface Notice {
  lead: string;
  lines: string[];
}

/** What the Handoff tab shows. */
export type HandoffView =
  /** A gate is open: the handoff to judge, over the decision. */
  | { kind: 'gate'; handoff: Handoff }
  /** A step that is the human's alone: its guidance, and one thing to do. */
  | { kind: 'own-step' }
  /** The human just decided: what was judged, and what became of it. */
  | { kind: 'decided'; outcome: Outcome }
  /** A handoff of the past, opened from the history or the session, read only. */
  | { kind: 'earlier'; handoff: Handoff; gateIsOpen: boolean }
  /** No gate is open: why, and the last handoff for reference. */
  | { kind: 'nothing'; notice: Notice; last: Handoff | null };

const WAITING = 'Nothing here is waiting on you.';
const APPROVAL = 'Nothing here is waiting on your approval.';

/** Says why nothing waits on a decision, and what the next gate will be. */
export function noticeOf(reading: WorkReading): Notice {
  const { work, shape, place, stageAndStep } = reading;
  const gate = place ? shape.nextGateAfter(place) : null;
  const nextGate = gate
    ? `Its next gate is ${gate.stage.name} · ${gate.step.name}.`
    : 'No gate is left after this step.';
  switch (work.state) {
    case 'working':
      return { lead: WAITING, lines: [`The agent is on ${stageAndStep}.`, nextGate] };
    case 'queued':
      return { lead: WAITING, lines: [`${stageAndStep} starts when an agent is free.`, nextGate] };
    case 'paused':
      return { lead: WAITING, lines: [`The agent is paused on ${stageAndStep}.`, nextGate] };
    case 'asking':
      return {
        lead: APPROVAL,
        lines: [
          reading.asking === 'reply'
            ? 'The agent stopped, and waits for your reply in the session.'
            : 'The agent has a question for you in the session.',
        ],
      };
    case 'failed':
      return {
        lead: APPROVAL,
        lines: ['The agent stopped with an error. Retry it from the session.'],
      };
    case 'interrupted':
      return { lead: APPROVAL, lines: ['The agent was cut off in a command. Resume it to go on.'] };
    case 'done':
      return { lead: WAITING, lines: ['This work is done.'] };
    case 'waiting':
      return { lead: 'A step of yours is open.', lines: [] };
    default:
      return work.state satisfies never;
  }
}
