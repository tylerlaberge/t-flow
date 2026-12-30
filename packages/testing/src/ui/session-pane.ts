import type { Locator, Page } from '@playwright/test';

/**
 * The agent's session: its transcript, as a Claude Code session shows it, and under it the todo
 * strip, the queued messages and the composer.
 */
export class SessionPane {
  constructor(private readonly page: Page) {}

  private get pane(): Locator {
    return this.page.getByRole('region', { name: "The agent's session" });
  }

  /** The line over the transcript: "working · Implement", "waiting on you", "asking you". */
  get status(): Locator {
    return this.pane.getByRole('status');
  }

  /** The transcript. */
  get log(): Locator {
    return this.pane.getByRole('log', { name: 'Session transcript' });
  }

  // What is in the transcript

  /** A message of the human's. */
  message(text: string): Locator {
    return this.log.getByRole('article', { name: 'You' }).filter({ hasText: text });
  }

  /** Something the agent said, drawn from its markdown. */
  said(text: string): Locator {
    return this.log.getByRole('article', { name: 'Agent' }).filter({ hasText: text });
  }

  /** A tool call: one line, named for the tool and what it was called with, that opens. */
  tool(title: string): Locator {
    return this.log.getByRole('group', { name: title, exact: true });
  }

  /** The line of a tool call, to click it open or shut. */
  toolLine(title: string): Locator {
    return this.tool(title).locator('summary');
  }

  /** The diff of an edit, as a table of its lines. */
  diff(path: string): Locator {
    return this.log.getByRole('table', { name: `Changes to ${path}` });
  }

  /** A run of tool calls folded into one line: "8 tool calls". */
  get foldedCalls(): Locator {
    return this.log.getByRole('button', { name: /^\d+ tool calls/ });
  }

  /** The line a thought folds to: "Thought for 12s". */
  thought(seconds: number): Locator {
    return this.log.getByRole('group', { name: `Thought for ${seconds}s` });
  }

  /** A rule across the log where the work changed hands or the system spoke. */
  marker(text: string | RegExp): Locator {
    return this.log.getByRole('note').filter({ hasText: text });
  }

  /** What the agent was told at a step, which opens under that step's marker. */
  told(stepMarker: string): Locator {
    return this.log.getByRole('group', { name: `What the agent was told: ${stepMarker}` });
  }

  /** The card that stands in the log where the agent handed its step over. */
  handedOff(title: string): Locator {
    return this.log.getByRole('article', { name: `Handed off: ${title}` });
  }

  /** The card of a question the agent asks, with its answers as buttons. */
  get question(): Locator {
    return this.log.getByRole('group', { name: 'The agent asks' });
  }

  /** The card of a permission the agent asks for. */
  get permission(): Locator {
    return this.log.getByRole('group', { name: 'Permission' });
  }

  /** The one-line record a question folds to once it is answered. */
  answered(answer: string): Locator {
    return this.log.getByText(`You answered: ${answer}`);
  }

  // Under the transcript

  /** The strip that shows the agent's todo list in a line: "Todo 4/7", and opens to the list. */
  get todoStrip(): Locator {
    return this.pane.getByRole('group', { name: /^Todo \d+\/\d+/ });
  }

  /** Messages the agent has not read yet. */
  get queued(): Locator {
    return this.pane.getByRole('list', { name: 'Queued messages' }).getByRole('listitem');
  }

  takeBack(text: string): Locator {
    return this.queued
      .filter({ hasText: text })
      .getByRole('button', { name: 'Take this message back' });
  }

  /** What has a queued message read now. It says so when it stops the command that runs. */
  sendNow(text: string, name: 'Send now' | 'Stop and send now'): Locator {
    return this.queued.filter({ hasText: text }).getByRole('button', { name, exact: true });
  }

  /** The box to write to the agent. Its label changes with what the agent expects. */
  get composer(): Locator {
    return this.pane.getByRole('textbox', { name: /^(Message|Answer) the agent$/ });
  }

  /** Send (the agent is idle), Queue (it is working) or Answer (it asked). */
  send(name: 'Send' | 'Queue' | 'Answer'): Locator {
    return this.pane.getByRole('button', { name, exact: true });
  }

  get interrupt(): Locator {
    return this.pane.getByRole('button', { name: /^Interrupt/ });
  }

  get pause(): Locator {
    return this.pane.getByRole('button', { name: 'Pause', exact: true });
  }

  get resume(): Locator {
    return this.pane.getByRole('button', { name: 'Resume', exact: true });
  }

  get follow(): Locator {
    return this.pane.getByRole('button', { name: 'Follow' });
  }

  get foldAll(): Locator {
    return this.pane.getByRole('button', { name: 'Fold all' });
  }

  /** The file picker behind "Attach a file". */
  get fileInput(): Locator {
    return this.pane.locator('input[type="file"]');
  }

  /** A file waiting to go with the next message. */
  attached(fileName: string): Locator {
    return this.pane.getByRole('list', { name: 'Files to send' }).getByText(fileName);
  }

  /** Writes a message and sends it with Enter. */
  async say(text: string): Promise<void> {
    await this.composer.fill(text);
    await this.composer.press('Enter');
  }
}
