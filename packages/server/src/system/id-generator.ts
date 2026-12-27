import { randomBytes } from 'node:crypto';

/** Makes the ids of everything T-Flow keeps. Injected, so that a test can name them. */
export abstract class IdGenerator {
  abstract next(): string;
}

/** Ids nobody can guess, short enough to sit in an address. */
export class RandomIds extends IdGenerator {
  next(): string {
    return randomBytes(8).toString('hex');
  }
}
