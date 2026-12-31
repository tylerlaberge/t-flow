import { makeAutoObservable } from 'mobx';
import type { AppWindow, WindowSize } from '../../services/browser/app-window';

/** From this width on the session and the tabs of a piece of work stand side by side. */
const BOTH_PANES_FROM = 960;

/** From this size on the header of a piece of work has room for the names of its steps. */
const NAMES_FROM: WindowSize = { width: 720, height: 600 };

/**
 * How much room the window has, for what the app does otherwise where there is little: more than its
 * styles alone can see to. Where these change, the limits in the styles do too: `narrow.css`.
 */
export class RoomStore {
  private size: WindowSize;
  private stop: (() => void) | null = null;

  constructor(private readonly window: Pick<AppWindow, 'size' | 'onResize'>) {
    this.size = window.size;
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = this.window.onResize(this.measure);
    this.measure();
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /** True where the page of a piece of work shows one pane at a time, and the session is one of its tabs. */
  get hasOnePane(): boolean {
    return this.size.width < BOTH_PANES_FROM;
  }

  /** True where the steps of a piece of work can be named in its timeline, if they are not too many. */
  get namesSteps(): boolean {
    return this.size.width >= NAMES_FROM.width && this.size.height >= NAMES_FROM.height;
  }

  /** True where nothing else on the page is sure to name the step in hand, so that the header does. */
  get namesStepInHand(): boolean {
    return this.size.width < NAMES_FROM.width;
  }

  private measure(): void {
    this.size = this.window.size;
  }
}
