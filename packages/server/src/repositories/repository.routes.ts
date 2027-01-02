import { isAbsolute } from 'node:path';
import type { KnownRepository, OpenedRepository } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import type { FlowsFile } from '../flows/flows-file.js';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Log } from '../system/log.js';
import type { Openings } from './openings.js';
import type { Repositories } from './repositories.js';
import { wholePathOf } from './typed-folder.js';

const WholePath = z.string().refine(isAbsolute, 'a folder is named by its whole path');
const KnownQuery = z.object({ at: WholePath.optional() });
const OpenBody = z.object({ directory: z.string().nullable() });

/**
 * `/api/repositories`: the repositories of the board, and opening one more. That is asked for by
 * `t-flow start`, typed in it, and by the human, who names its folder in the app.
 */
export class RepositoryRoutes extends Routes {
  constructor(
    private readonly repositories: Repositories,
    private readonly openings: Pick<Openings, 'open'>,
    private readonly flows: Pick<FlowsFile, 'lacking'>,
    private readonly userHome: string,
    private readonly input: Input,
    private readonly log: Log,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    // `at`: only the one whose git folder is this, if the copy there is the one on the board.
    app.get('/api/repositories', async (request): Promise<{ repositories: KnownRepository[] }> => {
      const { at } = this.input.read(KnownQuery, request.query);
      if (at === undefined) return { repositories: await this.repositories.lookedAt() };
      const there = await this.repositories.at(at);
      return { repositories: there ? [there.shown] : [] };
    });

    // A repository is opened before anybody was asked whether they trust it, and nothing runs in it.
    app.post(
      '/api/repositories',
      { config: { about: 'seen-to-by-the-route' } },
      async (request): Promise<OpenedRepository> => {
        const { directory } = this.input.read(OpenBody, request.body);
        const folder = directory === null ? null : wholePathOf(directory, this.userHome);
        // Whoever types it may have plugged a disk back in: any may be there again.
        const looked = this.repositories.lookAtAll();
        const opened = folder === null ? null : await this.open(folder);
        await looked;
        const repository = opened?.repository.shown ?? null;
        const lacks = this.flows.lacking();
        return { repository, told: [...(opened?.told ?? []), ...lacks], lacks };
      },
    );
  }

  private async open(directory: string) {
    try {
      return await this.openings.open(directory);
    } catch (error) {
      if (!(error instanceof CannotStart)) throw error;
      const { message, cause } = error;
      // What T-Flow refuses by itself has nothing behind it, and is no error.
      if (cause !== undefined) this.log.error('T-Flow could not open a repository.', cause);
      throw new Refusal('cannot_open', message, [], { cause });
    }
  }
}
