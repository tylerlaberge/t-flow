import type { z } from 'zod';

/**
 * The problems zod found in some input, each on a line that names where it is:
 * `flows.broken.stages[0].steps: a stage needs at least one step`.
 */
export class ZodIssues {
  constructor(private readonly error: z.ZodError) {}

  get lines(): string[] {
    return this.error.issues.map((issue) => {
      const where = this.pathOf(issue.path);
      return where ? `${where}: ${issue.message}` : issue.message;
    });
  }

  private pathOf(path: readonly PropertyKey[]): string {
    return path.reduce<string>((where, key) => {
      if (typeof key === 'number') return `${where}[${key}]`;
      return where ? `${where}.${String(key)}` : String(key);
    }, '');
  }
}
