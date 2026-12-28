import type { BandsStore } from '../works/bands-store';
import type { WorkReading } from '../works/work-reading';
import { RailItem } from './rail-item';

/** A band of the rail, with its items. */
export interface RailGroup {
  name: string;
  isYours: boolean;
  /** How many items, in two digits: `02`. */
  count: string;
  items: RailItem[];
}

/** The rail beside an open piece of work: the board's bands, each work folded to two lines. */
export class Rail {
  constructor(
    private readonly bands: Pick<BandsStore, 'needsYou' | 'inFlight' | 'onHold' | 'doneToday'>,
    private readonly openId: string,
  ) {}

  /** The bands that have work in them. */
  get groups(): RailGroup[] {
    const groups = [
      this.group('Needs you', true, this.bands.needsYou),
      this.group('In flight', false, this.bands.inFlight),
      this.group('On hold', false, this.bands.onHold),
    ];
    return groups.filter((group) => group.items.length > 0);
  }

  /** How much work was finished today. */
  get doneToday(): number {
    return this.bands.doneToday.length;
  }

  private group(name: string, isYours: boolean, readings: WorkReading[]): RailGroup {
    return {
      name,
      isYours,
      count: String(readings.length).padStart(2, '0'),
      items: readings.map((reading) => new RailItem(reading, this.openId)),
    };
  }
}
