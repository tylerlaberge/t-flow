/** A site whose links T-Flow knows by their address, and calls what people there call them. */
export type LinkSite = 'github' | 'gitlab' | 'jira';

/** `ticket`: an issue. `change`: a pull or merge request. `page`: anything that T-Flow does not know. */
export type LinkKind = 'ticket' | 'change' | 'page';

/** A link of a piece of work: the one it came from, or one that its agent handed over. */
export interface WorkLink {
  url: string;
  kind: LinkKind;
  /** `null`: a page. */
  site: LinkSite | null;
  /** What it is called there: `#412`, `PR #441`, `MR !34`, `PAY-123`. A page: its label, or its host. */
  name: string;
}

/** A link, looked at before work is started from it. */
export interface LinkPreview extends WorkLink {
  /** The branch the work would get. `null`: nothing says yet which repository it is for. */
  branch: string | null;
  /** The repository it is an issue or a request of. `null`: its address names none, as Jira's do. */
  repository: LinkRepository | null;
}

/** The repository that a link is of, as far as its address says. */
export interface LinkRepository {
  /** What it is called there: `quietloop/ledger`, `acme/platform/ledger`. */
  name: string;
  /** The ids of those on the board that it is. None: it is not there. Several: it was cloned twice. */
  known: string[];
}
