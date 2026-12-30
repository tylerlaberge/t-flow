import type { Marker, Question } from '@t-flow/contract';
import type { Todo, ToolCallFinished, ToolCallStarted } from '../../src/agents/agent-runtime.js';
import { type MessageRead, Transcript } from '../../src/session/transcript.js';

/** A transcript kept in memory, each line as a few words a test can read. */
export class RecordingTranscript extends Transcript {
  readonly lines: string[] = [];
  private readonly running = new Map<string, { line: string; isOwn: boolean }>();

  /** The words of every line of this kind: `told` for instructions, `marker` for markers. */
  of(kind: string): string[] {
    return this.lines
      .filter((line) => line.startsWith(`${kind}: `))
      .map((line) => line.slice(kind.length + 2));
  }

  marker(marker: Marker, note: string | null = null): void {
    this.lines.push(note === null ? `marker: ${marker}` : `marker: ${marker} (${note})`);
  }

  instruction(text: string): void {
    this.lines.push(`told: ${text}`);
  }

  message(message: MessageRead): void {
    this.lines.push(`message: ${message.text}`);
  }

  text(text: string): void {
    this.lines.push(`said: ${text}`);
  }

  thinking(seconds: number): void {
    this.lines.push(`thought: ${seconds}s`);
  }

  todos(items: Todo[]): void {
    this.lines.push(`todos: ${items.length}`);
  }

  toolStarted(call: ToolCallStarted): void {
    this.running.set(call.call, {
      line: `${call.tool} ${call.title}`,
      isOwn: call.parent === null,
    });
    this.lines.push(`tool: ${call.tool} ${call.title}`);
  }

  toolFinished(call: ToolCallFinished): void {
    this.running.delete(call.call);
  }

  toolCutOff(call: string): void {
    this.running.delete(call);
  }

  handoff(_id: string, title: string): void {
    this.lines.push(`handoff: ${title}`);
  }

  question(question: Question): string {
    this.lines.push(`asked: ${question.question}`);
    return `entry-of-${question.id}`;
  }

  answered(_entry: string, answer: string): void {
    this.lines.push(`answered: ${answer}`);
  }

  interruptRunningTools(): void {
    this.running.clear();
  }

  interruptOwnTools(): void {
    for (const [call, { isOwn }] of this.running) if (isOwn) this.running.delete(call);
  }

  runningTool(): string | null {
    return [...this.running.values()].findLast(({ isOwn }) => isOwn)?.line ?? null;
  }
}
