import type { History, HistoryCycle, HistoryEvent } from '@t-flow/contract';
import { FlowCourse } from '../flows/flow-course.js';
import type { ChronicledEntry, EntryRepository } from '../session/entry.repository.js';
import type { WorkRecord } from '../work/work-record.js';

/**
 * The history of a piece of work: what happened in each of its cycles, read from where its
 * transcript marks the work changing hands. Newest first, and the current cycle opens with
 * what is happening now.
 */
export class WorkHistory {
  constructor(private readonly entries: EntryRepository) {}

  of(work: WorkRecord): History {
    const told = this.entries.chronicle(work.id).flatMap((line) => this.eventOf(line));
    const cycles: HistoryCycle[] = [];
    for (let cycle = work.cycle; cycle >= 1; cycle -= 1) {
      const events = told.filter((event) => event.cycle === cycle).map((event) => event.event);
      const current = cycle === work.cycle;
      const now = current ? this.now(work) : [];
      cycles.push({ cycle, current, events: [...now, ...events.reverse()] });
    }
    return { cycles };
  }

  /** What a line of the transcript tells the history, if it tells it anything. */
  private eventOf({ entry, handoff }: ChronicledEntry): { cycle: number; event: HistoryEvent }[] {
    const { at, cycle, stage, step } = entry;
    const happened = (event: Pick<HistoryEvent, 'what' | 'by' | 'note'>) => [
      { cycle, event: { ...event, at, stage, step, handoff } },
    ];
    if (entry.kind === 'handoff') return happened({ what: 'step-done', by: 'agent', note: null });
    if (entry.kind !== 'marker') return [];
    switch (entry.marker) {
      case 'added':
        return [
          {
            cycle,
            event: { what: 'added', at, stage: null, step: null, by: 'you', note: null, handoff },
          },
        ];
      case 'approved':
        // A step of the human's own, with nothing handed over to judge, is marked done.
        return happened({
          what: handoff === null ? 'marked-done' : 'approved',
          by: 'you',
          note: entry.note,
        });
      case 'changes-requested':
        return happened({ what: 'changes-requested', by: 'you', note: entry.note });
      default:
        return [];
    }
  }

  /** What is happening now: the step the work is on, and since when. Nothing once it is done. */
  private now(work: WorkRecord): HistoryEvent[] {
    if (work.position === null) return [];
    const { stage, step } = new FlowCourse(work.flow).at(work.position);
    return [
      {
        what: 'now',
        at: work.stepTimes[work.position]?.startedAt ?? work.addedAt,
        stage: stage.name,
        step: step.name,
        by: step.by === 'human' ? 'you' : 'agent',
        note: null,
        handoff: work.gateHandoff,
      },
    ];
  }
}
