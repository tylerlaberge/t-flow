import type { ErrorCode } from '@t-flow/contract';
import { ApiRefusal, ServerUnreachable } from './api-refusal';

interface RefusalBody {
  error: { code: string; message: string; issues?: string[]; details?: string };
}

function isRefusalBody(body: unknown): body is RefusalBody {
  if (typeof body !== 'object' || body === null || !('error' in body)) return false;
  const { error } = body;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  );
}

/**
 * Requests to the server the app was served from, as JSON. A refusal is thrown as an
 * `ApiRefusal`, and a server that does not answer as `ServerUnreachable`.
 */
export class Http {
  private noKey: () => void = () => {};

  /** Says each time the server refuses this browser because it does not have the key. */
  whenNoKey(told: () => void): void {
    this.noKey = told;
  }

  get<Body>(path: string): Promise<Body> {
    return this.json(path, { method: 'GET' });
  }

  /** `until` lets go of a request that is not waited for any more: the server then hears it end. */
  post<Body>(path: string, body?: unknown, until?: AbortSignal): Promise<Body> {
    const signal = until ?? null;
    if (body === undefined) return this.json(path, { method: 'POST', signal });
    return this.json(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  }

  delete<Body = void>(path: string): Promise<Body> {
    return this.json(path, { method: 'DELETE' });
  }

  /** Sends one file as a form, the way a browser's file picker would. */
  sendFile<Body>(path: string, file: File): Promise<Body> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.json(path, { method: 'POST', body: form });
  }

  /** Reads something the server serves as plain text: the bytes of a log, say. */
  async text(path: string): Promise<string> {
    const response = await this.send(path, { method: 'GET' });
    const text = await response.text();
    if (!response.ok) throw this.refusal(response, text);
    return text;
  }

  private async json<Body>(path: string, request: RequestInit): Promise<Body> {
    const response = await this.send(path, request);
    const text = await response.text();
    if (!response.ok) throw this.refusal(response, text);
    // The one place the app takes the server at its word: the contract says what this body is.
    return (text === '' ? undefined : JSON.parse(text)) as Body;
  }

  private async send(path: string, request: RequestInit): Promise<Response> {
    try {
      return await fetch(path, request);
    } catch {
      throw new ServerUnreachable();
    }
  }

  private refusal(response: Response, text: string): ApiRefusal {
    const body = this.parse(text);
    if (!isRefusalBody(body)) {
      return new ApiRefusal(response.status, 'unknown', text || response.statusText);
    }
    const { code, message, issues, details } = body.error;
    if (code === ('no_key' satisfies ErrorCode)) this.noKey();
    return new ApiRefusal(response.status, code, message, issues, details);
  }

  private parse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
