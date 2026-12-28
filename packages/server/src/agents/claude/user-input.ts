import type { SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';

type MessageId = NonNullable<SDKUserMessage['uuid']>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isMessageId(id: string): id is MessageId {
  return UUID.test(id);
}

/**
 * How Claude Code takes a message. A typed one it acts on, as it does when a person types it: an
 * `@path` attaches that file with no question asked, and a `/name` runs a command or a skill. A
 * composed one is delivered as it is written, for the agent to read.
 */
export type Delivery = 'typed' | 'composed';

/**
 * What T-Flow tells a Claude agent, as the stream of user messages its process reads. The
 * stream stays open while the agent lives: a message put in while the agent works is read
 * between its tool calls, and one put in while it rests begins its next turn.
 */
export class UserInput implements AsyncIterable<SDKUserMessage> {
  private readonly unread: SDKUserMessage[] = [];
  private wake: (() => void) | null = null;
  private closed = false;

  /** Puts in a message. Its id comes back on the turn that read it. */
  put(id: string, text: string, delivery: Delivery): void {
    if (!isMessageId(id))
      throw new TypeError(`A message to Claude Code needs a UUID for its id, not "${id}".`);
    this.unread.push({
      type: 'user',
      uuid: id,
      message: { role: 'user', content: text },
      parent_tool_use_id: null,
      ...(delivery === 'composed' ? { client_composed: true } : {}),
    });
    this.wake?.();
  }

  /** Ends the stream: the process takes no more, and ends. */
  close(): void {
    this.closed = true;
    this.wake?.();
  }

  async *[Symbol.asyncIterator](): AsyncGenerator<SDKUserMessage, void> {
    for (;;) {
      const next = this.unread.shift();
      if (next) {
        yield next;
      } else if (this.closed) {
        return;
      } else {
        await new Promise<void>((resolve) => {
          this.wake = resolve;
        });
        this.wake = null;
      }
    }
  }
}
