import { ApiRefusal } from '../api/api-client.js';

/**
 * What became of the last thing that a scenario asked of T-Flow. A refusal is kept for the step that says
 * what it must be. One that no step asks about fails the scenario, which did not expect it.
 */
export class LastRequest {
  private answered: { answer: unknown } | null = null;
  private refused: ApiRefusal | null = null;
  private isUnexpected = false;

  async send(request: Promise<unknown>): Promise<void> {
    this.endsAsExpected();
    this.answered = null;
    this.refused = null;
    try {
      this.answered = { answer: await request };
    } catch (error) {
      if (!(error instanceof ApiRefusal)) throw error;
      this.refused = error;
      this.isUnexpected = true;
    }
  }

  get answer(): unknown {
    if (this.answered === null)
      throw new Error('No request was answered.', { cause: this.refused });
    return this.answered.answer;
  }

  get refusal(): ApiRefusal {
    if (this.refused === null) throw new Error('No request was refused.');
    this.isUnexpected = false;
    return this.refused;
  }

  /** Throws the refusal that no step has asked about, if there is one. */
  endsAsExpected(): void {
    if (this.isUnexpected) throw this.refused;
  }
}
