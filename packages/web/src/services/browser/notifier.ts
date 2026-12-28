/** The browser's notifications: the ones the system shows outside the page. */
export class Notifier {
  private get supported(): boolean {
    return typeof Notification !== 'undefined';
  }

  get allowed(): boolean {
    return this.supported && Notification.permission === 'granted';
  }

  /** True when the human has neither allowed nor refused notifications yet. */
  get undecided(): boolean {
    return this.supported && Notification.permission === 'default';
  }

  /** Asks to be allowed. A browser only shows the question after a click or a key. */
  async ask(): Promise<void> {
    if (this.undecided) await Notification.requestPermission();
  }

  raise(title: string, body: string, onOpen: () => void): void {
    if (!this.allowed) return;
    const notification = new Notification(title, { body });
    notification.onclick = () => {
      onOpen();
      notification.close();
    };
  }
}
