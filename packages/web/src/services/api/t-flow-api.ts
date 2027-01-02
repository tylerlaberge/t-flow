import type {
  AddFlow,
  AddWork,
  Answer,
  Attachment,
  DescribeFlow,
  Flow,
  FlowDraft,
  Flows,
  Handoff,
  History,
  KnownRepository,
  LinkPreview,
  MessageReceipt,
  Models,
  OpenedRepository,
  OpenRepository,
  Project,
  SendMessage,
  ServerErrors,
  Session,
  TrustAnswer,
  Upload,
  Work,
} from '@t-flow/contract';
import type { Http } from './http';

/** The address of a request that names a repository: `/api/project?in=switchyard`. */
function about(repository: string | null, path: string): string {
  if (repository === null) return path;
  return `${path}${path.includes('?') ? '&' : '?'}in=${encodeURIComponent(repository)}`;
}

/** T-Flow's HTTP API, one method per operation. A refusal is thrown as an `ApiRefusal`. */
export class TFlowApi {
  constructor(private readonly http: Http) {}

  /** Says each time the server refuses this browser because it does not have the key. */
  whenNoKey(told: () => void): void {
    this.http.whenNoKey(told);
  }

  /** Asks the server for a sign of life. */
  health(): Promise<void> {
    return this.http.get('/api/health');
  }

  /** What went wrong in T-Flow since it was started, the newest first. */
  errors(): Promise<ServerErrors> {
    return this.http.get('/api/errors');
  }

  // The repositories, and the flows. `repository` is the id of the one that is asked about: `null` is
  // for the only one there is, or for none in particular.

  /** Every repository on the board, whether it is there now or not. */
  async repositories(): Promise<KnownRepository[]> {
    const { repositories } = await this.http.get<{ repositories: KnownRepository[] }>(
      '/api/repositories',
    );
    return repositories;
  }

  project(repository: string | null): Promise<Project> {
    return this.http.get(about(repository, '/api/project'));
  }

  /** Puts the repository on the board that is in this folder. Nothing runs there until it is trusted. */
  openRepository(directory: string): Promise<OpenedRepository> {
    const asked: OpenRepository = { directory };
    return this.http.post('/api/repositories', asked);
  }

  /**
   * Trusts the repository, so that agents may run in it. `as` says that it is this one of the board, come
   * back in a new copy.
   */
  trust(repository: string | null, as: string | null = null): Promise<Project> {
    const answer: TrustAnswer | undefined = as === null ? undefined : { as };
    return this.http.post(about(repository, '/api/project/trust'), answer);
  }

  flows(): Promise<Flows> {
    return this.http.get('/api/flows');
  }

  /** Has Claude write a flow from a description, which is saved nowhere. `until` ends the wait. */
  draftFlow(described: DescribeFlow, until: AbortSignal): Promise<FlowDraft> {
    return this.http.post('/api/flows/drafts', described, until);
  }

  /** Puts a drafted flow in the flows file. */
  addFlow(flow: AddFlow): Promise<Flow> {
    return this.http.post('/api/flows', flow);
  }

  /** The models an agent can run with, and the one it gets when none is picked. */
  models(repository: string | null): Promise<Models> {
    return this.http.get(about(repository, '/api/models'));
  }

  /** What the server makes of a link, before any work is started from it. */
  link(url: string, repository: string | null): Promise<LinkPreview> {
    return this.http.get(about(repository, `/api/link?url=${encodeURIComponent(url)}`));
  }

  // Work

  async listWork(): Promise<Work[]> {
    const { work } = await this.http.get<{ work: Work[] }>('/api/work');
    return work;
  }

  addWork(input: AddWork, repository: string | null): Promise<Work> {
    return this.http.post(about(repository, '/api/work'), input);
  }

  /** Stops the work's agent and discards the work, its worktree and its branch. */
  removeWork(id: string): Promise<void> {
    return this.http.delete(`/api/work/${id}`);
  }

  /** Approves the open gate, or marks a step of the human's own as done. */
  approve(id: string, note?: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/approve`, { note });
  }

  requestChanges(id: string, note: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/request-changes`, { note });
  }

  pause(id: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/pause`);
  }

  resume(id: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/resume`);
  }

  /** Pauses every agent, and the work that waits for one. */
  pauseAll(): Promise<void> {
    return this.http.post('/api/agents/pause-all');
  }

  /** Resumes everything that is paused. */
  resumeAll(): Promise<void> {
    return this.http.post('/api/agents/resume-all');
  }

  interrupt(id: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/interrupt`);
  }

  retry(id: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/retry`);
  }

  /** Starts queued work at once, over the limit. */
  startNow(id: string): Promise<Work> {
    return this.http.post(`/api/work/${id}/start-now`);
  }

  // The agent's session

  session(id: string): Promise<Session> {
    return this.http.get(`/api/work/${id}/session`);
  }

  /** Sends the agent a message. The receipt says whether it was read at once or is queued. */
  say(id: string, message: SendMessage): Promise<MessageReceipt> {
    return this.http.post(`/api/work/${id}/messages`, message);
  }

  takeBack(id: string, messageId: string): Promise<void> {
    return this.http.delete(`/api/work/${id}/messages/${messageId}`);
  }

  /** Has the agent read every queued message now, this one with them. The command that it runs is stopped. */
  sendNow(id: string, messageId: string): Promise<MessageReceipt> {
    return this.http.post(`/api/work/${id}/messages/${messageId}/send-now`);
  }

  answer(id: string, answer: Answer): Promise<Work> {
    return this.http.post(`/api/work/${id}/answer`, answer);
  }

  // What a piece of work leaves behind

  async handoffs(id: string): Promise<Handoff[]> {
    const { handoffs } = await this.http.get<{ handoffs: Handoff[] }>(`/api/work/${id}/handoffs`);
    return handoffs;
  }

  history(id: string): Promise<History> {
    return this.http.get(`/api/work/${id}/history`);
  }

  async attachments(id: string): Promise<Attachment[]> {
    const { attachments } = await this.http.get<{ attachments: Attachment[] }>(
      `/api/work/${id}/attachments`,
    );
    return attachments;
  }

  /** Adds a file to a piece of work, as the human. */
  attach(id: string, file: File): Promise<Attachment> {
    return this.http.sendFile(`/api/work/${id}/attachments`, file);
  }

  /** Uploads a file ahead of the work or the message it will go with. */
  upload(file: File): Promise<Upload> {
    return this.http.sendFile('/api/uploads', file);
  }

  /** The bytes of an attachment, read as text. */
  attachmentText(attachment: Pick<Attachment, 'url'>): Promise<string> {
    return this.http.text(attachment.url);
  }
}
