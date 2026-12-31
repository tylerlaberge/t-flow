import type { Work, WorkState } from '@t-flow/contract';
import { startOfDay } from '../../../src/stores/time/spans';
import { TimeStore } from '../../../src/stores/time/time-store';
import { Bands } from '../../../src/stores/works/bands';
import { BandsStore } from '../../../src/stores/works/bands-store';
import { minutesAgo, NOON, workAt } from '../../fakes/works';

const STATES: readonly WorkState[] = ['working', 'waiting', 'asking', 'failed', 'queued', 'paused'];

/** The state that a scenario writes as a word. */
function stateOf(word: string): WorkState {
  const state = STATES.find((one) => one === word);
  if (state === undefined) throw new Error(`Work is never "${word}".`);
  return state;
}

/** Work that a scenario puts on the board at noon, and the sections that the board sorts it into. */
export class SortedWork {
  private readonly works: Work[] = [];
  private bands: Bands | null = null;

  /** Adds work in a state. `waited`: how many minutes ago the human's turn began. */
  add(title: string, word: string, waited?: number): void {
    const state = stateOf(word);
    const at = state === 'waiting' ? 'Approve the plan' : 'Implement';
    this.works.push(workAt({ title, state, at, needsYouFor: waited }));
  }

  addFinished(title: string, minutes: number): void {
    this.works.push({ ...workAt({ title, state: 'done' }), doneAt: minutesAgo(minutes) });
  }

  comesToWait(title: string): void {
    const at = this.works.findIndex((work) => work.title === title);
    const work = this.works[at];
    if (!work) throw new Error(`There is no work "${title}".`);
    this.works[at] = { ...work, state: 'waiting', needsYou: true, needsYouSince: minutesAgo(0) };
  }

  sort(): void {
    this.bands = new Bands(this.works, startOfDay(NOON));
  }

  /** As the app does when it is opened at noon, by its own time. No second has passed since. */
  sortAtOnce(): void {
    const time = new TimeStore({ now: () => NOON, every: () => () => {} });
    this.bands = new BandsStore({ all: this.works }, time).bands;
  }

  /** The titles in a section, by the name that it has on the board, from the top. */
  titlesIn(section: string): string[] {
    if (this.bands === null) throw new Error('The board has not sorted the work yet.');
    const sections: Record<string, Work[]> = {
      'Needs you': this.bands.needsYou,
      'In flight': this.bands.inFlight,
      'Done today': this.bands.doneToday,
      'done earlier': this.bands.doneEarlier,
    };
    const works = sections[section];
    if (!works) throw new Error(`The board has no section "${section}".`);
    return works.map((work) => work.title);
  }
}
