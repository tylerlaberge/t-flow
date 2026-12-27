/**
 * The places agents run in: only so many at once, and a queue behind them. An agent holds a
 * place while it works or waits for an answer.
 */
export class Places {
  constructor(
    readonly limit: number,
    /** How many places are held now. */
    private held: number,
    /** The last ticket given out to queued work. */
    private lastTicket: number,
  ) {}

  get running(): number {
    return this.held;
  }

  /** True while another agent may start within the limit. */
  get free(): boolean {
    return this.held < this.limit;
  }

  /** An agent starts. Over the limit too, when the human starts queued work now. */
  take(): void {
    this.held += 1;
  }

  give(): void {
    this.held -= 1;
  }

  /** A ticket for the back of the queue: work starts in the order of its tickets. */
  ticket(): number {
    this.lastTicket += 1;
    return this.lastTicket;
  }
}
