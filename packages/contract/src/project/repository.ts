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

/** What `t-flow start` asks of a server that runs: to open the folder it was typed in. */
export interface OpenRepository {
  /** The folder, as a whole path. `null`: it is in no repository, and there is none to open. */
  directory: string | null;
}

/** What became of that. */
export interface OpenedRepository {
  /** `null`: there was none to open. */
  repository: KnownRepository | null;
  /** What the human should be told: what was moved or copied, and what is not read. */
  told: string[];
}

/** Something that opens the app once, in a browser that has no key yet. */
export interface Pass {
  pass: string;
}
