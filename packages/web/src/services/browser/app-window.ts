/** How much room the app has, in the pixels that its styles are written in. */
export interface WindowSize {
  width: number;
  height: number;
}

/** The window that the app is shown in. The human may give it any size, at any time. */
export class AppWindow {
  get size(): WindowSize {
    return { width: window.innerWidth, height: window.innerHeight };
  }

  /** Hears each new size, before the browser draws the page in it. */
  onResize(listener: () => void): () => void {
    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
  }
}
