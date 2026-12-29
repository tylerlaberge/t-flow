import { request } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import type { KnownRepository, OpenedRepository, OpenRepository, Pass } from '@t-flow/contract';
import { z } from 'zod';
import { KeyCookie } from '../access/key-cookie.js';
import { KeyFile } from '../access/key-file.js';
import type { ServerKey } from '../access/server-key.js';
import { CannotStart } from '../errors/cannot-start.js';
import type { HomeFolder } from './home-folder.js';
import { HomeLock } from './home-lock.js';
import { type NotedServer, ServerFile } from './server-file.js';

/** How long a server that runs gets to answer for itself. */
const ANSWER_WITHIN_MS = 2_000;
/** How long one gets that is only starting, or is busy, and how often it is asked. */
const COMES_UP_WITHIN_MS = 60_000;
const ASK_EVERY_MS = 100;

const Checks = z.object({ checks: z.array(z.object({ ok: z.boolean(), text: z.string() })) });
const Repository: z.ZodType<KnownRepository> = z.object({
  id: z.string(),
  name: z.string(),
  directory: z.string(),
  standing: z.enum(['ready', 'not-trusted', 'not-there']),
});
const Known = z.object({ repositories: z.array(Repository) });
const Opened: z.ZodType<OpenedRepository> = z.object({
  repository: Repository.nullable(),
  told: z.array(z.string()),
  lacks: z.array(z.string()).optional(),
});
const PassAnswer: z.ZodType<Pass> = z.object({ pass: z.string() });
const Refused = z.object({ error: z.object({ message: z.string() }) });

/** The server that runs, spoken to by a `t-flow` command as the developer, with the key. */
export class RunningServer {
  constructor(
    readonly pid: number,
    readonly url: string,
    private readonly key: ServerKey,
  ) {}

  /**
   * Opens the repository of a folder on its board. This takes as long as it takes: a board may have
   * to be moved first. When the server refuses, nothing was changed.
   */
  async open(asked: OpenRepository): Promise<OpenedRepository> {
    return Opened.parse(await this.ask('POST', '/api/repositories', asked));
  }

  /** The id of the repository whose copy at this place is on the board. `null`: it is not. */
  async idAt(gitFolder: string): Promise<string | null> {
    const at = encodeURIComponent(gitFolder);
    const { repositories } = Known.parse(await this.ask('GET', `/api/repositories?at=${at}`));
    return repositories[0]?.id ?? null;
  }

  /** What it found wrong as it started, each with how to put it right. */
  async failedChecks(repository: string | null): Promise<string[]> {
    const about = repository === null ? '' : `?in=${encodeURIComponent(repository)}`;
    const { checks } = Checks.parse(await this.ask('GET', `/api/project${about}`));
    return checks.filter((check) => !check.ok).map((check) => check.text);
  }

  /** The address that opens the app with its key, in this repository if in any. */
  addressWithKey(repository: string | null): string {
    return this.key.addressOn(this.url, repository);
  }

  /** An address that opens the app for one browser and for a short while, without the key in it. */
  async addressWithPass(repository: string | null): Promise<string> {
    const { pass } = PassAnswer.parse(await this.ask('POST', '/api/passes'));
    return addressOf(this.url, { pass, in: repository });
  }

  /** Whether it answers, and to this key. */
  async answers(): Promise<boolean> {
    try {
      await this.ask('GET', '/api/health', undefined, ANSWER_WITHIN_MS);
      return true;
    } catch {
      return false;
    }
  }

  private async ask(
    method: string,
    path: string,
    body?: unknown,
    within: number | null = null,
  ): Promise<unknown> {
    const { status, text } = await this.answerTo(method, path, body, within);
    const told: unknown = JSON.parse(text);
    if (status < 400) return told;
    const refused = Refused.safeParse(told);
    throw new CannotStart(
      refused.success ? refused.data.error.message : `T-Flow at ${this.url} refused.`,
    );
  }

  /**
   * Sends a request, and gives the answer once all of it is there. Not by `fetch`, which gives up when it
   * has heard nothing for five minutes: a large board may take longer to move.
   */
  private answerTo(
    method: string,
    path: string,
    body: unknown,
    within: number | null,
  ): Promise<{ status: number; text: string }> {
    const cookie = new KeyCookie(Number(new URL(this.url).port)).showing(this.key);
    const sent = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const typed = { 'content-type': 'application/json', 'content-length': String(sent?.length) };
    return new Promise((resolve, reject) => {
      const didNot = (error: Error) =>
        reject(new CannotStart(`T-Flow at ${this.url} did not answer: ${error.message}`));
      const asked = request(new URL(path, this.url), {
        method,
        headers: { cookie, ...(sent === null ? {} : typed) },
        agent: false,
        ...(within === null ? {} : { signal: AbortSignal.timeout(within) }),
      });
      asked.once('error', didNot).once('response', (response) => {
        const chunks: Buffer[] = [];
        response
          .on('data', (chunk: Buffer) => chunks.push(chunk))
          .once('error', didNot)
          .once('end', () =>
            resolve({ status: response.statusCode ?? 0, text: Buffer.concat(chunks).toString() }),
          );
      });
      asked.end(sent);
    });
  }
}

/** One that has the lock and does not answer: it is starting, or is too busy. */
export interface SilentServer {
  /** `null`: it has not noted who it is yet. */
  noted: NotedServer | null;
}

/** Finds the one server of a home folder. */
export class ServerFinder {
  private readonly note: ServerFile;

  constructor(private readonly home: HomeFolder) {
    this.note = new ServerFile(home.serverFile);
  }

  /**
   * The server that runs now. Whether one does is told by its lock alone, which ends with it. Nobody
   * is asked by what a note says that a server left behind: another program may listen there by now,
   * and would be shown the key. `null`: none runs.
   */
  async find(): Promise<RunningServer | SilentServer | null> {
    if (!HomeLock.isTaken(this.home.lockFile)) return null;
    const noted = await this.note.read();
    const key = await new KeyFile(this.home.keyFile).read();
    if (noted === null || key === null) return { noted };
    const server = new RunningServer(noted.pid, noted.url, key);
    return (await server.answers()) ? server : { noted };
  }

  /** The same, once it answers: two commands at the same moment make one server, and it takes time to start. */
  async findAnswering(): Promise<RunningServer | null> {
    const until = Date.now() + COMES_UP_WITHIN_MS;
    for (;;) {
      const found = await this.find();
      if (found === null || found instanceof RunningServer) return found;
      if (Date.now() > until) {
        const who = found.noted === null ? '' : ` Its process is ${found.noted.pid}.`;
        throw new CannotStart(
          `Another T-Flow runs on ${this.home.name} already, and does not answer.${who} End it, then start T-Flow again.`,
        );
      }
      await sleep(ASK_EVERY_MS);
    }
  }
}

/** An address of the app, with what it is to know as it opens. */
export function addressOf(url: string, given: Record<string, string | null>): string {
  const address = new URL(url);
  for (const [name, value] of Object.entries(given)) {
    if (value !== null) address.searchParams.set(name, value);
  }
  return address.href;
}
