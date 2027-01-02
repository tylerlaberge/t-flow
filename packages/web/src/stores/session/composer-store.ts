import type { Upload } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import { WentWrong } from '../errors/went-wrong';
import type { LinkStore } from '../link/link-store';
import type { WorkReading } from '../works/work-reading';

type ComposerApi = Pick<TFlowApi, 'say' | 'answer' | 'upload' | 'interrupt' | 'pause' | 'resume'>;

/**
 * The box under the transcript: a message to the agent, an answer to its question, files to go
 * with either, and the controls that stop or hold the agent. What it is called and what its
 * button says follow what the agent expects.
 */
export class ComposerStore {
  text = '';
  /** Files uploaded and waiting to go with the next message. */
  files: Upload[] = [];
  isSending = false;
  /** True while the cursor is in the box. */
  private hasCursor = false;
  /** Why the last message was refused, or the agent not stopped. */
  readonly wentWrong = new WentWrong();

  constructor(
    private readonly workId: string,
    private readonly api: ComposerApi,
    private readonly link: Pick<LinkStore, 'canAct'>,
    private readonly read: () => WorkReading | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  private get state() {
    return this.read()?.work.state ?? null;
  }

  /** True when the agent asked a question or a permission, and the box holds the answer. */
  private get answers(): boolean {
    const asking = this.read()?.asking ?? null;
    return asking === 'question' || asking === 'permission';
  }

  /** Finished work has no composer: there is no agent left to write to. */
  get isShown(): boolean {
    return this.state !== null && this.state !== 'done';
  }

  /** True while the human is in the box, whether anything is written in it yet or not. */
  get isInHand(): boolean {
    return this.isShown && this.hasCursor;
  }

  /** True while something is written that the agent was not sent. */
  get hasDraft(): boolean {
    return this.isShown && this.text.trim() !== '';
  }

  get isDisabled(): boolean {
    return !this.link.canAct;
  }

  get label(): string {
    return this.answers ? 'Answer the agent' : 'Message the agent';
  }

  get placeholder(): string {
    if (this.answers) return 'Answer in your own words.';
    switch (this.state) {
      case 'working':
        return 'Message the agent. It is working, so your message will queue.';
      case 'waiting':
        return 'Ask the agent about what it handed over.';
      case 'asking':
        return 'Reply to the agent.';
      case 'paused':
        return 'Message the agent. It is paused, so your message will wait.';
      case 'queued':
        return 'Message the agent. It reads this when it starts.';
      case 'interrupted':
      case 'failed':
      case 'done':
      case null:
        return 'Message the agent.';
      default:
        return this.state satisfies never;
    }
  }

  /** Send (the agent is idle), Queue (it is working or held) or Answer (it asked). */
  get sendLabel(): 'Send' | 'Queue' | 'Answer' {
    if (this.answers) return 'Answer';
    const queues = this.state === 'working' || this.state === 'paused' || this.state === 'queued';
    return queues ? 'Queue' : 'Send';
  }

  get canSend(): boolean {
    return !this.isDisabled && !this.isSending && this.text.trim() !== '';
  }

  /** Interrupting is offered only while the agent works. */
  get canInterrupt(): boolean {
    return this.state === 'working';
  }

  get canPause(): boolean {
    return this.state === 'working' || this.state === 'asking';
  }

  get canResume(): boolean {
    return this.state === 'paused' || this.state === 'interrupted';
  }

  write(text: string): void {
    this.text = text;
  }

  /** Told by the view as the cursor comes into the box. */
  enter(): void {
    this.hasCursor = true;
  }

  /** Told by the view as the cursor leaves the box. */
  leave(): void {
    this.hasCursor = false;
  }

  async attach(files: File[]): Promise<void> {
    for (const file of files) {
      const upload = await this.attempt(() => this.api.upload(file));
      if (upload) this.keep(upload);
    }
  }

  takeOff(upload: Upload): void {
    this.files = this.files.filter((each) => each.id !== upload.id);
  }

  /** Sends what is written: as the answer when the agent asked, as a message otherwise. */
  async send(): Promise<void> {
    if (!this.canSend) return;
    const text = this.text.trim();
    const attachments = this.files.map((file) => file.id);
    this.isSending = true;
    const sent = await this.attempt<unknown>(() =>
      this.answers && attachments.length === 0
        ? this.api.answer(this.workId, { text })
        : this.api.say(this.workId, { text, attachments }),
    );
    this.sent(sent !== null);
  }

  interrupt(): Promise<unknown> {
    return this.attempt(() => this.api.interrupt(this.workId));
  }

  pause(): Promise<unknown> {
    return this.attempt(() => this.api.pause(this.workId));
  }

  resume(): Promise<unknown> {
    return this.attempt(() => this.api.resume(this.workId));
  }

  private keep(upload: Upload): void {
    this.files = [...this.files, upload];
  }

  private sent(wentThrough: boolean): void {
    this.isSending = false;
    if (!wentThrough) return;
    this.text = '';
    this.files = [];
  }

  /** Asks the server for something, keeping its words when it says no. */
  private async attempt<Answer>(ask: () => Promise<Answer>): Promise<Answer | null> {
    this.wentWrong.clear();
    try {
      return await ask();
    } catch (error) {
      // That the link is lost is said over the whole page.
      if (error instanceof ApiRefusal) this.wentWrong.take(error);
      return null;
    }
  }
}
