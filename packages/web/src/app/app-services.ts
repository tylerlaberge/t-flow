import { Http } from '../services/api/http';
import { TFlowApi } from '../services/api/t-flow-api';
import { AddressBar } from '../services/browser/address-bar';
import { AppWindow } from '../services/browser/app-window';
import { BrowserTab } from '../services/browser/browser-tab';
import { Clipboard } from '../services/browser/clipboard';
import { Keyboard } from '../services/browser/keyboard';
import { Notifier } from '../services/browser/notifier';
import { SessionMemory } from '../services/browser/session-memory';
import { EventStream } from '../services/events/event-stream';
import { Clock } from '../services/time/clock';

/** Everything outside the app that it reaches, each behind one service, built once. */
export class AppServices {
  readonly api = new TFlowApi(new Http());
  readonly events = new EventStream();
  readonly address = new AddressBar();
  readonly window = new AppWindow();
  readonly tab = new BrowserTab();
  readonly notifier = new Notifier();
  readonly clipboard = new Clipboard();
  readonly memory = new SessionMemory();
  readonly keyboard = new Keyboard();
  readonly clock = new Clock();
}
