import { randomBytes, randomUUID } from 'node:crypto';

/** Makes the ids of everything T-Flow keeps. Injected, so that a test can name them. */
export abstract class IdGenerator {
  abstract next(): string;
  /** An id in the form of a UUID, for a program that takes no other: a Claude Code session. */
  abstract uuid(): string;
}

/** Ids nobody can guess, short enough to sit in an address. */
export class RandomIds extends IdGenerator {
  next(): string {
    return randomBytes(8).toString('hex');
  }

  uuid(): string {
    return randomUUID();
  }
}
