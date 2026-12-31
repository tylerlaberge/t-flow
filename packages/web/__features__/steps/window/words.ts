/** Some words of the page, and where they can be seen. */
interface Words {
  text: string;
  of: Element;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * The words that lie over other words, as pairs. What is laid over the page on purpose does not count: a
 * dialog, a menu, or the decision under which a handoff scrolls away. Runs in the page.
 */
export function wordsOverWords(): string[] {
  const all: Words[] = [];
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode;
    const of = node.parentElement;
    const text = node.textContent?.trim().replace(/\s+/g, ' ') ?? '';
    if (text === '' || !of) continue;
    if (!of.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) {
      let { left, top, right, bottom } = line;
      // What is around them may cut some off.
      for (let at: Element | null = of; at; at = at.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(at);
        if (overflowX === 'visible' && overflowY === 'visible') continue;
        const box = at.getBoundingClientRect();
        left = Math.max(left, box.left);
        top = Math.max(top, box.top);
        right = Math.min(right, box.right);
        bottom = Math.min(bottom, box.bottom);
      }
      if (right - left > 2 && bottom - top > 2) all.push({ text, of, left, top, right, bottom });
    }
  }

  const isLaidOver = (one: Element, common: Element) => {
    for (let at: Element | null = one; at && at !== common; at = at.parentElement)
      if (['absolute', 'fixed', 'sticky'].includes(getComputedStyle(at).position)) return true;
    return false;
  };
  const pairs = new Set<string>();
  for (const [index, one] of all.entries()) {
    for (const other of all.slice(index + 1)) {
      if (one.of === other.of) continue;
      if (Math.min(one.right, other.right) - Math.max(one.left, other.left) <= 2) continue;
      // The boxes of two lines may touch, where nothing that is drawn in them does.
      const least = Math.min(one.bottom - one.top, other.bottom - other.top) * 0.35;
      if (Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) <= least) continue;
      let common: Element | null = one.of;
      while (common && !common.contains(other.of)) common = common.parentElement;
      if (!common || isLaidOver(one.of, common) || isLaidOver(other.of, common)) continue;
      pairs.add(`"${one.text.slice(0, 40)}" and "${other.text.slice(0, 40)}"`);
    }
  }
  return [...pairs];
}

/**
 * The words of a part of the page that are beyond its left or its right side, whether one sees them there or
 * the part cuts them off. What stands in it may cut off its own. Runs in the page.
 */
export function wordsBeyond(part: Element): string[] {
  const { left, right } = part.getBoundingClientRect();
  const beyond: string[] = [];
  const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    const line = range.getBoundingClientRect();
    let from = line.left;
    let to = line.right;
    for (let at = texts.currentNode.parentElement; at && at !== part; at = at.parentElement) {
      if (getComputedStyle(at).overflowX === 'visible') continue;
      from = Math.max(from, at.getBoundingClientRect().left);
      to = Math.min(to, at.getBoundingClientRect().right);
    }
    if (to > from && (from < left - 1 || to > right + 1))
      beyond.push(`"${texts.currentNode.textContent?.trim().slice(0, 40)}"`);
  }
  return beyond;
}
