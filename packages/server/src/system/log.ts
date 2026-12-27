/** Where the server says what went wrong, when nobody asked: a follow-up that failed, an error nobody caught. */
export abstract class Log {
  abstract error(message: string, cause?: unknown): void;
}

/** Writes to the terminal the server was started in. */
export class StderrLog extends Log {
  error(message: string, cause?: unknown): void {
    const why = cause instanceof Error ? (cause.stack ?? cause.message) : cause;
    process.stderr.write(why === undefined ? `${message}\n` : `${message}\n${String(why)}\n`);
  }
}
