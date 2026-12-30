/** Closes one thing that a scenario started. */
type Close = () => void | Promise<void>;

/**
 * What a scenario started, to be closed when it ends: the last first, and each though another fails. A step
 * that ran out of time goes on after that. What it still starts is closed at once, and the step fails, so
 * that it starts no more.
 */
export class Closing {
  private readonly open: Close[] = [];
  private isOver = false;

  async add(close: Close): Promise<void> {
    if (!this.isOver) {
      this.open.push(close);
      return;
    }
    await close();
    this.goesOn();
  }

  /** Throws when the scenario is over: nothing is to be started for it any more. */
  goesOn(): void {
    if (this.isOver) throw new Error('The scenario is over. A step of it still went on.');
  }

  async close(): Promise<void> {
    this.isOver = true;
    const failures: unknown[] = [];
    for (let next = this.open.pop(); next; next = this.open.pop()) {
      try {
        await next();
      } catch (failure) {
        failures.push(failure);
      }
    }
    if (failures.length === 1) throw failures[0];
    if (failures.length > 1) throw new AggregateError(failures, 'Several things failed to close.');
  }
}
