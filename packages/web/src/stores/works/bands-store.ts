import type { Work } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { RepositoriesStore } from '../repositories/repositories-store';
import type { TimeStore } from '../time/time-store';
import { Bands } from './bands';
import { WorkReading } from './work-reading';
import type { WorksStore } from './works-store';

/** The bands of the board, kept current: the board, the rail and the list of what waits share them. */
export class BandsStore {
  constructor(
    private readonly works: Pick<WorksStore, 'all'>,
    private readonly time: Pick<TimeStore, 'now' | 'today'>,
    private readonly repositories: Pick<RepositoriesStore, 'holdOn'> = { holdOn: () => null },
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get bands(): Bands {
    return new Bands(this.works.all, this.time.today, (work) => this.holdOn(work) !== null);
  }

  /** What waits on the human, oldest wait first, each read at this moment. */
  get needsYou(): WorkReading[] {
    return this.bands.needsYou.map(this.read);
  }

  get inFlight(): WorkReading[] {
    return this.bands.inFlight.map(this.read);
  }

  get onHold(): WorkReading[] {
    return this.bands.onHold.map(this.read);
  }

  get doneToday(): WorkReading[] {
    return this.bands.doneToday.map(this.read);
  }

  get doneEarlier(): WorkReading[] {
    return this.bands.doneEarlier.map(this.read);
  }

  private read = (work: Work): WorkReading =>
    new WorkReading(work, this.time.now, this.holdOn(work));

  private holdOn(work: Work) {
    return this.repositories.holdOn(work.repository);
  }
}
