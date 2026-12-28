import type { EntryOf, Marker, Work } from '@t-flow/contract';
import { FlowShape } from '../flows/flow-shape';

/** How a marker is toned: a step beginning, the human's decision, the system speaking, a failure. */
export type MarkerTone = 'stage' | 'you' | 'system' | 'fail';

/** What stands at the head of a marker: a small node, an icon, or nothing. */
export type MarkerSign =
  | { kind: 'node'; doer: 'agent' | 'human'; nodeClass: string }
  | { kind: 'icon'; icon: 'clock' | 'pause' | 'play' | 'stop' | 'save' | 'refresh' }
  | { kind: 'none' };

/** A rule across the log, in words. `strong` is the part set in heavier type. */
export interface MarkerLine {
  tone: MarkerTone;
  sign: MarkerSign;
  before: string;
  strong: string;
  after: string;
  /** What the human wrote with a decision, quoted under the rule. */
  note: string | null;
}

type MarkerEntry = EntryOf<'marker'>;

const TONES: Record<Marker, MarkerTone> = {
  added: 'system',
  'step-started': 'stage',
  approved: 'you',
  'changes-requested': 'you',
  paused: 'system',
  resumed: 'system',
  interrupted: 'system',
  'server-restarted': 'system',
  'limit-reached': 'system',
  'limit-reset': 'system',
  failed: 'fail',
  retried: 'system',
  done: 'stage',
};

const SIGNS: Record<Marker, MarkerSign> = {
  added: { kind: 'none' },
  'step-started': { kind: 'none' },
  approved: { kind: 'node', doer: 'human', nodeClass: 'is-done' },
  'changes-requested': { kind: 'node', doer: 'human', nodeClass: 'is-returned' },
  paused: { kind: 'icon', icon: 'pause' },
  resumed: { kind: 'icon', icon: 'play' },
  interrupted: { kind: 'icon', icon: 'stop' },
  'server-restarted': { kind: 'icon', icon: 'save' },
  'limit-reached': { kind: 'icon', icon: 'clock' },
  'limit-reset': { kind: 'icon', icon: 'play' },
  failed: { kind: 'node', doer: 'agent', nodeClass: 'is-failed' },
  retried: { kind: 'icon', icon: 'refresh' },
  done: { kind: 'node', doer: 'human', nodeClass: 'is-done' },
};

/** Says a marker of the transcript in words, from the entry and the flow of its work. */
export class MarkerWriter {
  private readonly shape: FlowShape;

  constructor(private readonly work: Work) {
    this.shape = new FlowShape(work.flow);
  }

  write(entry: MarkerEntry): MarkerLine {
    const said = this.words(entry);
    return {
      tone: TONES[entry.marker],
      sign: SIGNS[entry.marker],
      before: said.before ?? '',
      strong: said.strong ?? '',
      after: said.after ?? '',
      note: said.note ?? null,
    };
  }

  /** `Plan · Write the plan`, and from the second cycle on `Plan · Write the plan · cycle 2`. */
  stepLabel(entry: { stage: string | null; step: string | null; cycle: number }): string {
    const cycle = entry.cycle > 1 ? ` · cycle ${entry.cycle}` : '';
    return `${entry.stage ?? ''} · ${entry.step ?? ''}${cycle}`;
  }

  private words(entry: MarkerEntry): Partial<Omit<MarkerLine, 'tone' | 'sign'>> {
    const step = entry.step ?? '';
    switch (entry.marker) {
      case 'added':
        return { before: `${this.startedFrom()} · flow ${this.work.flow.name}`, note: entry.note };
      case 'step-started':
        return {
          before: `${entry.stage ?? ''} · `,
          strong: step,
          after: entry.cycle > 1 ? ` · cycle ${entry.cycle}` : '',
        };
      case 'approved':
        return { before: `You approved: ${step}`, note: entry.note };
      case 'changes-requested':
        return { before: `You requested changes: ${step}${this.backTo(entry)}`, note: entry.note };
      case 'paused':
        return { before: 'Paused by you' };
      case 'resumed':
        return { before: 'Resumed by you' };
      case 'interrupted':
        return { before: 'Interrupted by you · the agent waits for your next message' };
      case 'server-restarted':
        return { before: `The server stopped${entry.note ? ` · ${entry.note}` : ''}` };
      case 'limit-reached':
        return {
          before: `Your ${entry.note ? `${entry.note} ` : ''}Claude limit was reached · the agent waits`,
        };
      case 'limit-reset':
        return {
          before: entry.note
            ? 'The agent tries again · Claude did not say when your limit resets'
            : 'Your Claude limit has reset · the agent goes on',
        };
      case 'failed':
        return { before: `Failed${entry.note ? ` · ${entry.note}` : ''}` };
      case 'retried':
        return { before: 'Retried by you' };
      case 'done':
        return { before: 'The work is done', note: entry.note };
      default:
        return entry.marker satisfies never;
    }
  }

  private startedFrom(): string {
    const { source } = this.work;
    return source.kind === 'issue'
      ? `Started from issue #${source.number}`
      : 'Started from a description';
  }

  /** ` · back to Plan`: where the gate of this entry sends the work when changes are asked. */
  private backTo(entry: MarkerEntry): string {
    const at = this.shape.find(entry.stage ?? '', entry.step ?? '');
    const stage = at ? this.shape.returnStageOf(at.step) : null;
    return stage ? ` · back to ${stage.name}` : '';
  }
}
