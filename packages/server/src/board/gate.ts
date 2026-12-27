import type { Handoffs } from '../handoffs/handoffs.js';
import type { Moves } from '../moves/moves.js';
import type { WorkRecord } from '../work/work-record.js';

/**
 * A gate: a step of the human's, where work waits until they decide. They approve, and the
 * work goes on, or they ask for changes with a note, and it goes back.
 */
export class Gate {
  constructor(
    private readonly moves: Moves,
    private readonly handoffs: Handoffs,
  ) {}

  approve(id: string, note: string | null): Promise<WorkRecord> {
    return this.moves.make((move) => {
      const work = move.work(id);
      const judged = work.approve(note);
      if (judged !== null) this.handoffs.decide(judged, { kind: 'approved', note });
      return work.record;
    });
  }

  requestChanges(id: string, note: string): Promise<WorkRecord> {
    return this.moves.make((move) => {
      const work = move.work(id);
      const judged = work.requestChanges(note);
      if (judged !== null) {
        this.handoffs.decide(judged, { kind: 'changes-requested', note: note.trim() });
      }
      return work.record;
    });
  }
}
