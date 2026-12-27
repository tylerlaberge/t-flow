/** The time. Asked for through this port and never read directly, so that a test can set it. */
export abstract class Clock {
  abstract now(): Date;

  /** The time now as an ISO 8601 string, the form in which T-Flow stores and sends every time. */
  timestamp(): string {
    return this.now().toISOString();
  }
}

/** The machine's own clock. */
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
