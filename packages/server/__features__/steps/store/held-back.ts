import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { MessageRepository } from '../../../src/session/message.repository.js';
import { Database } from '../../../src/store/database.js';

/**
 * What a T-Flow has on its disk of a message that it held back though it should not have. No agent can be led
 * there any more, so a scenario writes it into the database of the server that it started.
 */
export class HeldBack {
  constructor(private readonly world: TFlowWorld) {}

  /** The message waits, as one that the human sent does. The server may run: it reads the queue at each move. */
  async message(text: string): Promise<void> {
    await this.inTheDatabase((database, work) =>
      new MessageRepository(database).insert({
        id: 'held-back',
        work,
        text,
        attachments: [],
        state: 'queued',
      }),
    );
  }

  /** The work is said to be in the middle of this call. The server has to be stopped. */
  async forTheCall(written: string): Promise<void> {
    await this.inTheDatabase((database, work) =>
      database.run('UPDATE work SET command = ? WHERE id = ?', written, work),
    );
  }

  private async inTheDatabase(write: (database: Database, work: string) => void): Promise<void> {
    const { project } = await this.world.tFlow();
    const database = new Database(project.home.path('t-flow.db'));
    try {
      write(database, this.world.work.id);
    } finally {
      database.close();
    }
  }
}
