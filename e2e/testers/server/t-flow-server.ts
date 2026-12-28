import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { ApiClient } from '../api/api-client.js';
import type { TempProject } from '../project/temp-project.js';

/** The command a developer runs: `t-flow start`, `t-flow status`, `t-flow stop`. */
const cliEntry = fileURLToPath(new URL('../../../packages/server/bin/t-flow.js', import.meta.url));

/** What `start` prints once it serves: where, and the address that opens the app, key and all. */
const LISTENING = /listening at (http:\/\/\S+)\n.*(http:\/\/\S+\?key=\S+)\n/;
const START_TIMEOUT_MS = 15_000;
const STOP_TIMEOUT_MS = 5_000;

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/** Runs the `t-flow` command in a project and waits for it to end. */
export class TFlowCli {
  constructor(private readonly project: TempProject) {}

  run(...args: string[]): Promise<CommandResult> {
    return this.execute(process.execPath, [cliEntry, ...args]);
  }

  /** Types a line in a shell, as a developer does who was told what to type. */
  type(line: string): Promise<CommandResult> {
    return this.execute('/bin/sh', ['-c', line]);
  }

  private execute(program: string, args: string[]): Promise<CommandResult> {
    return new Promise((resolve) => {
      execFile(
        program,
        args,
        { cwd: this.project.directory, env: this.project.environment, timeout: START_TIMEOUT_MS },
        (error, stdout, stderr) => {
          const exitCode = error ? (typeof error.code === 'number' ? error.code : 1) : 0;
          resolve({ exitCode, stdout, stderr });
        },
      );
    });
  }
}

export interface Cookie {
  name: string;
  value: string;
}

export interface StartOptions {
  /** Whether `--allow-bypass` is typed at each start: the developer's own word for `bypass`. */
  allowBypass: boolean;
  /** Whether it opens the browser, as it does unless `--no-open` is typed. */
  opensBrowser: boolean;
  /** Whether the developer trusts the repository as soon as it has started, as the app asks. */
  trusts: boolean;
}

/** How a test's server is started unless the test says otherwise. */
const AS_USUAL: StartOptions = { allowBypass: false, opensBrowser: false, trusts: true };

/**
 * The T-Flow server of one test, started as a developer starts it: `t-flow start` in the
 * repository. A test can stop it cleanly, or kill it as a crash or a power cut would.
 */
export class TFlowServer {
  private process: ChildProcess | undefined;
  private address: string | undefined;
  private addressWithKey: string | undefined;
  private log = '';

  private readonly options: StartOptions;

  constructor(
    private readonly project: TempProject,
    options: Partial<StartOptions> = {},
  ) {
    this.options = { ...AS_USUAL, ...options };
  }

  /** `http://localhost:<port>`: the app and its API. */
  get url(): string {
    if (!this.address) throw new Error('The T-Flow server has not started.');
    return this.address;
  }

  /** The address that opens the app with its key: `http://localhost:<port>/?key=<key>`. */
  get urlWithKey(): string {
    if (!this.addressWithKey) throw new Error('The T-Flow server has not started.');
    return this.addressWithKey;
  }

  /** The key every request to the API needs. */
  get key(): string {
    return new URL(this.urlWithKey).searchParams.get('key') ?? '';
  }

  /** The cookie a browser keeps the key in, and by which every caller shows it. */
  get cookie(): Cookie {
    return { name: `t-flow-key-${new URL(this.url).port}`, value: this.key };
  }

  /** Everything the server has printed. */
  get output(): string {
    return this.log;
  }

  get running(): boolean {
    return this.process !== undefined && !hasEnded(this.process);
  }

  /** Starts on any free port the first time, and on the same one after that, as a developer's would. */
  async start(): Promise<void> {
    const port = this.address ? new URL(this.address).port : '0';
    const typed = ['start', '--port', port];
    if (!this.options.opensBrowser) typed.push('--no-open');
    if (this.options.allowBypass) typed.push('--allow-bypass');
    const child = spawn(process.execPath, [cliEntry, ...typed], {
      cwd: this.project.directory,
      env: this.project.environment,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    this.process = child;
    [this.address, this.addressWithKey] = await this.waitUntilListening(child);
    if (this.options.trusts) await new ApiClient(this).trust();
  }

  /** A clean stop: the server is asked to end, and ends. */
  async stop(): Promise<void> {
    await this.end('SIGTERM');
  }

  /** A crash or a power cut: the server gets no chance to save anything. */
  async kill(): Promise<void> {
    await this.end('SIGKILL');
  }

  async restart(): Promise<void> {
    await this.stop();
    await this.start();
  }

  async crashAndRestart(): Promise<void> {
    await this.kill();
    await this.start();
  }

  /** The end of a test: a clean stop, so that agents end with their server, then a kill if it lingers. */
  async shutDown(): Promise<void> {
    const child = this.process;
    if (!child || hasEnded(child)) return;
    child.kill('SIGTERM');
    const lingering = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS);
    await once(child, 'exit');
    clearTimeout(lingering);
  }

  private async end(signal: NodeJS.Signals): Promise<void> {
    const child = this.process;
    if (!child || hasEnded(child)) return;
    child.kill(signal);
    await once(child, 'exit');
  }

  private waitUntilListening(child: ChildProcess): Promise<[url: string, withKey: string]> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error(`T-Flow did not start in ${START_TIMEOUT_MS} ms.\n${this.log}`));
      }, START_TIMEOUT_MS);
      let printed = '';
      const read = (chunk: Buffer) => {
        this.log += chunk.toString();
        printed += chunk.toString();
        const match = LISTENING.exec(printed);
        if (!match?.[1] || !match[2]) return;
        clearTimeout(timer);
        resolve([match[1], match[2]]);
      };
      child.stdout?.on('data', read);
      child.stderr?.on('data', read);
      child.once('exit', (code, signal) => {
        clearTimeout(timer);
        reject(
          new Error(
            `T-Flow stopped with ${signal ?? `code ${code}`} before it was listening.\n${this.log}`,
          ),
        );
      });
    });
  }
}

/** A child that ended by a signal has no exit code: both say it is over. */
function hasEnded(child: ChildProcess): boolean {
  return child.exitCode !== null || child.signalCode !== null;
}
