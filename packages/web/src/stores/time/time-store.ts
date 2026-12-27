import { makeAutoObservable } from 'mobx';
import type { Clock } from '../../services/time/clock';
import { startOfDay } from './spans';

/**
 * The time now, as something a screen can depend on. It moves once a second, which is what
 * makes every clock on the page run.
 */
export class TimeStore {
  now: number;
  private stop: (() => void) | null = null;

  constructor(private readonly clock: Pick<Clock, 'now' | 'every'>) {
    this.now = clock.now();
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = this.clock.every(1000, this.tick);
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /** The first moment of today, which only changes at midnight. */
  get today(): number {
    return startOfDay(this.now);
  }

  private tick = (): void => {
    this.now = this.clock.now();
  };
}
