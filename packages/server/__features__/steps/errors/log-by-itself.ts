import type { ServerError, ServerErrors } from '@t-flow/testing/api/types';
import { Clock } from '../../../src/system/clock.js';
import type { IdGenerator } from '../../../src/system/id-generator.js';
import { Log } from '../../../src/system/log.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';

/** What a log that keeps its errors can do, besides what every log can. */
export interface KeepingLog {
  error(message: string, cause?: unknown, work?: string): void;
  readonly kept: ServerErrors;
  /** Tells of each error from now on. Gives back how to stop that. */
  follow(listener: (error: ServerError) => void): () => void;
}

type KeepingLogClass = new (terminal: Log, clock: Clock, ids: IdGenerator) => KeepingLog;

interface ItsModule {
  ErrorLog: KeepingLogClass;
}

const isItsModule = (module: object): module is ItsModule =>
  'ErrorLog' in module && typeof module.ErrorLog === 'function';

/** The module is not there before the log is made. Its address is put together, so that this file loads. */
async function readClass(): Promise<KeepingLogClass> {
  const address = new URL('../../../src/errors/error-log.ts', import.meta.url).href;
  const module: object = await import(/* @vite-ignore */ address);
  if (!isItsModule(module)) throw new Error(`${address} has no ErrorLog.`);
  return module.ErrorLog;
}

/** The terminal, as a list of what it was told. */
class ListedTerminal extends Log {
  readonly told: { message: string; cause: unknown }[] = [];

  error(message: string, cause?: unknown): void {
    this.told.push({ message, cause });
  }
}

/** A clock that stands still, where a step sets it. */
class SetClock extends Clock {
  time = '09:00:00';

  now(): Date {
    return new Date(`2026-12-27T${this.time}.000Z`);
  }
}

/** The log of T-Flow by itself: with a terminal that lists what it is told, and with no server. */
export class LogByItself {
  readonly terminal = new ListedTerminal();
  readonly clock = new SetClock();
  /** What somebody who listens has heard. */
  readonly heard: ServerError[] = [];
  /** How often whoever told the log went on. */
  wentOn = 0;
  private made: Promise<KeepingLog> | null = null;

  log(): Promise<KeepingLog> {
    this.made ??= readClass().then(
      (Made) => new Made(this.terminal, this.clock, new NumberedIds()),
    );
    return this.made;
  }

  async tell(message: string, cause?: unknown, work?: string): Promise<void> {
    (await this.log()).error(message, cause, work);
    this.wentOn += 1;
  }

  /** The one error it keeps. */
  async only(): Promise<ServerError> {
    const { errors } = (await this.log()).kept;
    const [error, ...others] = errors;
    if (error === undefined || others.length > 0)
      throw new Error(`The log keeps ${errors.length} errors, and not one.`);
    return error;
  }
}
