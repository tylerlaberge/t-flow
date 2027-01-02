/** How many errors are kept, the newest of them. One that comes again and again must not fill the memory. */
export const MOST_ERRORS = 500;

/** Something that went wrong in T-Flow itself, as it was written to its terminal. */
export interface ServerError {
  id: string;
  at: string;
  /** What T-Flow could not do. */
  message: string;
  /** What the error itself said. `null`: there is nothing but the message. A long one is cut. */
  cause: string | null;
  /** All that is known of the error: what it said, and where in T-Flow it came from. A long one is cut. */
  details: string | null;
  /** The id of the work that it is about, which may be off the board by now. `null`: it is about none. */
  work: string | null;
}

/** `GET /api/errors`: what went wrong since T-Flow was started. Nothing of it outlives the server. */
export interface ServerErrors {
  /** The newest first. */
  errors: ServerError[];
  /** How many older ones are not kept any more. */
  dropped: number;
}
