import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Then, When } from 'quickpickle';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect } from 'vitest';
import { Markdown } from '../../../src/components/markdown/markdown';

// What the app makes of the markdown that an agent wrote, by itself and in no browser.

/** A text of one paragraph, as the page gets it. */
class DrawnMarkdown {
  private html: string | null = null;

  draw(text: string): void {
    this.html = renderToStaticMarkup(createElement(Markdown, { text }));
  }

  /** The markup of the paragraph, without what is around it. */
  get paragraph(): string {
    const [, inside] = /<p>(.*)<\/p>/s.exec(this.html ?? '') ?? [];
    if (inside === undefined) throw new Error(`There is no paragraph in: ${this.html}`);
    return inside;
  }
}

When('an agent writes the markdown {string}', (world: TFlowWorld, text: string) => {
  world.its(DrawnMarkdown).draw(text);
});

When('an agent writes this markdown:', (world: TFlowWorld, text: DocString) => {
  world.its(DrawnMarkdown).draw(`${text}`);
});

/** The other site is not told where the human comes from, and gets no hold of the app's own tab. */
Then(
  'the app draws only the link {string} to {string}, which opens in a tab of its own and tells that site nothing',
  (world: TFlowWorld, words: string, address: string) => {
    expect(world.its(DrawnMarkdown).paragraph).toBe(
      `<a href="${address}" target="_blank" rel="noreferrer">${words}</a>`,
    );
  },
);

Then('the app draws only the words {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(DrawnMarkdown).paragraph).toBe(words);
});
