import type { ServerEvent } from '@t-flow/contract';
import { AppServices } from '../../src/app/app-services';
import { Http } from '../../src/services/api/http';
import { TFlowApi } from '../../src/services/api/t-flow-api';
import { AddressBar } from '../../src/services/browser/address-bar';
import { AppWindow, type WindowSize } from '../../src/services/browser/app-window';
import { BrowserTab } from '../../src/services/browser/browser-tab';
import { Clipboard } from '../../src/services/browser/clipboard';
import { Keyboard, type KeyPress } from '../../src/services/browser/keyboard';
import { Notifier } from '../../src/services/browser/notifier';
import { SessionMemory } from '../../src/services/browser/session-memory';
import { EventStream, type StreamReader } from '../../src/services/events/event-stream';
import { Clock } from '../../src/services/time/clock';
import { NOON } from './works';

/** What a fake server answers with: a GET by its path, a POST by `POST ` and its path. */
export type Answers = Record<string, unknown>;

/** A server that answers from a table, and remembers what was sent to it. */
export class FakeHttp extends Http {
  readonly sent: { path: string; body: unknown }[] = [];
  /** Every path that was read, in order. */
  readonly read: string[] = [];

  constructor(private readonly answers: Answers) {
    super();
  }

  /** From now on the server answers something else there. */
  nowAnswers(path: string, answer: unknown): void {
    this.answers[path] = answer;
  }

  override async get<Body>(path: string): Promise<Body> {
    if (!(path in this.answers)) throw new Error(`The fake server has no answer for ${path}.`);
    this.read.push(path);
    // A fake of the server's own words: the tests give each path what the contract says.
    return this.answers[path] as Body;
  }

  override async post<Body>(path: string, body?: unknown): Promise<Body> {
    this.sent.push({ path, body });
    return this.answers[`POST ${path}`] as Body;
  }
}

/** A stream the test opens and writes to by hand. */
export class FakeStream extends EventStream {
  private reader: StreamReader | null = null;

  override open(reader: StreamReader): void {
    this.reader = reader;
    reader.opened();
  }

  override close(): void {
    this.reader = null;
  }

  say(event: ServerEvent): void {
    this.reader?.heard(event);
  }

  drop(): void {
    this.reader?.dropped();
  }
}

export class FakeAddressBar extends AddressBar {
  constructor(private address = '/') {
    super();
  }

  override read(): string {
    return this.address;
  }

  override get host(): string {
    return 'localhost:4317';
  }

  override push(address: string): void {
    this.address = address;
  }

  override replace(address: string): void {
    this.address = address;
  }

  override onChange(): () => void {
    return () => undefined;
  }
}

/** A window as wide as the one the app was drawn for, which nobody resizes. */
class FakeWindow extends AppWindow {
  override get size(): WindowSize {
    return { width: 1440, height: 900 };
  }

  override onResize(): () => void {
    return () => undefined;
  }
}

export class FakeTab extends BrowserTab {
  title = '';
  icon = '';
  looking = true;

  override setTitle(title: string): void {
    this.title = title;
  }

  override setIcon(address: string): void {
    this.icon = address;
  }

  override get inView(): boolean {
    return this.looking;
  }

  override bringToFront(): void {}

  override markStale(): void {}
}

export class FakeNotifier extends Notifier {
  readonly raised: { title: string; body: string }[] = [];

  override get allowed(): boolean {
    return true;
  }

  override get undecided(): boolean {
    return false;
  }

  override raise(title: string, body: string): void {
    this.raised.push({ title, body });
  }
}

class FakeMemory extends SessionMemory {
  private readonly kept = new Map<string, string>();

  override recall(key: string): string | null {
    return this.kept.get(key) ?? null;
  }

  override remember(key: string, value: string): void {
    this.kept.set(key, value);
  }
}

export class FakeKeyboard extends Keyboard {
  private listener: ((press: KeyPress) => boolean) | null = null;

  override onPress(listener: (press: KeyPress) => boolean): () => void {
    this.listener = listener;
    return () => undefined;
  }

  /** Presses a key with the focus on the page, not in a box. */
  press(key: string): boolean {
    return this.listener?.({ key, withCommand: false, typing: false }) ?? false;
  }
}

/** A clock that stands at noon and never ticks. */
class StillClock extends Clock {
  override now(): number {
    return NOON;
  }

  override every(): () => void {
    return () => undefined;
  }

  override after(): () => void {
    return () => undefined;
  }
}

class FakeClipboard extends Clipboard {
  override async copy(): Promise<void> {}
}

/** The app's services with nothing outside the app behind them. */
export class FakeServices extends AppServices {
  readonly http: FakeHttp;
  override readonly api: TFlowApi;
  override readonly events = new FakeStream();
  override readonly address: FakeAddressBar;
  override readonly window = new FakeWindow();
  override readonly tab = new FakeTab();
  override readonly notifier = new FakeNotifier();
  override readonly clipboard = new FakeClipboard();
  override readonly memory = new FakeMemory();
  override readonly keyboard = new FakeKeyboard();
  override readonly clock: Clock = new StillClock();

  constructor(answers: Answers, address = '/') {
    super();
    this.http = new FakeHttp(answers);
    this.api = new TFlowApi(this.http);
    this.address = new FakeAddressBar(address);
  }
}
