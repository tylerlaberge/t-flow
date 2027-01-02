import { expect, type Locator, type Page } from '@playwright/test';

// What says which flow a piece of work follows: on a row of the board, and in the head of its page.

/** How long the pointer waits for what lies over the flow to go. */
const A_MOMENT = { timeout: 5_000 };

/** Points at it as a person does, who is told only of what nothing else lies over. */
export async function saysWhenPointedAt(flow: Locator, words: string): Promise<void> {
  await expect(flow).toHaveAttribute('title', words);
  await flow.hover(A_MOMENT);
}

export async function press(flow: Locator): Promise<void> {
  await expect(flow).toBeVisible();
  await flow.click(A_MOMENT);
}

/** With the key held that opens a link in another tab: ⌘ on a Mac, Ctrl elsewhere. Answers that tab. */
export async function pressForAnotherTab(flow: Locator): Promise<Page> {
  await expect(flow).toBeVisible();
  const opened = flow.page().context().waitForEvent('page', A_MOMENT);
  await flow.click({ ...A_MOMENT, modifiers: ['ControlOrMeta'] });
  return opened;
}

/** With the middle button, which opens a link in another tab. Answers that tab. */
export async function pressInTheMiddle(flow: Locator): Promise<Page> {
  await expect(flow).toBeVisible();
  const opened = flow.page().context().waitForEvent('page', A_MOMENT);
  await flow.click({ ...A_MOMENT, button: 'middle' });
  return opened;
}

/** From one end of its name to the other, with the button held down and not let go. */
export async function dragOver(flow: Locator): Promise<void> {
  await flow.hover(A_MOMENT);
  const box = await flow.boundingBox();
  if (box === null) throw new Error('The flow is not drawn.');
  const { mouse } = flow.page();
  const middle = box.y + box.height / 2;
  await mouse.move(box.x + 2, middle);
  await mouse.down();
  await mouse.move(box.x + box.width - 2, middle, { steps: 5 });
}

/** All that a screen reader has of it, in its order: what the icon stands for, and then the name. */
export async function isReadAs(flow: Locator, icon: string, name: string): Promise<void> {
  await expect(flow).toBeVisible();
  expect(await flow.ariaSnapshot()).toBe(`- img "${icon}"\n- text: ${name}`);
}

/** That all of its name is to be seen, on as many lines as that takes. */
export async function isAllThere(flow: Locator): Promise<void> {
  await expect(flow).toBeVisible();
  expect(await flow.evaluate(cutOff)).toEqual([]);
}

/** That these of its words are, whatever becomes of the others. */
export async function areAllThere(named: Locator, words: string): Promise<void> {
  await expect(named).toBeVisible();
  await expect(named).toContainText(words);
  expect(await named.evaluate(cutOff, words)).toEqual([]);
}

/**
 * The lines of its words that are cut off at a side, by itself or by what it is in. Of all its words, or only of
 * those that are asked for. Runs in the page.
 */
function cutOff(flow: Element, words?: string): string[] {
  const lines: string[] = [];
  const texts = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    if (words !== undefined) {
      const from = texts.currentNode.textContent?.indexOf(words) ?? -1;
      if (from === -1) continue;
      range.setStart(texts.currentNode, from);
      range.setEnd(texts.currentNode, from + words.length);
    }
    for (const line of range.getClientRects()) {
      for (let at = texts.currentNode.parentElement; at; at = at.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(at);
        // What scrolls cuts nothing off: the human can go there.
        const cuts = [overflowX, overflowY].some((one) => one === 'hidden' || one === 'clip');
        if (!cuts) continue;
        const box = at.getBoundingClientRect();
        const isWide = line.left >= box.left - 1 && line.right <= box.right + 1;
        const isHigh = line.top >= box.top - 2 && line.bottom <= box.bottom + 2;
        if (isWide && isHigh) continue;
        lines.push(`${Math.round(line.left)} to ${Math.round(line.right)}, in ${at.className}`);
      }
    }
  }
  return lines;
}
