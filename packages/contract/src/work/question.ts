/** `reply`: the agent stopped without handing over, and waits for a message. */
export type QuestionKind = 'question' | 'permission' | 'reply';

export interface QuestionOption {
  label: string;
  description: string | null;
}

/** The beginning of a text, and how much of it is not here. */
export interface Excerpt {
  text: string;
  /** How many characters follow. 0: this is the whole text. */
  more: number;
}

/**
 * The call a permission is asked for, as far as `question` does not tell it: together they are
 * everything the human allows.
 */
export interface AskedCall {
  /** The text the call takes out of a file. `null`: it takes none out, or does not say which. */
  removes: Excerpt | null;
  /** The text it puts into a file. `null`: it writes to none. */
  adds: Excerpt | null;
  /** Whatever else the tool is called with, as JSON. */
  rest: string | null;
  /** Why Claude Code asks and does not decide by itself, in its own words. */
  reason: string | null;
  /** The path that made it ask. */
  blockedPath: string | null;
}

export interface Question {
  id: string;
  kind: QuestionKind;
  /** What is asked. For a permission, the tool with its command, its file or its whole input. */
  question: string;
  /** More of it, in Markdown. For a permission, what the agent says the call is for. */
  detail: string | null;
  options: QuestionOption[];
  /** Only a permission has it. */
  call?: AskedCall | undefined;
}

/** An answer to the open question: one of its options by label, or free text. */
export type Answer = { option: string } | { text: string };
