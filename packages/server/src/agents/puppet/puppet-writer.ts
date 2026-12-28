import { z } from 'zod';
import { Refusal } from '../../errors/refusal.js';

/** What a test has the writer answer: a text, or a failure to write one. */
export const PuppetAnswerSchema = z.union([
  z.strictObject({ text: z.string() }),
  z.strictObject({ failure: z.string().trim().min(1) }),
]);

export type PuppetAnswer = z.output<typeof PuppetAnswerSchema>;

/** A request that waits for its answer. */
interface Waiting {
  settle: (answer: PuppetAnswer) => void;
}

/**
 * Writes texts in place of Claude, for the tests: every request waits until a test says what is
 * written, unless the test said so before it was asked.
 */
export class PuppetWriter {
  /** Every request there was, oldest first. */
  readonly asked: string[] = [];
  private readonly answers: PuppetAnswer[] = [];
  private readonly requests: Waiting[] = [];

  /** How many requests wait for their answer now. */
  get waiting(): number {
    return this.requests.length;
  }

  write(request: string, until: AbortSignal): Promise<string> {
    this.asked.push(request);
    if (until.aborted) return Promise.reject(this.nobodyWaits());
    return new Promise((resolve, reject) => {
      const leave = () => {
        this.requests.splice(this.requests.indexOf(waiting), 1);
        reject(this.nobodyWaits());
      };
      const waiting: Waiting = {
        settle: (answer) => {
          until.removeEventListener('abort', leave);
          if ('text' in answer) resolve(answer.text);
          else reject(new Refusal('claude_unavailable', answer.failure));
        },
      };
      const ready = this.answers.shift();
      if (ready) return waiting.settle(ready);
      this.requests.push(waiting);
      until.addEventListener('abort', leave, { once: true });
    });
  }

  /** Answers the request that has waited longest, or else the next one. */
  answer(answer: PuppetAnswer): void {
    const waiting = this.requests.shift();
    if (waiting) waiting.settle(answer);
    else this.answers.push(answer);
  }

  private nobodyWaits(): Refusal {
    return new Refusal('claude_unavailable', 'Nobody waits for the answer any more.');
  }
}
