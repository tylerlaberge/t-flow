/**
 * How a repository stands on the board.
 * - `ready`: the human trusts it, and agents run in it.
 * - `not-trusted`: nothing runs in it before they say so.
 * - `not-there`: the copy they trusted is not at its place now, so nothing can run in it.
 */
export type RepositoryStanding = 'ready' | 'not-trusted' | 'not-there';

/** A repository T-Flow has been opened in. */
export interface KnownRepository {
  /** By what a request names it, and the app's address: its folder's name, or that and a number. */
  id: string;
  /** `owner/name` from its GitHub remote, or its folder's name without one. */
  name: string;
  /** Where it is on this machine, or was when T-Flow last saw it. */
  directory: string;
  standing: RepositoryStanding;
}

/**
 * To put a repository on the board, by a folder that is in it: the one `t-flow start` was typed in while
 * a server runs, or one that the human named in the app.
 */
export interface OpenRepository {
  /** A whole path, or one from the human's home: `~/code/ledger`. `null`: there is none to open. */
  directory: string | null;
}

/** What became of that. */
export interface OpenedRepository {
  /** `null`: there was none to open. */
  repository: KnownRepository | null;
  /**
   * What the human should be told of it, a line for each thing: what was moved or copied, what is not
   * read, and what work there still waits for.
   */
  told: string[];
  /** Those of the lines that say what work waits for: a flow. The app shows that by itself. */
  lacks?: string[];
}

/** Something that opens the app once, in a browser that has no key yet. */
export interface Pass {
  pass: string;
}
