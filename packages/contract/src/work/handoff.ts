import type { Attachment } from './attachment.js';

export interface Link {
  label: string;
  url: string;
}

/** What the human decided at a gate. */
export interface Decision {
  kind: 'approved' | 'changes-requested';
  note: string | null;
}

/** What an agent hands over when it finishes a step. */
export interface Handoff {
  id: string;
  /** When it was handed over, as an ISO 8601 time. */
  at: string;
  cycle: number;
  stage: string;
  /** The agent's step that produced it. */
  step: string;
  title: string;
  /** One line for the board. */
  brief: string | null;
  /** Markdown. */
  summary: string;
  links: Link[];
  attachments: Attachment[];
  /** `null`: not decided, or no gate followed. */
  decision: Decision | null;
}
