import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { EventStream } from './event-stream.js';
import type {
  AddWork,
  Attachment,
  Flows,
  Handoff,
  History,
  IssuePreview,
  Models,
  Project,
  QueuedMessage,
  Session,
  Upload,
  Work,
} from './types.js';

/** The API said no. `code` says why, in a word a caller can act on. */
export class ApiRefusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Each thing wrong with the input, when there are several. */
    readonly issues: string[] = [],
  ) {
    super(`${status} ${code}: ${message}`);
  }
}

export interface Download {
  status: number;
  contentType: string | null;
  contentRange: string | null;
  bytes: Buffer;
}

/** T-Flow's HTTP API, one method per operation. A refusal is thrown as an `ApiRefusal`. */
export class ApiClient {
  constructor(private readonly server: { readonly url: string }) {}

  health(): Promise<{ status: string; version: string }> {
    return this.get('/api/health');
  }

  project(): Promise<Project> {
    return this.get('/api/project');
  }

  flows(): Promise<Flows> {
    return this.get('/api/flows');
  }

  /** The models an agent can run with, and the one it gets when none is named. */
  models(): Promise<Models> {
    return this.get('/api/models');
  }

  /** Looks an issue up on GitHub, by number or link, to preview it before adding work. */
  issue(reference: string | number): Promise<IssuePreview> {
    return this.get(`/api/issue?ref=${encodeURIComponent(String(reference))}`);
  }

  async listWork(): Promise<Work[]> {
    const { work } = await this.get<{ work: Work[] }>('/api/work');
    return work;
  }

  addWork(input: AddWork): Promise<Work> {
    return this.post('/api/work', input);
  }

  work(id: string): Promise<Work> {
    return this.get(`/api/work/${id}`);
  }

  /** Stops the work's agent and discards the work, its worktree and its branch. */
  removeWork(id: string): Promise<void> {
    return this.delete(`/api/work/${id}`);
  }

  approve(id: string, note?: string): Promise<Work> {
    return this.post(`/api/work/${id}/approve`, { note });
  }

  requestChanges(id: string, note?: string): Promise<Work> {
    return this.post(`/api/work/${id}/request-changes`, { note });
  }

  pause(id: string): Promise<Work> {
    return this.post(`/api/work/${id}/pause`);
  }

  resume(id: string): Promise<Work> {
    return this.post(`/api/work/${id}/resume`);
  }

  interrupt(id: string): Promise<Work> {
    return this.post(`/api/work/${id}/interrupt`);
  }

  retry(id: string): Promise<Work> {
    return this.post(`/api/work/${id}/retry`);
  }

  /** Starts queued work at once, over the limit. */
  startNow(id: string): Promise<Work> {
    return this.post(`/api/work/${id}/start-now`);
  }

  session(id: string, options: { after?: number } = {}): Promise<Session> {
    const query = options.after === undefined ? '' : `?after=${options.after}`;
    return this.get(`/api/work/${id}/session${query}`);
  }

  /** Sends the agent a message. The answer says whether it was read at once or is queued. */
  say(
    id: string,
    text: string,
    options: { attachments?: string[] } = {},
  ): Promise<{ id: string; state: 'delivered' | 'queued' }> {
    return this.post(`/api/work/${id}/messages`, { text, ...options });
  }

  takeBack(id: string, message: Pick<QueuedMessage, 'id'>): Promise<void> {
    return this.delete(`/api/work/${id}/messages/${message.id}`);
  }

  /** Answers the agent's open question: one of its options by label, or free text. */
  answer(id: string, answer: { option: string } | { text: string }): Promise<Work> {
    return this.post(`/api/work/${id}/answer`, answer);
  }

  async handoffs(id: string): Promise<Handoff[]> {
    const { handoffs } = await this.get<{ handoffs: Handoff[] }>(`/api/work/${id}/handoffs`);
    return handoffs;
  }

  history(id: string): Promise<History> {
    return this.get(`/api/work/${id}/history`);
  }

  async attachments(id: string): Promise<Attachment[]> {
    const { attachments } = await this.get<{ attachments: Attachment[] }>(
      `/api/work/${id}/attachments`,
    );
    return attachments;
  }

  /** Adds a file to a piece of work, as the human. */
  attach(id: string, filePath: string): Promise<Attachment> {
    return this.sendFile(`/api/work/${id}/attachments`, filePath);
  }

  /** Uploads a file ahead of the work or the message it will be attached to. */
  upload(filePath: string): Promise<Upload> {
    return this.sendFile('/api/uploads', filePath);
  }

  async download(attachment: Pick<Attachment, 'url'>, range?: string): Promise<Download> {
    const response = await fetch(new URL(attachment.url, this.server.url), {
      headers: range ? { range } : {},
    });
    return {
      status: response.status,
      contentType: response.headers.get('content-type'),
      contentRange: response.headers.get('content-range'),
      bytes: Buffer.from(await response.arrayBuffer()),
    };
  }

  /** Opens the stream of everything that changes. `since` asks for what was missed after an event. */
  events(options: { since?: string } = {}): Promise<EventStream> {
    return EventStream.open(new URL('/api/events', this.server.url), options.since);
  }

  /** The app itself: the page a browser gets. */
  async page(path = '/'): Promise<{ status: number; contentType: string | null; body: string }> {
    const response = await fetch(new URL(path, this.server.url));
    return {
      status: response.status,
      contentType: response.headers.get('content-type'),
      body: await response.text(),
    };
  }

  get<Body>(path: string): Promise<Body> {
    return this.request('GET', path);
  }

  post<Body>(path: string, body?: unknown): Promise<Body> {
    return this.request('POST', path, body);
  }

  delete<Body = void>(path: string): Promise<Body> {
    return this.request('DELETE', path);
  }

  private async sendFile<Body>(path: string, filePath: string): Promise<Body> {
    const form = new FormData();
    form.append('file', new Blob([await readFile(filePath)]), basename(filePath));
    return this.read(await fetch(new URL(path, this.server.url), { method: 'POST', body: form }));
  }

  private async request<Body>(method: string, path: string, body?: unknown): Promise<Body> {
    const response = await fetch(new URL(path, this.server.url), {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return this.read(response);
  }

  private async read<Body>(response: Response): Promise<Body> {
    const text = await response.text();
    const body = text ? JSON.parse(text) : undefined;
    if (!response.ok) {
      const error = body?.error ?? {};
      throw new ApiRefusal(
        response.status,
        error.code ?? 'unknown',
        error.message ?? text,
        error.issues,
      );
    }
    return body as Body;
  }
}
