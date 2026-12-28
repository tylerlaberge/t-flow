import type { Attachment } from '../work/attachment.js';
import type { Question } from '../work/question.js';

interface EntryBase {
  id: string;
  /** Rises by one with each entry of a piece of work. */
  seq: number;
  /** When it was written, as an ISO 8601 time. */
  at: string;
  cycle: number;
  stage: string | null;
  step: string | null;
}

export type ToolState = 'running' | 'done' | 'failed' | 'interrupted';

/** Where the work changed hands, and when the system spoke. */
export type Marker =
  | 'added'
  | 'step-started'
  | 'approved'
  | 'changes-requested'
  | 'paused'
  | 'resumed'
  | 'interrupted'
  | 'server-restarted'
  /** Claude refused the agent: a limit of the plan is reached. The note names it, if known: `5-hour`. */
  | 'limit-reached'
  /** The agent goes on after that. The note is `unsure` when nobody could say that the limit has reset. */
  | 'limit-reset'
  | 'failed'
  | 'retried'
  | 'done';

/** One line of a session's transcript. */
export type Entry = EntryBase &
  (
    | { kind: 'instruction'; text: string }
    | { kind: 'message'; text: string; attachments: Attachment[] }
    | { kind: 'text'; text: string }
    | { kind: 'thinking'; seconds: number; text: string | null }
    | {
        kind: 'tool';
        tool: string;
        /** What it was called with, in a line: a command, a path, a pattern. */
        title: string;
        state: ToolState;
        /** Its outcome in a few words: `exit 1 · 2 failed, 9 passed`. */
        result: string | null;
        output: string | null;
        /** A unified diff, for a tool that changed a file. */
        diff: string | null;
        /** The entry of the subagent call this call was made inside. */
        parent: string | null;
      }
    | { kind: 'todos'; items: { text: string; state: 'done' | 'current' | 'pending' }[] }
    | { kind: 'handoff'; handoff: string; title: string }
    | { kind: 'question'; question: Question; answer: string | null }
    | { kind: 'marker'; marker: Marker; note: string | null }
  );

export type EntryKind = Entry['kind'];

export type EntryOf<Kind extends EntryKind> = Extract<Entry, { kind: Kind }>;
