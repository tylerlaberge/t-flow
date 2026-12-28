import { stopwatch } from '../time/spans';
import type { WorkReading } from '../works/work-reading';

/** The line over the transcript: what the agent is doing, in a few words. */
export interface SessionStatus {
  text: string;
  tone: '' | 'is-agent' | 'is-you';
}

/** The quiet line at the foot of the log while nothing is being written. */
export interface TailLine {
  kind: 'working' | 'idle';
  text: string;
}

/** `working · Implement · 14:02`, `waiting on you · 06:12`, `asking you · 02:26`. */
export function statusOf(reading: WorkReading): SessionStatus {
  const { work, standing } = reading;
  if (reading.isOnHold) return { text: 'on hold', tone: '' };
  const waited = stopwatch(reading.waitedFor ?? 0);
  switch (work.state) {
    case 'working':
      return {
        text: `working · ${work.step} · ${stopwatch(reading.inStepFor ?? 0)}`,
        tone: 'is-agent',
      };
    case 'waiting':
      return { text: `waiting on you · ${waited}`, tone: 'is-you' };
    case 'asking':
      return reading.asking === 'reply'
        ? { text: `waiting for your reply · ${waited}`, tone: 'is-you' }
        : { text: `asking you · ${waited}`, tone: 'is-you' };
    case 'interrupted':
    case 'failed':
      return { text: standing.sessionWord, tone: 'is-you' };
    case 'queued':
    case 'paused':
    case 'done':
      return { text: standing.sessionWord, tone: '' };
    default:
      return work.state satisfies never;
  }
}

/** Why nothing is being written at the foot of the log, or that the agent is at work. */
export function tailOf(reading: WorkReading): TailLine | null {
  if (reading.isOnHold)
    return { kind: 'idle', text: 'On hold. There is no agent on this work now.' };
  switch (reading.work.state) {
    case 'working':
      return { kind: 'working', text: 'Working' };
    case 'waiting':
      return reading.hasHandoffToJudge
        ? {
            kind: 'idle',
            text: 'The agent is idle until you decide. You can still ask it about what it handed over.',
          }
        : { kind: 'idle', text: 'This step is yours. The agent does nothing here.' };
    case 'asking':
      return reading.asking === 'reply'
        ? { kind: 'idle', text: 'The agent stopped here, and waits for your reply.' }
        : null;
    case 'paused':
      return { kind: 'idle', text: 'Paused. The agent holds until you resume it.' };
    case 'queued':
      return { kind: 'idle', text: 'Queued. The agent starts when one is free.' };
    case 'interrupted':
    case 'failed':
    case 'done':
      return null;
    default:
      return reading.work.state satisfies never;
  }
}
