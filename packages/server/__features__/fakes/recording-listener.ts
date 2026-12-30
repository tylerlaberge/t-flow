import type { Attachment, ContextUsage, Usage } from '@t-flow/contract';
import {
  AgentListener,
  type AttachmentDraft,
  type HandoffDraft,
  type Instruction,
  type KeptQuestion,
  type QuestionDraft,
  type ReachedLimit,
  type Todo,
  type ToolCallFinished,
  type ToolCallStarted,
} from '../../src/agents/agent-runtime.js';

/** A listener that keeps what an agent reports, for a test to read, and takes every report in. */
export class RecordingListener extends AgentListener {
  readonly heard: string[] = [];
  /** The questions asked, as T-Flow would keep them. */
  readonly questions: KeptQuestion[] = [];
  readonly usage: Usage[] = [];
  // The same reports as in `heard`, whole, and those that are not in it.
  readonly started: ToolCallStarted[] = [];
  readonly finished: ToolCallFinished[] = [];
  /** The calls that can get no result any more. */
  readonly cutOff: string[] = [];
  readonly todoLists: Todo[][] = [];
  readonly thoughts: { seconds: number; text: string | null }[] = [];
  readonly limits: ReachedLimit[] = [];

  async said(text: string): Promise<void> {
    this.heard.push(`said: ${text}`);
  }

  async thought(seconds: number, text: string | null): Promise<void> {
    this.thoughts.push({ seconds, text });
    this.heard.push(`thought: ${seconds}s`);
  }

  async toolStarted(call: ToolCallStarted): Promise<void> {
    this.started.push(call);
    this.heard.push(`tool: ${call.tool} ${call.title}`);
  }

  async toolFinished(call: ToolCallFinished): Promise<void> {
    this.finished.push(call);
  }

  async toolCutOff(call: string): Promise<void> {
    this.cutOff.push(call);
  }

  async planned(todos: Todo[]): Promise<void> {
    this.todoLists.push(todos);
  }

  async runsWith(model: string): Promise<void> {
    this.heard.push(`runs with: ${model}`);
  }

  async handedOver(handoff: HandoffDraft): Promise<void> {
    this.heard.push(`handoff: ${handoff.title}`);
  }

  async named(title: string): Promise<void> {
    this.heard.push(`named: ${title}`);
  }

  async attached(file: AttachmentDraft): Promise<Attachment> {
    this.heard.push(`attached: ${file.path}`);
    return {
      id: 'attachment-1',
      name: file.path,
      mediaType: 'text/plain',
      size: 0,
      by: 'agent',
      stage: null,
      cycle: 1,
      caption: file.caption,
      url: '/api/attachments/attachment-1',
    };
  }

  async asked(draft: QuestionDraft): Promise<KeptQuestion> {
    const question = { id: `question-${this.questions.length + 1}`, ...draft };
    this.questions.push(question);
    return question;
  }

  async wentOn(): Promise<void> {
    this.heard.push('went on');
  }

  async stopped(): Promise<void> {
    this.heard.push('stopped');
  }

  async reachedLimit(limit: ReachedLimit): Promise<void> {
    this.limits.push(limit);
    this.heard.push(`reached the ${limit.which} limit until ${limit.resetsAt}`);
  }

  async failed(message: string, untold?: Instruction): Promise<void> {
    this.heard.push(`failed: ${message}${untold ? `, untold: ${untold.text}` : ''}`);
  }

  async couldNotHear(untold: Instruction): Promise<void> {
    this.heard.push(`could not hear: ${untold.text}`);
  }

  async used(usage: Usage): Promise<void> {
    this.usage.push(usage);
  }

  async fillsContext(context: ContextUsage): Promise<void> {
    this.heard.push(`context: ${context.tokens} of ${context.window}`);
  }

  async noted(): Promise<void> {}

  async startedOver(told: string): Promise<void> {
    this.heard.push(`started over: ${told}`);
  }
}
