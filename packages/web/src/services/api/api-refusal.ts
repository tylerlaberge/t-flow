/** The API said no. `code` says why, in a word; `message` is a sentence fit to show. */
export class ApiRefusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Each thing wrong with what was sent, when there are several. */
    readonly issues: string[] = [],
    /** For an error that T-Flow did not foresee: what it said, and where in T-Flow it came from. */
    readonly details: string | null = null,
  ) {
    super(message);
    this.name = 'ApiRefusal';
  }
}

/** The server did not answer at all: it is stopped, or out of reach. */
export class ServerUnreachable extends Error {
  constructor() {
    super('The T-Flow server cannot be reached.');
    this.name = 'ServerUnreachable';
  }
}
