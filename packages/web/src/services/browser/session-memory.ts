/** What this tab remembers across a reload, and forgets when it is closed. */
export class SessionMemory {
  recall(key: string): string | null {
    return window.sessionStorage.getItem(key);
  }

  remember(key: string, value: string): void {
    window.sessionStorage.setItem(key, value);
  }

  forget(key: string): void {
    window.sessionStorage.removeItem(key);
  }
}
