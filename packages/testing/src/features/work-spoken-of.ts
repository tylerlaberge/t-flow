import type { Work } from '../api/types.js';

/** The work a scenario speaks of: by its title, or as "the work", which is what it spoke of last. */
export class WorkSpokenOf {
  private readonly ids = new Map<string, string>();
  private last: string | null = null;

  add({ id, title }: Pick<Work, 'id' | 'title'>): void {
    this.ids.set(title, id);
    this.last = id;
  }

  /** The id of "the work". */
  get id(): string {
    if (this.last === null) throw new Error('No step before this one speaks of any work.');
    return this.last;
  }

  /** The id of the work with this title. */
  called(title: string): string {
    const id = this.ids.get(title);
    if (id === undefined) throw new Error(`No step before this one speaks of the work "${title}".`);
    return id;
  }
}
