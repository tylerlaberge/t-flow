export interface Attachment {
  id: string;
  name: string;
  mediaType: string;
  size: number;
  /** Who added it. */
  by: 'you' | 'agent';
  /** The stage the work was in when it was added: its last, for finished work. `null`: it came with the work. */
  stage: string | null;
  cycle: number;
  caption: string | null;
  /** Where its bytes are served. */
  url: string;
}

/** A file sent ahead of the work or the message it will be attached to. */
export interface Upload {
  id: string;
  name: string;
  size: number;
}
