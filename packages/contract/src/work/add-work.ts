export interface AddWork {
  /** An issue's number or link. Either this or `description`. */
  issue?: string | number;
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
