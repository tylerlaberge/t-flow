/** The browser's address: where the app is, and moving there without loading a new page. */
export class AddressBar {
  /** The path and its query, as in `/work/w1?tab=history`. */
  read(): string {
    return `${window.location.pathname}${window.location.search}`;
  }

  /** The server's host and port, as the address shows them. */
  get host(): string {
    return window.location.host;
  }

  /** Goes to an address, leaving the one before it in the history. */
  push(address: string): void {
    window.history.pushState(null, '', address);
  }

  /** Changes the address in place, as when a tab is picked. */
  replace(address: string): void {
    window.history.replaceState(null, '', address);
  }

  /** Hears the human going back or forward. */
  onChange(listener: () => void): () => void {
    window.addEventListener('popstate', listener);
    return () => window.removeEventListener('popstate', listener);
  }
}
