import type { ApiErrorBody, ErrorCode } from '@t-flow/contract';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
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
  issue_not_found: 404,
  github_unavailable: 502,
  branch_exists: 409,
  note_required: 400,
  cannot_go_back: 409,
  not_waiting: 409,
  not_working: 409,
  not_running: 409,
  not_paused: 409,
  not_failed: 409,
  not_queued: 409,
  no_question: 409,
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

/** The one place an error becomes an answer: a refusal with its status, anything else a 500. */
export class ErrorReplies {
  constructor(private readonly log: Log) {}

  register(app: FastifyInstance): void {
    app.setErrorHandler((error, _request, reply) => this.answer(error, reply));
  }

  answer(error: unknown, reply: FastifyReply): FastifyReply {
    const refusal = this.refusalOf(error);
    return reply.status(STATUS[refusal.code]).send(this.bodyOf(refusal));
  }

  /** The answer to an address the API does not have. */
  notFound(address: string): { status: number; body: ApiErrorBody } {
    const refusal = new Refusal('not_found', `T-Flow's API has nothing at ${address}.`);
    return { status: STATUS[refusal.code], body: this.bodyOf(refusal) };
  }

  private refusalOf(error: unknown): Refusal {
    if (error instanceof Refusal) return error;
    const blamesRequest = RequestError.safeParse(error);
    if (blamesRequest.success) return new Refusal('invalid_input', blamesRequest.data.message);
    this.log.error('T-Flow failed to answer a request.', error);
    return new Refusal('internal_error', 'T-Flow failed to do this. Its terminal says why.');
  }

  private bodyOf(refusal: Refusal): ApiErrorBody {
    const { code, message, issues } = refusal;
    return { error: issues.length > 0 ? { code, message, issues } : { code, message } };
  }
}
