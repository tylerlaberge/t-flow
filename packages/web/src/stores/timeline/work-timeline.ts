import type { StepProgress } from '@t-flow/contract';
import type { StepInFlow } from '../flows/flow-shape';
import { spell, stopwatch, timeOf } from '../time/spans';
import type { WorkReading } from '../works/work-reading';
import { nodeClassOf } from '../works/work-standing';
import { doerName, Timeline, type TimelineNode } from './timeline';

/** Where a finished step began in the session, as an address to jump to. `null`: nowhere known. */
export type StepAnchors = (stageName: string, stepName: string) => string | null;

const noAnchors: StepAnchors = () => null;

/** Builds the timeline of a piece of work: its flow's shape, filled in with its progress. */
export class WorkTimeline {
  constructor(
    private readonly reading: WorkReading,
    private readonly anchors: StepAnchors = noAnchors,
  ) {}

  build(): Timeline {
    const { work, shape } = this.reading;
    const returned = this.returnedOver();
    const drawn = shape.steps.map((at, place) => ({ at, node: this.node(at, place, returned) }));
    const stages = work.flow.stages.map((stage) => {
      const nodes = drawn.filter(({ at }) => at.stage === stage).map(({ node }) => node);
      return {
        key: stage.id,
        name: stage.name,
        isDone: nodes.every((node) => node.stateClass === 'is-done'),
        isCurrent: stage.name === work.stage,
        nodes,
      };
    });
    return new Timeline(this.name(shape.stageCount), stages, this.sentBack());
  }

  /** "GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan." */
  private name(stageCount: string): string {
    const { work, shape, standing } = this.reading;
    const flow =
      work.cycle > 1 ? `${work.flow.name} flow, cycle ${work.cycle}` : `${work.flow.name} flow`;
    if (work.state === 'done' || work.stage === null) return `${flow}: all ${stageCount} done.`;
    const stageNumber = shape.stageNumber(work.stage);
    const where = `stage ${stageNumber} of ${work.flow.stages.length}, ${work.stage}`;
    return `${flow}: ${where}. ${standing.phrase}: ${work.step}.`;
  }

  private sentBack(): string | null {
    const sentBack = this.reading.work.sentBack;
    if (!sentBack) return null;
    return `Sent back from ${sentBack.from} to ${sentBack.to}, in cycle ${sentBack.inCycle}.`;
  }

  /** The first and last step the last request for changes sent the work back over. */
  private returnedOver(): { from: number; to: number } | null {
    const sentBack = this.reading.work.sentBack;
    if (!sentBack) return null;
    const steps = this.reading.shape.steps;
    const from = steps.findIndex(({ stage }) => stage.name === sentBack.to);
    const to = steps.findIndex(({ step }) => step.by === 'human' && step.name === sentBack.from);
    return from >= 0 && to >= from ? { from, to } : null;
  }

  private node(
    at: StepInFlow,
    place: number,
    returned: { from: number; to: number } | null,
  ): TimelineNode {
    const progress = this.progressOf(at);
    const sentBackHere = returned?.to === place;
    const said = `${at.step.name}. ${doerName(at.step.by)}. ${this.standingOf(progress, at)}.`;
    return {
      key: at.step.id,
      stepName: at.step.name,
      doer: at.step.by,
      stateClass: nodeClassOf(progress.state),
      name: sentBackHere ? `${said} ${this.requestedHere()}.` : said,
      meta: this.metaOf(progress, sentBackHere),
      href: progress.state === 'done' ? this.anchors(at.stage.name, at.step.name) : null,
      inReturn: returned !== null && place >= returned.from && place <= returned.to,
      startsReturn: returned?.from === place,
      endsReturn: sentBackHere,
    };
  }

  private requestedHere(): string {
    return `Changes requested in cycle ${this.reading.work.sentBack?.inCycle ?? 1}`;
  }

  private progressOf(at: StepInFlow): StepProgress {
    const found = this.reading.work.steps.find(
      (each) => each.stage === at.stage.name && each.step === at.step.name,
    );
    return (
      found ?? {
        stage: at.stage.name,
        step: at.step.name,
        by: at.step.by,
        state: 'not-started',
        startedAt: null,
        endedAt: null,
      }
    );
  }

  /** How long a finished step took, or how long an open one has run. */
  private spanOf(progress: StepProgress): number | null {
    if (progress.startedAt === null) return null;
    const end = progress.endedAt === null ? this.reading.now : timeOf(progress.endedAt);
    return end - timeOf(progress.startedAt);
  }

  /** A step's state in words: "Done in 4m", "Waiting on you 14m", "Not started". */
  private standingOf(progress: StepProgress, at: StepInFlow): string {
    const span = this.spanOf(progress);
    const lasting = (words: string) => (span === null ? words : `${words} ${spell(span)}`);
    switch (progress.state) {
      case 'not-started':
        return 'Not started';
      case 'done':
        if (progress.by === 'agent') return span === null ? 'Done' : `Done in ${spell(span)}`;
        if (!this.reading.shape.judgesAHandoff(at)) return 'Done';
        return span === null ? 'Approved' : `Approved after ${spell(span)}`;
      case 'working':
        return lasting('Working');
      case 'waiting':
        return lasting('Waiting on you');
      case 'asking':
        return 'Asking you a question';
      case 'failed':
        return 'Failed';
      case 'paused':
        return 'Paused by you';
      case 'queued':
        return 'Queued';
      case 'interrupted':
        return 'Interrupted when the server stopped';
      default:
        return progress.state satisfies never;
    }
  }

  /** The small print under a step on the large timeline. */
  private metaOf(progress: StepProgress, sentBackHere: boolean): string | null {
    const span = this.spanOf(progress);
    const running = (word: string) => (span === null ? word : `${word} ${stopwatch(span)}`);
    switch (progress.state) {
      case 'not-started':
        return sentBackHere
          ? `sent back in cycle ${this.reading.work.sentBack?.inCycle ?? 1}`
          : null;
      case 'done':
        if (span === null) return null;
        return progress.by === 'agent' ? spell(span) : `you · waited ${spell(span)}`;
      case 'working':
        return running('working');
      case 'waiting':
        return running('waiting');
      case 'asking':
        return 'asking';
      case 'failed':
        return 'failed';
      case 'paused':
        return 'paused';
      case 'queued':
        return 'queued';
      case 'interrupted':
        return 'interrupted';
      default:
        return progress.state satisfies never;
    }
  }
}
