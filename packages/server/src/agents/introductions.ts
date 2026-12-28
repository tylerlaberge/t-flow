import type { Attachments } from '../attachments/attachments.js';
import type { WorkRepository } from '../board/work.repository.js';
import { FlowCourse } from '../flows/flow-course.js';
import type { Instructions } from '../work/instructions.js';
import type { Instruction } from './agent-runtime.js';

/**
 * Tells an agent of its work from the start, when the session in which it was told is gone: the work
 * itself, the files the human gave it, and the step it is on.
 */
export class Introductions {
  constructor(
    private readonly works: Pick<WorkRepository, 'find'>,
    private readonly attachments: Pick<Attachments, 'ofWork' | 'forAgent'>,
    private readonly instructions: Instructions,
  ) {}

  of(id: string): Instruction {
    const work = this.works.find(id);
    if (!work) throw new Error('This work was taken off the board.');
    const place = work.position === null ? null : new FlowCourse(work.flow).at(work.position);
    // Each is put where the agent may read it with this, if a server was cut off before it had been.
    const files = this.attachments
      .ofWork(id)
      .filter(({ by }) => by === 'you')
      .map((file) => this.attachments.forAgent(work.repository, file));
    return this.instructions.toTakeOver(work, place, files);
  }
}
