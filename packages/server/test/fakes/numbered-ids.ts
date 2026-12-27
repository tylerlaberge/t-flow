import { IdGenerator } from '../../src/system/id-generator.js';

/** Ids that count up, so that a test can name them: `id-1`, `id-2`. */
export class NumberedIds extends IdGenerator {
  private count = 0;

  next(): string {
    this.count += 1;
    return `id-${this.count}`;
  }
}
