import type { Attachment, Upload } from '@t-flow/contract';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { Refusal } from '../errors/refusal.js';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { AttachmentDesk, IncomingFile } from './attachment-desk.js';
import { ByteRange } from './byte-range.js';
import type { FileStore } from './file-store.js';

const AttachmentAddress = z.object({ id: z.string().min(1) });
const RangeHeader = z.object({ range: z.string().optional() });

/** `/api/uploads` and the attachments of work: files coming in, and their bytes going out. */
export class AttachmentRoutes extends Routes {
  constructor(
    private readonly desk: AttachmentDesk,
    private readonly files: FileStore,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.post('/api/uploads', async (request, reply): Promise<Upload> => {
      const file = await this.fileIn(request);
      reply.status(201);
      return this.desk.upload(file);
    });

    app.post('/api/work/:id/attachments', async (request, reply): Promise<Attachment> => {
      const file = await this.fileIn(request);
      reply.status(201);
      return this.desk.attach(this.input.workId(request.params), file);
    });

    app.get('/api/work/:id/attachments', (request): { attachments: Attachment[] } => ({
      attachments: this.desk.ofWork(this.input.workId(request.params)),
    }));

    app.get('/api/attachments/:id', (request, reply) => {
      const { id, name, mediaType, size } = this.desk.find(
        this.input.read(AttachmentAddress, request.params).id,
      );
      const range = ByteRange.of(this.input.read(RangeHeader, request.headers).range, size);
      // A file an agent attached is never trusted as a page of the app: it is shown as the kind
      // of file it says it is, and a document among them runs no script here.
      reply
        .type(mediaType)
        .header('accept-ranges', 'bytes')
        .header('x-content-type-options', 'nosniff')
        .header('content-security-policy', 'sandbox')
        .header('content-disposition', `inline; filename*=UTF-8''${encodeURIComponent(name)}`);
      if (range === 'unsatisfiable') {
        return reply.status(416).header('content-range', `bytes */${size}`).send();
      }
      if (range === null) {
        return reply.header('content-length', size).send(this.files.read(id, name));
      }
      return reply
        .status(206)
        .header('content-range', range.contentRange(size))
        .header('content-length', range.length)
        .send(this.files.read(id, name, range));
    });
  }

  /** The one file a multipart request carries. */
  private async fileIn(request: FastifyRequest): Promise<IncomingFile> {
    const part = await request.file();
    if (!part) throw new Refusal('invalid_input', 'Send one file, as multipart form data.');
    return { name: part.filename, bytes: part.file, wasCutShort: () => part.file.truncated };
  }
}
