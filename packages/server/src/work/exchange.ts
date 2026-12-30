import type { Answer, Question } from '@t-flow/contract';
import type {
  FileForAgent,
  QuestionDraft,
  Todo,
  ToolCallFinished,
  ToolCallStarted,
} from '../agents/agent-runtime.js';
import { Refusal } from '../errors/refusal.js';
import type { MessageRead, Transcript } from '../session/transcript.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { FollowUps } from './follow-ups.js';
import type { Standing } from './standing.js';
import type { OpenQuestion } from './work-record.js';

/** A message of the human's, with where its files are for the agent to read. */
export interface MessageToRead extends MessageRead {
  files: FileForAgent[];
}

/**
 * What passes between an agent and the human: what the agent says and does, the questions it
 * asks, and the messages and answers it gets back.
 */
export class Exchange {
  constructor(
    private readonly standing: Standing,
    private readonly transcript: Transcript,
    private readonly followUps: FollowUps,
    private readonly ids: IdGenerator,
  ) {}

  private get record() {
    return this.standing.record;
  }

  /** The agent begins a new session, and is told all of this first. */
  startsOver(told: string): void {
    this.transcript.instruction(told);
  }

  says(text: string): void {
    this.record.said = text;
    this.transcript.text(text);
  }

  thinks(seconds: number, text: string | null): void {
    this.transcript.thinking(seconds, text);
  }

  plans(todos: Todo[]): void {
    this.transcript.todos(todos);
  }

  startsTool(call: ToolCallStarted): void {
    this.transcript.toolStarted(call);
    this.record.command = this.transcript.runningTool();
  }

  finishesTool(call: ToolCallFinished): void {
    this.transcript.toolFinished(call);
    this.record.command = this.transcript.runningTool();
  }

  /** Nothing can come of this call any more. */
  cutsOffTool(call: string): void {
    this.transcript.toolCutOff(call);
    this.record.command = this.transcript.runningTool();
  }

  /**
   * The agent's turn is over, and every call of its own with it, one whose end T-Flow was never told too.
   * Its subagents may go on.
   */
  endsItsTurn(): void {
    this.transcript.interruptOwnTools();
    this.record.command = null;
  }

  /** The agent asks the human, or needs a permission, and waits. Gives the question as it is kept. */
  asks(draft: QuestionDraft): Question {
    this.standing.mustBe(
      ['working'],
      'not_working',
      'An agent can only ask while it is working on a step.',
    );
    const { reference, ...asked } = draft;
    const question: Question = { id: this.ids.next(), ...asked };
    this.record.question = { ...question, reference, entry: this.transcript.question(question) };
    this.standing.become('asking');
    return question;
  }

  /** The work waits for the human's next message, with this as what they are asked. */
  awaitsReply(asked: string): void {
    this.record.question = {
      id: this.ids.next(),
      kind: 'reply',
      question: asked,
      detail: null,
      options: [],
      entry: null,
    };
    this.standing.become('asking');
  }

  /** The agent went on without the reply it was waiting for. */
  needsNoReply(): void {
    if (!this.standing.is('asking') || this.record.question?.kind !== 'reply') return;
    this.record.question = null;
    this.standing.become('working');
  }

  /** The question the work waits on. */
  openQuestion(): OpenQuestion {
    const { question } = this.record;
    if (!question || question.answer !== undefined) {
      throw new Refusal('no_question', 'The agent has asked nothing that is still open.');
    }
    return question;
  }

  /**
   * The human answers the open question: one of its options, or their own words. The answer is kept
   * with the question until the agent goes on with it.
   */
  answer(answer: Answer): void {
    const question = this.openQuestion();
    const words = this.wordsOf(question, answer);
    if (question.entry !== null) this.transcript.answered(question.entry, words);
    this.record.question = { ...question, answer };
  }

  /**
   * True when the agent can read a message now: it is asking, or it is between tool calls of its own on
   * its step or at a gate, whatever its subagents do in the background. Otherwise a message waits in the
   * queue. So does the reply that an agent stopped for, while there is no place for it to go on in.
   */
  get canRead(): boolean {
    if (this.standing.is('asking')) {
      return this.record.question?.entry !== null || this.standing.keepsItsPlace;
    }
    return this.standing.is('working', 'waiting') && this.record.command === null;
  }

  /** The agent reads a message. While it asks, the message is the answer. */
  read(message: MessageToRead): void {
    const question = this.record.question;
    if (question && question.entry !== null) {
      this.answer({ text: message.text });
      return;
    }
    const { files, ...read } = message;
    this.transcript.message(read);
    this.followUps.add({ kind: 'tell', work: this.record.id, message: { text: read.text, files } });
    if (!question) return;
    this.record.question = null;
    this.standing.become('working');
  }

  private wordsOf(question: Question, answer: Answer): string {
    if ('option' in answer) {
      const picked = question.options.find((option) => option.label === answer.option);
      if (!picked) {
        throw new Refusal('invalid_input', `"${answer.option}" is not one of the answers offered.`);
      }
      return picked.label;
    }
    const words = answer.text.trim();
    if (!words) throw new Refusal('invalid_input', 'An answer needs words.');
    return words;
  }
}
