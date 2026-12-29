export interface AddWork {
  /** A link to the work, on any site. Either this or `description`. */
  link?: string;
  /** The work in the human's words. Its first line is the title. */
  description?: string;
  note?: string;
  /** A flow's id. Left out: the default flow. */
  flow?: string;
  /** The model its agent runs with, by id or alias. Left out: the flow's, or else the default. */
  model?: string;
  branch?: string;
  /** Ids of files uploaded for it. */
  attachments?: string[];
}
