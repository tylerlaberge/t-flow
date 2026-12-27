/** `reply`: the agent stopped without handing over, and waits for a message. */
export type QuestionKind = 'question' | 'permission' | 'reply';

export interface QuestionOption {
  label: string;
  description: string | null;
}

export interface Question {
  id: string;
  kind: QuestionKind;
  question: string;
  detail: string | null;
  options: QuestionOption[];
}

/** An answer to the open question: one of its options by label, or free text. */
export type Answer = { option: string } | { text: string };
