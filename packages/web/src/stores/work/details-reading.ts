import type { KnownRepository, StepProgress } from '@t-flow/contract';
import type { ModelReading } from '../models/model-reading';
import { dollars, tokens } from '../project/usage-reading';
import { spell, spellExactly, stopwatch, timeOf, timeOfDay } from '../time/spans';
import type { WorkReading } from '../works/work-reading';
import { ContextReading } from './context-reading';

/** One line of the facts of a piece of work. */
export type Fact =
  /** Plain words, with small print after them. */
  | { kind: 'words'; name: string; words: string; small: string | null; mono: boolean }
  /** A link out, as to the issue or the pull request. */
  | {
      kind: 'link';
      name: string;
      icon: 'issue' | 'pr';
      text: string;
      href: string;
      tag: string | null;
    }
  /** Something to copy: the branch, the worktree's path. */
  | { kind: 'copy'; name: string; icon: 'branch' | 'folder'; text: string }
  /** Nothing yet, said in small print. */
  | { kind: 'none'; name: string; small: string };

/** How long a stage of this cycle took the agent, and waited on the human. */
export interface StageTime {
  stage: string;
  agent: string;
  waiting: string;
  isNow: boolean;
}

/** The Details tab of a piece of work: what it is, its facts, and where its time went. */
export class DetailsReading {
  constructor(
    private readonly reading: WorkReading,
    private readonly model: ModelReading,
    /** The repository it is in. `null`: not known yet. */
    private readonly repository: KnownRepository | null,
  ) {}

  /** The stage and step in hand, and how long the work has been there. `null` once it is done. */
  get now(): { step: string; clock: string } | null {
    if (this.reading.isDone) return null;
    const span = this.reading.waitedFor ?? this.reading.inStepFor;
    return { step: this.reading.stageAndStep, clock: span === null ? '' : stopwatch(span) };
  }

  get facts(): Fact[] {
    const { work, shape } = this.reading;
    const facts: (Fact | null)[] = [
      this.repository && {
        kind: 'words',
        name: 'Repository',
        words: this.repository.name,
        small: this.repository.directory,
        mono: false,
      },
      work.source.kind === 'issue'
        ? {
            kind: 'link',
            name: 'Issue',
            icon: 'issue',
            text: `${work.source.repository}#${work.source.number}`,
            href: work.source.url,
            tag: null,
          }
        : null,
      { kind: 'words', name: 'Flow', words: work.flow.name, small: shape.summary, mono: false },
      this.model.name === null
        ? { kind: 'none', name: 'Model', small: 'not recorded' }
        : {
            kind: 'words',
            name: 'Model',
            words: this.model.name,
            small: this.model.why,
            mono: false,
          },
      {
        kind: 'words',
        name: 'Cycle',
        words: String(work.cycle),
        small: this.reading.changesRequested,
        mono: false,
      },
      { kind: 'copy', name: 'Branch', icon: 'branch', text: work.branch },
      work.worktree === null
        ? null
        : { kind: 'copy', name: 'Worktree', icon: 'folder', text: work.worktree },
      work.pullRequest
        ? {
            kind: 'link',
            name: 'Pull request',
            icon: 'pr',
            text: `#${work.pullRequest.number}`,
            href: work.pullRequest.url,
            tag: work.pullRequest.state,
          }
        : { kind: 'none', name: 'Pull request', small: 'none yet' },
      { kind: 'words', name: 'Created', words: this.created, small: null, mono: false },
      {
        kind: 'words',
        name: 'Running',
        words: spell(this.reading.runningFor),
        small: this.split,
        mono: false,
      },
      {
        kind: 'words',
        name: 'Tokens',
        words: `${tokens(work.usage.inputTokens)} in · ${tokens(work.usage.outputTokens)} out`,
        small: `about ${dollars(work.usage.costUsd)}`,
        mono: true,
      },
      this.context,
    ];
    return facts.filter((fact) => fact !== null);
  }

  /** A row for each stage the work has entered in this cycle. */
  get times(): StageTime[] {
    const { work } = this.reading;
    return work.flow.stages.flatMap((stage) => {
      const steps = work.steps.filter((step) => step.stage === stage.name && step.startedAt);
      if (steps.length === 0) return [];
      return [
        {
          stage: stage.name,
          agent: this.timeOf(steps.filter((step) => step.by === 'agent')),
          waiting: this.timeOf(steps.filter((step) => step.by === 'human')),
          isNow: stage.name === work.stage,
        },
      ];
    });
  }

  private get context(): Fact {
    const { context } = this.reading.work;
    if (!context) {
      const small = this.reading.isDone ? 'not recorded' : 'not known yet';
      return { kind: 'none', name: 'Context', small };
    }
    const { percent, inTokens } = new ContextReading(context);
    return { kind: 'words', name: 'Context', words: percent, small: inTokens, mono: true };
  }

  /** `Today 13:02`, or the day for work added before today. */
  private get created(): string {
    const added = timeOf(this.reading.work.addedAt);
    const day = new Date(added).toDateString();
    const isToday = day === new Date(this.reading.now).toDateString();
    return `${isToday ? 'Today' : day} ${timeOfDay(added)}`;
  }

  /** `agent 58m · waiting on you 33m`, over the steps of this cycle. */
  private get split(): string {
    const steps = this.reading.work.steps;
    const agent = this.spanOf(steps.filter((step) => step.by === 'agent'));
    const human = this.spanOf(steps.filter((step) => step.by === 'human'));
    return `agent ${spell(agent)} · waiting on you ${spell(human)}`;
  }

  private timeOf(steps: StepProgress[]): string {
    const span = this.spanOf(steps);
    return span === 0 ? 'none' : spellExactly(span);
  }

  /** How long these steps have taken together, an open one counted up to now. */
  private spanOf(steps: StepProgress[]): number {
    return steps.reduce((sum, step) => {
      if (step.startedAt === null) return sum;
      const end = step.endedAt === null ? this.reading.now : timeOf(step.endedAt);
      return sum + (end - timeOf(step.startedAt));
    }, 0);
  }
}
