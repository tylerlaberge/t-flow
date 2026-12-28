/** The system's clipboard. */
export class Clipboard {
  copy(text: string): Promise<void> {
    return navigator.clipboard.writeText(text);
  }
}
