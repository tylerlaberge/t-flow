import type { Session, WorkState } from '@t-flow/contract';
import { enableStaticRendering } from 'mobx-react-lite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppStores } from '../../../src/app/app-stores';
import { QueuedMessages } from '../../../src/views/work/session/queued-messages';
import { WorkContext } from '../../../src/views/work/work-context';
import { FakeServices } from '../../fakes/services';
import { workAt } from '../../fakes/works';
import { World } from '../../fakes/world';
import { type ToolEntry, toolLine } from './tool-line';

const SUBAGENT = 'Agent code-reviewer · Review the diff';

/** What may run while a message waits, in the words of a scenario, and the lines that a session has then. */
export const RUNS: Readonly<Record<string, readonly ToolEntry[]>> = {
  'the agent runs a command': [toolLine(1, 'Bash pnpm vitest run', 'running')],
  'the agent waits for a subagent': [
    toolLine(1, SUBAGENT, 'running'),
    toolLine(2, 'Read src/export/csv-stream.ts', 'done', 1),
  ],
  'only a background subagent runs one': [
    toolLine(1, SUBAGENT, 'done'),
    toolLine(2, 'Bash pnpm lint', 'running', 1),
  ],
  'no command runs': [toolLine(1, 'Bash pnpm vitest run', 'done')],
};

/** A button as the human finds it: what it is called, what it says of itself, and whether it can be pressed. */
export interface DrawnButton {
  name: string;
  says: string | null;
  canBePressed: boolean;
}

/** The messages that wait in the session of one piece of work, drawn in no browser. */
export class DrawnQueue {
  private asked: { state: WorkState; lines: readonly ToolEntry[] } | null = null;
  private app: { stores: AppStores; services: FakeServices } | null = null;

  isOf(state: WorkState, lines: readonly ToolEntry[]): void {
    this.asked = { state, lines };
  }

  /** Opens the app at that work, over a server that has one message of the human's for its agent. */
  async open(): Promise<void> {
    if (this.asked === null) throw new Error('No step before this one has any work.');
    const { state, lines } = this.asked;
    const at = state === 'waiting' ? 'Approve the plan' : 'Implement';
    const work = workAt({ at, state });
    const server = new World();
    server.works.push(work);
    const session: Session = {
      entries: [...lines],
      queued: [{ id: 'message-1', text: 'Run only the replay tests.', attachments: [] }],
    };
    const answers = { ...server.answers, [`/api/work/${work.id}/session`]: session };
    enableStaticRendering(true);
    const services = new FakeServices(answers, `/work/${work.id}`);
    this.app = { services, stores: new AppStores(services) };
    this.app.stores.mount();
    await new Promise((resolve) => setImmediate(resolve));
    if (this.items.length !== 1) throw new Error('The app does not show one queued message.');
  }

  losesItsLink(): void {
    const { stores, services } = this.opened;
    services.events.drop();
    if (!stores.link.isLost) throw new Error('The app did not see that its link was lost.');
  }

  /** The buttons beside the message, from the left. */
  get buttons(): DrawnButton[] {
    const [message = ''] = this.items;
    return [...message.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(
      ([, attributes = '', inside = '']) => {
        const attribute = (name: string) =>
          new RegExp(` ${name}="([^"]*)"`).exec(attributes)?.[1] ?? null;
        return {
          name: attribute('aria-label') ?? inside.replace(/<[^>]+>/g, '').trim(),
          says: attribute('title'),
          canBePressed: attribute('disabled') === null,
        };
      },
    );
  }

  /** The markup of each message that waits. */
  private get items(): string[] {
    const { openWork } = this.opened.stores;
    if (!openWork) throw new Error('The app has no work open.');
    const queue = createElement(QueuedMessages);
    const drawn = renderToStaticMarkup(createElement(WorkContext, { value: openWork }, queue));
    return drawn.match(/<li.*?<\/li>/gs) ?? [];
  }

  private get opened() {
    if (this.app === null) throw new Error('The app was not opened yet.');
    return this.app;
  }
}
