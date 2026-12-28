import type { Answer, MessageReceipt, SendMessage } from '@t-flow/contract';
import type { Uploads } from '../attachments/uploads.js';
import { Refusal } from '../errors/refusal.js';
import type { Move } from '../moves/move.js';
import type { Moves } from '../moves/moves.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Work } from '../work/work.js';
import type { WorkRecord } from '../work/work-record.js';
import type { Mailbox } from './mailbox.js';
import type { MessageRepository } from './message.repository.js';

/**
 * What the human says to an agent: messages, which are read at once or queued, and answers to
 * its questions. A queued message can be taken back until the agent reads it.
 */
export class Conversation {
  constructor(
    private readonly moves: Moves,
    private readonly mailbox: Mailbox,
    private readonly messages: MessageRepository,
    private readonly uploads: Uploads,
    private readonly ids: IdGenerator,
  ) {}

  /** Sends the agent a message. The receipt says whether it was read at once or is queued. */
  async say(workId: string, message: SendMessage): Promise<MessageReceipt> {
    const id = await this.moves.make((move) => this.post(move, move.work(workId), message));
    const state = this.messages.find(workId, id)?.state ?? 'delivered';
    return { id, state };
  }

  takeBack(workId: string, messageId: string): Promise<void> {
    return this.moves.make((move) => {
      const work = move.work(workId);
      const message = this.messages.find(work.id, messageId);
      if (!message) throw new Refusal('not_found', `There is no message "${messageId}".`);
      if (message.state === 'delivered') {
        throw new Refusal('already_delivered', 'The agent has read this message already.');
      }
      this.messages.delete(message.id);
      move.news.queueChanged(work.id);
    });
  }

  /** Answers the agent's open question. An agent that only waits for a reply gets it as a message. */
  answer(workId: string, answer: Answer): Promise<WorkRecord> {
    return this.moves.make((move) => {
      const work = move.work(workId);
      const question = work.openQuestion();
      if (question.kind === 'reply' && 'text' in answer)
        this.post(move, work, { text: answer.text });
      else work.answer(answer);
      return work.record;
    });
  }

  /**
   * Puts a message in the work's queue, with its files as attachments of the work. The move
   * hands it to the agent before it ends, if the agent can read now.
   */
  private post(move: Move, work: Work, message: SendMessage): string {
    if (work.state === 'done') {
      throw new Refusal('work_done', `"${work.record.title}" is done: its agent is gone.`);
    }
    const text = message.text.trim();
    if (!text) throw new Refusal('invalid_input', 'A message needs words.');
    const id = this.ids.next();
    const files = this.uploads.claim(work, message.attachments ?? [], false);
    this.mailbox.post(
      { id, work: work.id, text, attachments: files.map((file) => file.id), state: 'queued' },
      move.news,
    );
    return id;
  }
}
