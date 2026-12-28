/** Words made safe for an id or a branch name: lower case, joined by hyphens. */
export class Slug {
  readonly text: string;

  constructor(words: string) {
    this.text = words
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /** The slug in at most this many characters, ending on a whole word when it can. */
  cut(mostCharacters: number): string {
    if (this.text.length <= mostCharacters) return this.text;
    const head = this.text.slice(0, mostCharacters + 1);
    const lastWordEnd = head.lastIndexOf('-');
    const cut = lastWordEnd > 0 ? head.slice(0, lastWordEnd) : head.slice(0, mostCharacters);
    return cut.replace(/-+$/, '');
  }
}
