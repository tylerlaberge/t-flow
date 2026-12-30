import type { Answer, MessageReceipt, SendMessage } from '@t-flow/contract';
import type { Uploads } from '../attachments/uploads.js';
import { Refusal } from '../errors/refusal.js';
import type { Move } from '../moves/move.js';
import type { Moves } from '../moves/moves.js';
import type { Workplaces } from '../repositories/workplaces.js';
import type { IdGenerator } from '../system/id-generator.js';
import { InTurn } from '../system/in-turn.js';
import type { Work } from '../work/work.js';
import type { WorkRecord } from '../work/work-record.js';
import type { Mailbox } from './mailbox.js';
import type { MessageRepository, StoredMessage } from './message.repository.js';

/**
 * What the human says to an agent: messages, which are read at once or queued, and answers to
 * its questions. Until the agent reads a queued message, the human can take it back, or have it read now.
 */
export class Conversation {
  /** Two messages at one moment have one worktree made for them. */
  private readonly inTurn = new InTurn();

  constructor(
    private readonly moves: Moves,
    private readonly mailbox: Mailbox,
    private readonly messages: MessageRepository,
    private readonly uploads: Uploads,
    private readonly ids: IdGenerator,
    private readonly workplaces: Pick<Workplaces, 'toBeWrittenTo'>,
  ) {}

  /**
   * Sends the agent a message. The receipt says whether it was read at once or is queued. The agent of work
   * at a gate gets its worktree made anew for it, when that is gone. With nothing to make it from, the
   * message is refused, so that the human still has it.
   */
  async say(workId: string, message: SendMessage): Promise<MessageReceipt> {
    const sent = await this.inTurn.do(workId, async () => {
      const workplace = await this.workplaces.toBeWrittenTo(workId);
      if (workplace.kind === 'lost') throw new Refusal('repository_not_there', workplace.why);
      const said = this.moves.make((move) => {
        const work = move.work(workId);
        const posted = this.post(move, work, message);
        work.isAt(workplace);
        return posted;
      });
      // It is saved by now. The next message need not wait until the agent has this one.
      return { said };
    });
    return this.receiptOf(workId, await sent.said);
  }

  takeBack(workId: string, messageId: string): Promise<void> {
    return this.moves.make((move) => {
      const work = move.work(workId);
      this.messages.delete(this.unread(work, messageId).id);
      move.news.queueChanged(work.id);
    });
  }

  /**
   * Has the agent read a queued message now. The call that it is in the middle of is stopped for that, and
   * the move then hands it every message that waits, in order.
   */
  async sendNow(workId: string, messageId: string): Promise<MessageReceipt> {
    await this.moves.make((move) => {
      const work = move.work(workId);
      this.unread(work, messageId);
      work.makesWayForMail();
    });
    return this.receiptOf(workId, messageId);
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

  /** What became of a message, once the move that it was part of is over. */
  private receiptOf(workId: string, id: string): MessageReceipt {
    return { id, state: this.messages.find(workId, id)?.state ?? 'delivered' };
  }

  /** The message, which its agent has not read. */
  private unread(work: Work, id: string): StoredMessage {
    const message = this.messages.find(work.id, id);
    if (!message) throw new Refusal('not_found', `There is no message "${id}".`);
    if (message.state === 'delivered') {
      throw new Refusal('already_delivered', 'The agent has read this message already.');
    }
    return message;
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
