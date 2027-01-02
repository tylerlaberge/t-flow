import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import type { Cookie } from '../server/t-flow-server.js';
import { EventStream } from './event-stream.js';
import type {
  AddWork,
  Attachment,
  DescribedFlow,
  Flow,
  FlowDraft,
  Flows,
  Handoff,
  History,
  KnownRepository,
  LinkPreview,
  Models,
  OpenedRepository,
  Project,
  QueuedMessage,
  ServerErrors,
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
    /** All that is known of an error that T-Flow did not foresee. `null`: it told nothing of that. */
    readonly details: string | null = null,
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

/** Where a client finds the server, and the cookie it shows the key in. `null`: it has no key. */
export interface Reached {
  readonly url: string;
  readonly cookie: Cookie | null;
}

/** T-Flow's HTTP API, one method per operation. A refusal is thrown as an `ApiRefusal`. */
export class ApiClient {
  constructor(
    private readonly server: Reached,
    /** The repository its requests name, where they are about one. `null`: they name none. */
    private readonly repository: string | null = null,
  ) {}

  /**
   * The same server, asked about one repository of the board: `ledger`. A request that names none is
   * about the only one there is, and is refused where there are several.
   */
  in(repository: string): ApiClient {
    return new ApiClient(this.server, repository);
  }

  health(): Promise<{ status: string; version: string }> {
    return this.get('/api/health');
  }

  project(): Promise<Project> {
    return this.get(this.scoped('/api/project'));
  }

  /** What went wrong in T-Flow since it was started, the newest first. */
  errors(): Promise<ServerErrors> {
    return this.get('/api/errors');
  }

  /** Every repository T-Flow knows, whether it is there now or not. */
  async repositories(): Promise<KnownRepository[]> {
    const { repositories } = await this.get<{ repositories: KnownRepository[] }>(
      '/api/repositories',
    );
    return repositories;
  }

  /** Puts the repository that is in this folder on the board, as `t-flow start` typed there does. */
  openRepository(directory: string): Promise<OpenedRepository> {
    return this.post('/api/repositories', { directory });
  }

  /**
   * Says that the human trusts the repository: agents may run in it from now on. `as` says that it is
   * one T-Flow knows already, come back in a new copy.
   */
  trust(as?: string): Promise<Project> {
    return this.post(this.scoped('/api/project/trust'), as === undefined ? undefined : { as });
  }

  flows(): Promise<Flows> {
    return this.get('/api/flows');
  }

  /**
   * Has Claude write a flow from a description. Nothing is saved: the answer is a draft. Claude is
   * told which repository it is asked from. `until` is aborted when whoever asked goes away.
   */
  draftFlow(described: DescribedFlow, until?: AbortSignal): Promise<FlowDraft> {
    return this.request('POST', this.scoped('/api/flows/drafts'), described, until);
  }

  /** Adds a drafted flow to the flows file. The answer is the flow as the file now has it. */
  addFlow(draft: Pick<FlowDraft, 'yaml'>): Promise<Flow> {
    return this.post('/api/flows', { yaml: draft.yaml });
  }

  /** The models an agent can run with, and the one it gets when none is named. */
  models(): Promise<Models> {
    return this.get('/api/models');
  }

  /** What T-Flow makes of a link, before any work is started from it. */
  link(url: string): Promise<LinkPreview> {
    return this.get(this.scoped(`/api/link?url=${encodeURIComponent(url)}`));
  }

  /** The work of every repository: there is one board. */
  async listWork(): Promise<Work[]> {
    const { work } = await this.get<{ work: Work[] }>('/api/work');
    return work;
  }

  addWork(input: AddWork): Promise<Work> {
    return this.post(this.scoped('/api/work'), input);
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

  /** Pauses every agent there is, and all work that waits for one. Gives the work it paused. */
  async pauseAll(): Promise<Work[]> {
    const { work } = await this.post<{ work: Work[] }>('/api/agents/pause-all');
    return work;
  }

  /** Resumes all work that is paused, whoever paused it and when. Gives the work it resumed. */
  async resumeAll(): Promise<Work[]> {
    const { work } = await this.post<{ work: Work[] }>('/api/agents/resume-all');
    return work;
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

  /** Has the agent read a queued message now, whatever it is in the middle of. */
  sendNow(
    id: string,
    message: Pick<QueuedMessage, 'id'>,
  ): Promise<{ id: string; state: 'delivered' | 'queued' }> {
    return this.post(`/api/work/${id}/messages/${message.id}/send-now`);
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
    const response = await this.fetch(attachment.url, { headers: range ? { range } : {} });
    return {
      status: response.status,
      contentType: response.headers.get('content-type'),
      contentRange: response.headers.get('content-range'),
      bytes: Buffer.from(await response.arrayBuffer()),
    };
  }

  /** Opens the stream of everything that changes. `since` asks for what was missed after an event. */
  async events(options: { since?: string } = {}): Promise<EventStream> {
    const { since } = options;
    const abort = new AbortController();
    const response = await this.fetch('/api/events', {
      headers: { accept: 'text/event-stream', ...(since ? { 'last-event-id': since } : {}) },
      signal: abort.signal,
    });
    return EventStream.over(response, abort);
  }

  /** The app itself: the page a browser gets. */
  async page(path = '/'): Promise<{ status: number; contentType: string | null; body: string }> {
    const response = await this.fetch(path);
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

  /** Any request to the server, as it is answered. Every method goes through it, with the key. */
  fetch(path: string, request: RequestInit = {}): Promise<Response> {
    const headers = new Headers(request.headers);
    const { url, cookie } = this.server;
    if (cookie) headers.set('cookie', `${cookie.name}=${cookie.value}`);
    return fetch(new URL(path, url), { ...request, headers });
  }

  /** The path of a request that is about one repository, naming the one this client asks about. */
  private scoped(path: string): string {
    if (this.repository === null) return path;
    return `${path}${path.includes('?') ? '&' : '?'}in=${encodeURIComponent(this.repository)}`;
  }

  private async sendFile<Body>(path: string, filePath: string): Promise<Body> {
    const form = new FormData();
    form.append('file', new Blob([await readFile(filePath)]), basename(filePath));
    return this.read(await this.fetch(path, { method: 'POST', body: form }));
  }

  private async request<Body>(
    method: string,
    path: string,
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<Body> {
    const response = await this.fetch(path, {
      method,
      signal,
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
        error.details,
      );
    }
    return body as Body;
  }
}
