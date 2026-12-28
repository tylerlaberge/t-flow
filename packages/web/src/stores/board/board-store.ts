import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import type { ModelNames } from '../models/model-reading';
import type { RouterStore } from '../router/router-store';
import type { BandsStore } from '../works/bands-store';
import type { WorkReading } from '../works/work-reading';
import type { WorksStore } from '../works/works-store';
import { BoardRow, type RowDeed } from './board-row';

/** One section of the board, with its rows. */
export interface BoardSection {
  name: 'Needs you' | 'In flight' | 'On hold';
  /** True for the section that waits on the human, which is drawn in amber. */
  isYours: boolean;
  /** How many rows, in two digits: `02`. */
  count: string;
  hint: string;
  rows: BoardRow[];
}

const twoDigits = (count: number) => String(count).padStart(2, '0');

interface BoardStores {
  works: Pick<WorksStore, 'all' | 'loaded'>;
  bands: Pick<BandsStore, 'needsYou' | 'inFlight' | 'onHold' | 'doneToday' | 'doneEarlier'>;
  link: Pick<LinkStore, 'canAct'>;
  router: Pick<RouterStore, 'go'>;
  models: ModelNames;
}

/**
 * The board: every piece of work as a row, in sections, and where the keyboard's cursor
 * is among the rows.
 */
export class BoardStore {
  /** Whether the folded Done section is open. */
  doneIsOpen = false;
  /** Whether work finished before today is listed too. */
  showsEarlier = false;
  /** The work whose row the J and K keys last moved to. */
  cursor: string | null = null;
  /** Rises with each move of the cursor, so a row can take the focus again. */
  cursorMoves = 0;

  constructor(
    private readonly api: Pick<TFlowApi, 'retry' | 'resume' | 'startNow' | 'pause'>,
    private readonly stores: BoardStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** True once it is known that there is no work at all: the first run. */
  get isEmpty(): boolean {
    return this.stores.works.loaded && this.stores.works.all.length === 0;
  }

  get canAct(): boolean {
    return this.stores.link.canAct;
  }

  /** The sections above the fold that have rows. A section with nothing in it is not shown. */
  get sections(): BoardSection[] {
    const needsYou = this.rowsOf(this.stores.bands.needsYou);
    const inFlight = this.rowsOf(this.stores.bands.inFlight);
    const onHold = this.rowsOf(this.stores.bands.onHold);
    const sections: BoardSection[] = [
      {
        name: 'Needs you',
        isYours: true,
        count: twoDigits(needsYou.length),
        hint: 'oldest wait first',
        rows: needsYou,
      },
      {
        name: 'In flight',
        isYours: false,
        count: twoDigits(inFlight.length),
        hint: this.inFlightHint,
        rows: inFlight,
      },
      {
        name: 'On hold',
        isYours: false,
        count: twoDigits(onHold.length),
        hint: 'nothing happens to these for now',
        rows: onHold,
      },
    ];
    return sections.filter((section) => section.rows.length > 0);
  }

  /** `3 working · 1 queued`: what the rows in flight are doing, counted by turn. */
  private get inFlightHint(): string {
    const counts = new Map<string, number>();
    for (const reading of this.stores.bands.inFlight) {
      const word = reading.standing.sessionWord;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    return [...counts].map(([word, count]) => `${count} ${word}`).join(' · ');
  }

  // Done

  get doneRows(): BoardRow[] {
    const earlier = this.showsEarlier ? this.stores.bands.doneEarlier : [];
    return this.rowsOf([...this.stores.bands.doneToday, ...earlier]);
  }

  get hasDone(): boolean {
    return this.stores.bands.doneToday.length + this.stores.bands.doneEarlier.length > 0;
  }

  get doneCount(): string {
    return twoDigits(this.stores.bands.doneToday.length);
  }

  /** How much was finished before today, when any was. */
  get earlierCount(): number {
    return this.stores.bands.doneEarlier.length;
  }

  toggleDone(): void {
    this.doneIsOpen = !this.doneIsOpen;
  }

  toggleEarlier(): void {
    this.showsEarlier = !this.showsEarlier;
    this.doneIsOpen = true;
  }

  // The keyboard's cursor

  /** Every row that can be seen, top to bottom. */
  private get visibleRows(): BoardRow[] {
    const done = this.doneIsOpen ? this.doneRows : [];
    return [...this.sections.flatMap((section) => section.rows), ...done];
  }

  /** Moves the cursor a row down (1) or up (-1). The first move lands on the first row. */
  moveCursor(by: 1 | -1): void {
    const rows = this.visibleRows;
    if (rows.length === 0) return;
    const at = rows.findIndex((row) => row.id === this.cursor);
    const next = at === -1 ? 0 : Math.min(Math.max(at + by, 0), rows.length - 1);
    this.cursor = rows[next]?.id ?? null;
    this.cursorMoves += 1;
  }

  // What a row can do

  /** Carries out a row's deed. The stream then says what became of the work. */
  async act(row: BoardRow, deed: RowDeed): Promise<void> {
    try {
      await this.perform(row.id, deed);
    } catch {
      // The server refused, or is out of reach: the row keeps showing what is true.
    }
  }

  async pause(row: BoardRow): Promise<void> {
    try {
      await this.api.pause(row.id);
    } catch {
      // As above: the row keeps showing what is true.
    }
  }

  /** Opens a row's work, where its agent can be written to. */
  message(row: BoardRow): void {
    this.stores.router.go(row.href);
  }

  private perform(id: string, deed: RowDeed): Promise<unknown> {
    switch (deed) {
      case 'retry':
        return this.api.retry(id);
      case 'resume':
        return this.api.resume(id);
      case 'start-now':
        return this.api.startNow(id);
      default:
        return deed satisfies never;
    }
  }

  private rowsOf(readings: WorkReading[]): BoardRow[] {
    return readings.map((reading) => new BoardRow(reading, this.stores.models));
  }
}
