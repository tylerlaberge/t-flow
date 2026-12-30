import { IdGenerator } from '../../src/system/id-generator.js';

/** Ids that count up, so that a test can name them: `id-1`, `id-2`. */
export class NumberedIds extends IdGenerator {
  private count = 0;

  next(): string {
    this.count += 1;
    return `id-${this.count}`;
  }

  uuid(): string {
    this.count += 1;
    return `00000000-0000-4000-8000-${String(this.count).padStart(12, '0')}`;
  }
}
