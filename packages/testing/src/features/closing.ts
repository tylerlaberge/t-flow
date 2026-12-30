/** Closes one thing that a scenario started. */
type Close = () => void | Promise<void>;

/**
 * What a scenario started, to be closed when it ends: the last first, and each though another fails. What
 * is started only after that, by a step that ran out of time and went on, is closed at once.
 */
export class Closing {
  private readonly open: Close[] = [];
  private isOver = false;

  async add(close: Close): Promise<void> {
    if (this.isOver) await close();
    else this.open.push(close);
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
