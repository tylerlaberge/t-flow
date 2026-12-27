/** The browser tab the app lives in: its title, its icon, and whether anyone is looking at it. */
export class BrowserTab {
  setTitle(title: string): void {
    document.title = title;
  }

  setIcon(address: string): void {
    const icon = document.querySelector('link[rel="icon"]');
    if (icon instanceof HTMLLinkElement && icon.getAttribute('href') !== address) {
      icon.href = address;
    }
  }

  /** True while the page is the one in front, in the window that has the focus. */
  get inView(): boolean {
    return document.visibilityState === 'visible' && document.hasFocus();
  }

  bringToFront(): void {
    window.focus();
  }

  /** Marks the page as showing a picture that may be out of date, which drains its color. */
  markStale(stale: boolean): void {
    document.body.dataset.state = stale ? 'offline' : 'default';
  }
}
