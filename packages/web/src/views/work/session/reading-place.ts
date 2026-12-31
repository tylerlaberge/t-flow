/**
 * Where the human is in something long that scrolls: the text at its top. When the text is broken into other
 * lines, since there is more or less room for them, the same number of pixels leads elsewhere.
 */
export class ReadingPlace {
  private constructor(
    private readonly pane: Element,
    private readonly text: Element,
    /** How much of the text is scrolled away over the top, from 0 to 1. */
    private readonly gone: number,
    /** How many pixels under the top it begins, when all of it is in view. */
    private readonly under: number,
  ) {}

  /** The place that a pane is scrolled to now. `null`: there is nothing in it. */
  static in(pane: Element): ReadingPlace | null {
    const edge = pane.getBoundingClientRect().top;
    const text = topmost(pane, edge);
    if (text === null) return null;
    const { top, height } = text.getBoundingClientRect();
    const isCut = top < edge && height > 0;
    return new ReadingPlace(
      pane,
      text,
      isCut ? (edge - top) / height : 0,
      isCut ? 0 : Math.max(0, top - edge),
    );
  }

  /** Scrolls the pane to this place again. It stays where it is when the text is there no more. */
  scrollTo(): void {
    if (!this.pane.contains(this.text)) return;
    const { top, height } = this.text.getBoundingClientRect();
    const edge = this.pane.getBoundingClientRect().top;
    this.pane.scrollTop += top + this.gone * height - this.under - edge;
  }
}

/** The smallest element that crosses this height, or else the first that begins under it. */
function topmost(within: Element, height: number): Element | null {
  const at = firstEndingBelow(within.children, height);
  if (at === null) return null;
  return at.getBoundingClientRect().top < height ? (topmost(at, height) ?? at) : at;
}

/** Of elements that stand under one another. A session may have thousands, and this runs at every scroll. */
function firstEndingBelow(all: HTMLCollection, height: number): Element | null {
  let from = 0;
  let to = all.length;
  while (from < to) {
    const middle = Math.floor((from + to) / 2);
    const ends = all[middle]?.getBoundingClientRect().bottom ?? 0;
    if (ends > height + 1) to = middle;
    else from = middle + 1;
  }
  return all[from] ?? null;
}
