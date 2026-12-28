import type { Attachment, Decision, Handoff } from '@t-flow/contract';
import type { HandoffDraft } from '../agents/agent-runtime.js';
import type { Attachments } from '../attachments/attachments.js';
import type { Clock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Work } from '../work/work.js';
import type { HandoffRepository, StoredHandoff } from './handoff.repository.js';

/** What agents hand over when they finish a step: kept for good, with what the human decided. */
export class Handoffs {
  constructor(
    private readonly handoffs: HandoffRepository,
    private readonly attachments: Attachments,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  /**
   * Keeps what an agent hands over, for the step the work is on now: so it is kept before the
   * work moves on. `files` are the attachments made of the files handed over with it.
   */
  keep(
    work: Work,
    draft: HandoffDraft,
    files: readonly Attachment[],
  ): { id: string; title: string } {
    const { stage, step } = work.place;
    const handoff: StoredHandoff = {
      id: this.ids.next(),
      work: work.id,
      at: this.clock.timestamp(),
      cycle: work.record.cycle,
      stage: stage.name,
      step: step.name,
      title: draft.title,
      brief: draft.brief?.trim() || null,
      summary: draft.summary,
      links: draft.links,
      attachments: files.map((file) => file.id),
      decision: null,
    };
    this.handoffs.insert(handoff);
    return handoff;
  }

  decide(id: string, decision: Decision): void {
    this.handoffs.decide(id, decision);
  }

  find(id: string): Handoff | null {
    const handoff = this.handoffs.find(id);
    return handoff ? this.shown(handoff) : null;
  }

  /** Every handoff of a piece of work, from every cycle, newest first. */
  ofWork(work: string): Handoff[] {
    return this.handoffs.ofWork(work).map((handoff) => this.shown(handoff));
  }

  private shown({ work: _work, attachments, ...handoff }: StoredHandoff): Handoff {
    return { ...handoff, attachments: this.attachments.withIds(attachments) };
  }
}
