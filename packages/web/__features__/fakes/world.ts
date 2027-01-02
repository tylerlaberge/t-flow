import type {
  Attachment,
  Entry,
  Flows,
  Handoff,
  History,
  KnownRepository,
  Models,
  Project,
  Session,
  Work,
} from '@t-flow/contract';
import { githubIssue, quickFix } from './flows';
import type { Answers } from './services';
import { minutesAgo, workAt } from './works';

/** A small repository's worth of T-Flow: its project, its flows, and work in every band. */
export class World {
  readonly repositories: KnownRepository[] = [
    { id: 'switchyard', name: 'quietloop/switchyard', directory: '/repo', standing: 'ready' },
  ];

  readonly project: Project = {
    repository: 'quietloop/switchyard',
    directory: '/repo',
    baseBranch: 'main',
    flowsFile: '~/.t-flow/flows.yaml',
    flowsPath: '/home/dana/.t-flow/flows.yaml',
    version: '1000',
    agents: { limit: 2, running: 2, queued: 1 },
    permissions: 'auto',
    trust: { isGiven: true, brings: null },
    needsYou: 3,
    checks: [{ id: 'agent', ok: true, text: 'puppet agents, driven by tests' }],
    usageToday: { inputTokens: 2_300_000, outputTokens: 110_000, costUsd: 18.6 },
    planUsage: {
      fiveHour: { percent: 28, resetsAt: minutesAgo(-180.5) },
      week: { percent: 40, resetsAt: null },
    },
    heavy: null,
    startedAt: minutesAgo(90),
    restored: null,
  };

  readonly flows: Flows = {
    file: '.t-flow/flows.yaml',
    flows: [{ ...githubIssue, default: true }, quickFix],
    problem: null,
  };

  readonly models: Models = {
    default: 'claude-opus-5-6',
    models: [
      { id: 'claude-opus-5-6', alias: 'opus', name: 'Opus 5.6', description: 'For complex work' },
      {
        id: 'claude-haiku-5-5',
        alias: 'haiku',
        name: 'Haiku 5.5',
        description: 'For quick answers',
      },
    ],
  };

  readonly plan: Handoff = {
    id: 'h1',
    at: minutesAgo(6),
    cycle: 1,
    stage: 'Plan',
    step: 'Write the plan',
    title: 'Plan: rate-limit the events API per API key',
    brief: 'Token bucket in Redis, 5 files',
    summary:
      '## Goal\n\nHold `POST /v1/events` to **600 requests a minute**.\n\n1. A bucket per key.\n2. A guard.',
    links: [
      { label: 'plan.md', url: 'https://github.com/quietloop/switchyard/blob/tf/412/plan.md' },
    ],
    attachments: [],
    decision: null,
  };

  readonly atGate: Work = {
    ...workAt({
      title: 'Rate-limit the events API per API key',
      at: 'Approve the plan',
      state: 'waiting',
      needsYouFor: 6,
    }),
    source: { kind: 'link', url: 'https://github.com/quietloop/switchyard/issues/412' },
    links: [
      {
        url: 'https://github.com/quietloop/switchyard/issues/412',
        kind: 'ticket',
        site: 'github',
        name: '#412',
      },
    ],
    live: 'Token bucket in Redis, 5 files',
    handoff: this.plan,
  };

  readonly asking: Work = {
    ...workAt({ title: 'Move signing secrets', at: 'Implement', state: 'asking', needsYouFor: 2 }),
    live: 'Fix it here, or a follow-up?',
    question: {
      id: 'q1',
      kind: 'question',
      question: 'Fix it here, or a follow-up?',
      detail: 'The fix is one line in the shared logger.',
      options: [
        { label: 'Fix it here', description: null },
        { label: 'File a follow-up issue', description: null },
      ],
    },
  };

  readonly failed: Work = {
    ...workAt({
      title: 'Flaky delivery-worker test',
      at: 'Write the plan',
      state: 'failed',
      needsYouFor: 9,
    }),
    live: 'API error 529: overloaded.',
  };

  readonly working: Work = {
    ...workAt({ title: 'Dead-letter queue: filter by endpoint', at: 'Implement' }),
    live: 'Bash pnpm vitest run src/dlq',
    attachments: 2,
    usage: { inputTokens: 1_840_000, outputTokens: 96_000, costUsd: 7.42 },
  };

  readonly queued: Work = {
    ...workAt({ title: 'Bump Node to 22', flow: quickFix, at: 'Make the fix', state: 'queued' }),
    live: 'Starts when an agent is free. 2 of 2 are running.',
  };

  readonly done: Work = workAt({ title: 'Fix timezone drift', flow: quickFix, state: 'done' });

  readonly works: Work[] = [
    this.atGate,
    this.asking,
    this.failed,
    this.working,
    this.queued,
    this.done,
  ];

  /** The session of the work the agent is on: a line of every kind. */
  readonly session: Session = {
    entries: this.entriesOf(this.working),
    queued: [{ id: 'm9', text: 'Also update the OpenAPI spec.', attachments: [] }],
  };

  readonly history: History = {
    cycles: [
      {
        cycle: 1,
        current: true,
        events: [
          {
            what: 'now',
            at: minutesAgo(2),
            stage: 'Develop',
            step: 'Implement',
            by: 'agent',
            note: null,
            handoff: null,
          },
          {
            what: 'approved',
            at: minutesAgo(10),
            stage: 'Plan',
            step: 'Approve the plan',
            by: 'you',
            note: 'Good. Keep it per API key.',
            handoff: 'h1',
          },
          {
            what: 'step-done',
            at: minutesAgo(14),
            stage: 'Plan',
            step: 'Write the plan',
            by: 'agent',
            note: null,
            handoff: 'h1',
          },
          {
            what: 'added',
            at: minutesAgo(60),
            stage: null,
            step: null,
            by: 'you',
            note: null,
            handoff: null,
          },
        ],
      },
    ],
  };

  /** The files of each piece of work, by its id. Work not listed has none. */
  readonly files = new Map<string, Attachment[]>();

  /** What the fake server answers with. */
  get answers(): Answers {
    const perWork = Object.fromEntries(
      this.works.flatMap((work) => [
        [`/api/work/${work.id}/session`, this.sessionOf(work)],
        [
          `/api/work/${work.id}/handoffs`,
          {
            handoffs:
              work === this.atGate
                ? [this.plan]
                : [{ ...this.plan, decision: { kind: 'approved', note: 'Good.' } }],
          },
        ],
        [`/api/work/${work.id}/history`, this.history],
        [`/api/work/${work.id}/attachments`, { attachments: this.files.get(work.id) ?? [] }],
      ]),
    );
    return {
      '/api/repositories': { repositories: this.repositories },
      '/api/project': this.project,
      '/api/flows': this.flows,
      '/api/models': this.models,
      '/api/work': { work: this.works },
      '/api/errors': { errors: [], dropped: 0 },
      ...perWork,
    };
  }

  /** The agent that asks has asked in its session. Work nobody has opened yet has said nothing. */
  private sessionOf(work: Work): Session {
    if (work === this.working) return this.session;
    if (work !== this.asking) return { entries: [], queued: [] };
    const asked = { kind: 'question', question: work.question, answer: null };
    return { entries: this.written(work, [asked]), queued: [] };
  }

  private entriesOf(work: Work): Entry[] {
    const lines: Record<string, unknown>[] = [
      { kind: 'marker', marker: 'added', note: null, stage: null, step: null },
      { kind: 'marker', marker: 'step-started', note: null },
      { kind: 'instruction', text: 'Use the tdd skill, second half.' },
      { kind: 'text', text: 'The guard runs **after authentication**.' },
      { kind: 'thinking', seconds: 12, text: 'A replay must reuse its key.' },
      {
        kind: 'tool',
        tool: 'Bash',
        title: 'pnpm lint',
        state: 'done',
        result: 'exit 0',
        output: 'Checked 212 files.',
        diff: null,
        parent: null,
      },
      {
        kind: 'todos',
        items: [
          { text: 'Add the column', state: 'done' },
          { text: 'Cap a replay', state: 'current' },
          { text: 'Update the spec', state: 'pending' },
        ],
      },
      { kind: 'message', text: 'Cap a single replay at 500 deliveries.', attachments: [] },
      {
        kind: 'question',
        question: {
          id: 'q0',
          kind: 'question',
          question: 'Per key or per workspace?',
          detail: null,
          options: [],
        },
        answer: 'Per key',
      },
      { kind: 'marker', marker: 'paused', note: null },
      { kind: 'marker', marker: 'resumed', note: null },
      {
        kind: 'tool',
        tool: 'Bash',
        title: 'pnpm vitest run src/dlq',
        state: 'running',
        result: null,
        output: null,
        diff: null,
        parent: null,
      },
    ];
    return this.written(work, lines);
  }

  /** Writes lines into a work's session, one after the other. */
  private written(work: Work, lines: Record<string, unknown>[]): Entry[] {
    // A fake of the server's own words: each line is given the fields the contract says.
    return lines.map(
      (line, index) =>
        ({
          id: `e${index + 1}`,
          seq: index + 1,
          at: minutesAgo(30 - index),
          cycle: 1,
          stage: work.stage,
          step: work.step,
          ...line,
        }) as Entry,
    );
  }
}
