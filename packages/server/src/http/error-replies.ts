import type { ApiErrorBody, ErrorCode } from '@t-flow/contract';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { ErrorWords } from '../errors/error-words.js';
import { Refusal } from '../errors/refusal.js';
import type { Log } from '../system/log.js';

/** The HTTP status each refusal is answered with. */
const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  not_found: 404,
  unknown_flow: 400,
  flow_not_written: 502,
  flows_not_valid: 409,
  claude_unavailable: 502,
  unknown_upload: 400,
  branch_exists: 409,
  no_commits: 409,
  note_required: 400,
  cannot_go_back: 409,
  not_waiting: 409,
  not_working: 409,
  not_running: 409,
  not_paused: 409,
  not_failed: 409,
  not_queued: 409,
  no_question: 409,
  named_by_human: 409,
  work_done: 409,
  already_delivered: 409,
  outside_worktree: 400,
  file_not_found: 400,
  not_this_server: 403,
  no_key: 401,
  not_trusted: 403,
  repository_needed: 400,
  unknown_repository: 404,
  repository_not_there: 409,
  cannot_open: 409,
  internal_error: 500,
};

/** An error of the web framework's own that blames the request: a body that is not JSON, say. */
const RequestError = z.object({ statusCode: z.number().min(400).max(499), message: z.string() });

/** Who is answered, and what they asked about. */
export interface Asker {
  /**
   * What tells them of an error that T-Flow did not foresee. `null`: they are not told why, since they did
   * not show T-Flow's key. An agent's shell may ask for a turn without it.
   */
  words: ErrorWords | null;
  /** The id of the work that they asked about. `undefined`: it was about none. */
  work: string | undefined;
}

/** Whoever asked in a way that leads to no route, so that nothing is known of them. */
const STRANGER: Asker = { words: null, work: undefined };

/** The one place an error becomes an answer: a refusal with its status, anything else a 500. */
export class ErrorReplies {
  constructor(private readonly log: Log) {}

  register(app: FastifyInstance, askerOf: (request: FastifyRequest) => Asker): void {
    app.setErrorHandler((error, request, reply) => this.answer(error, reply, askerOf(request)));
  }

  answer(error: unknown, reply: FastifyReply, asker = STRANGER): FastifyReply {
    const refusal = this.refusalOf(error, asker);
    return reply.status(STATUS[refusal.code]).send(this.bodyOf(refusal, asker));
  }

  /** The answer to an address the API does not have. */
  notFound(address: string): { status: number; body: ApiErrorBody } {
    const refusal = new Refusal('not_found', `T-Flow's API has nothing at ${address}.`);
    return { status: STATUS[refusal.code], body: this.bodyOf(refusal, STRANGER) };
  }

  private refusalOf(error: unknown, { words, work }: Asker): Refusal {
    if (error instanceof Refusal) {
      if (words === null) return error;
      const { code, message, issues, cause } = error;
      // It may repeat what another program printed.
      const said = issues.map((issue) => words.sentence(issue));
      return new Refusal(code, words.sentence(message), said, { cause });
    }
    const blamesRequest = RequestError.safeParse(error);
    if (blamesRequest.success) return new Refusal('invalid_input', blamesRequest.data.message);
    this.log.error('T-Flow failed to answer a request.', error, work);
    const why = words?.cause(error);
    const message = why
      ? `T-Flow failed to do this: ${why}`
      : 'T-Flow failed to do this. The app says why, under Errors.';
    return new Refusal('internal_error', message, [], { cause: error });
  }

  private bodyOf(refusal: Refusal, { words }: Asker): ApiErrorBody {
    const { code, message, issues } = refusal;
    const details = words?.details(refusal.cause);
    return {
      error: { code, message, ...(issues.length > 0 && { issues }), ...(details && { details }) },
    };
  }
}
