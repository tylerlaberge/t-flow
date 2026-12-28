/** Does what is about the same thing one after the other, in the order it was asked for. */
export class InTurn {
  /** The last that was asked for of each thing, until it is over. */
  private readonly last = new Map<string, Promise<unknown>>();

  do<Result>(about: string, task: () => Promise<Result>): Promise<Result> {
    const before = this.last.get(about) ?? Promise.resolve();
    const result = before.then(task);
    const over = result
      .catch(() => undefined)
      .then(() => {
        if (this.last.get(about) === over) this.last.delete(about);
      });
    this.last.set(about, over);
    return result;
  }
}
