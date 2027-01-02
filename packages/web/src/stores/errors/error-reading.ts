import type { ServerError } from '@t-flow/contract';
import { dayBefore, timeOf, timeOfDayExactly } from '../time/spans';
import type { WorksStore } from '../works/works-store';

/** The work that an error is about. `id` is `null` once it is off the board: nothing leads to it then. */
export interface ErrorsWork {
  id: string | null;
  title: string;
}

/** One error of T-Flow's, as the list says it. */
export class ErrorReading {
  constructor(
    private readonly error: ServerError,
    private readonly works: Pick<WorksStore, 'find' | 'loaded'>,
    /** The first moment of today. */
    private readonly today: number,
  ) {}

  get id(): string {
    return this.error.id;
  }

  /** As the server wrote it, for a program to read. */
  get at(): string {
    return this.error.at;
  }

  /** `14:02:31`, and the day before it where that was not today. */
  get time(): string {
    const at = timeOf(this.error.at);
    return [dayBefore(at, this.today), timeOfDayExactly(at)].filter(Boolean).join(' ');
  }

  get message(): string {
    return this.error.message;
  }

  get cause(): string | null {
    return this.error.cause;
  }

  get details(): string | null {
    return this.error.details;
  }

  /** `null`: it is about none, or it is not known yet what there is. */
  get work(): ErrorsWork | null {
    const { work: id } = this.error;
    if (id === null) return null;
    const work = this.works.find(id);
    if (work) return { id, title: work.title };
    return this.works.loaded ? { id: null, title: 'work that was discarded' } : null;
  }
}
