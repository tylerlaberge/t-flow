import type { FileForAgent } from '../agents/agent-runtime.js';
import type { Place } from '../flows/flow-course.js';
import type { WorkRecord } from './work-record.js';

/**
 * The words T-Flow tells an agent: its work and its step when it starts one, and what happened
 * when it is set going again. A runtime adds how its own agents hand over, ask and attach.
 */
export class Instructions {
  /** For the first step of new work: the work itself, then the step. */
  toBegin(work: WorkRecord, place: Place, files: readonly FileForAgent[]): string {
    return this.joined(
      `You are working on: ${work.title}`,
      this.belowTheTitle(work),
      work.source.kind === 'issue' ? `It comes from this GitHub issue: ${work.source.url}` : null,
      work.note === null ? null : `The human added: ${work.note}`,
      files.length === 0
        ? null
        : [
            'Files attached to the work:',
            ...files.map((file) => `- ${file.name}: ${file.path}`),
          ].join('\n'),
      this.step(place),
    );
  }

  /** For a step that follows the agent's own, with no gate between. */
  toGoOn(place: Place): string {
    return this.joined('Your step is handed over. Go straight on to the next.', this.step(place));
  }

  afterApproval(place: Place, gate: string, note: string | null): string {
    return this.joined(
      note === null
        ? `The human approved "${gate}".`
        : `The human approved "${gate}", with this note: ${note}`,
      this.step(place),
    );
  }

  afterChanges(place: Place, gate: string, note: string, cycle: number): string {
    return this.joined(
      `The human asked for changes at "${gate}": ${note}`,
      `The work goes round again from here, as cycle ${cycle}.`,
      this.step(place),
    );
  }

  afterPause(place: Place): string {
    return `The human paused you, and has now resumed you. Carry on with "${place.step.name}".`;
  }

  afterFailure(place: Place, failure: string): string {
    return this.joined(
      `Your last run stopped with an error: ${failure}`,
      `The human asked you to try again. Carry on with "${place.step.name}".`,
    );
  }

  /** For an agent that Claude refused, once it can go on. */
  afterLimit(place: Place): string {
    return this.joined(
      'You were stopped because a Claude limit of the human’s plan was reached. Nothing you did was lost, and you can go on now.',
      `Carry on with "${place.step.name}".`,
    );
  }

  /**
   * For an agent that was working when the server stopped. The step is told again, since the
   * server may have stopped before the agent heard of it, and so is the work itself when the
   * agent had not even started.
   */
  afterRestart(work: WorkRecord, place: Place): string {
    return this.joined(
      'The T-Flow server restarted while you were working. Nothing you did was lost: carry on from where you were.',
      work.agentReference === null ? this.toBegin(work, place, []) : this.step(place),
    );
  }

  /** For an agent the server stopped in the middle of a command, once the human resumes it. */
  afterCutOff(place: Place, command: string | null): string {
    return this.joined(
      command === null
        ? 'The T-Flow server stopped while you were working.'
        : `The T-Flow server stopped while you were running: ${command}`,
      'That command was cut off and may not have finished. The human has resumed you: check what it left behind, run it again if it is still needed, and carry on with ' +
        `"${place.step.name}".`,
    );
  }

  /** The description without its first line, when that line is the title already told. */
  private belowTheTitle(work: WorkRecord): string {
    const [first = '', ...rest] = work.description.split('\n');
    return first.trim() === work.title ? rest.join('\n').trim() : work.description;
  }

  private step(place: Place): string {
    return this.joined(
      `Your step now: ${place.stage.name} · ${place.step.name}`,
      place.step.guidance,
      'When the step is done, hand it over. Do not start the step after it.',
    );
  }

  private joined(...paragraphs: (string | null)[]): string {
    return paragraphs.filter((paragraph) => paragraph !== null && paragraph !== '').join('\n\n');
  }
}
