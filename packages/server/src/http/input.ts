import { z } from 'zod';
import { Refusal } from '../errors/refusal.js';
import { ZodIssues } from '../errors/zod-issues.js';

const WorkAddress = z.object({ id: z.string().min(1) });
const RepositoryQuery = z.object({ in: z.string().min(1).optional() });

/** Reads what a caller sent, through the schema of what the route takes. */
export class Input {
  /** What was sent, as the schema reads it. What does not fit is refused, each problem named. */
  read<Schema extends z.ZodType>(schema: Schema, sent: unknown): z.output<Schema> {
    const read = schema.safeParse(sent);
    if (read.success) return read.data;
    const issues = new ZodIssues(read.error).lines;
    throw new Refusal('invalid_input', issues[0] ?? 'What was sent is not valid.', issues);
  }

  /** The id of the piece of work an address names: `/api/work/:id/...`. */
  workId(params: unknown): string {
    return this.read(WorkAddress, params).id;
  }

  /** The id of the repository a request names: `?in=switchyard`. It may name none. */
  repository(query: unknown): string | undefined {
    return this.read(RepositoryQuery, query).in;
  }
}
