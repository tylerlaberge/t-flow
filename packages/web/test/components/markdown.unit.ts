import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { Markdown } from '../../src/components/markdown/markdown';

/** The markup of a text of one paragraph, without what is around the paragraph. */
function drawn(text: string): string | undefined {
  const html = renderToStaticMarkup(createElement(Markdown, { text }));
  return /<p>(.*)<\/p>/s.exec(html)?.[1];
}

describe('an image in markdown', () => {
  test('is a link that opens beside the app, with its alt text', () => {
    expect(drawn('![the trace](https://pictures.example/t.png)')).toBe(
      '<a href="https://pictures.example/t.png" target="_blank" rel="noreferrer">the trace</a>',
    );
  });

  test('is told by its address when it has no alt text', () => {
    expect(drawn('![](https://pictures.example/t.png)')).toBe(
      '<a href="https://pictures.example/t.png" target="_blank" rel="noreferrer">https://pictures.example/t.png</a>',
    );
  });

  test('is a link too when its address is of this server, or is given further down', () => {
    expect(drawn('![the trace](/api/attachments/a1)')).toContain('<a href="/api/attachments/a1"');
    expect(drawn('![the trace][t]\n\n[t]: https://pictures.example/t.png')).toContain(
      '<a href="https://pictures.example/t.png"',
    );
  });

  test('inside a link is that link’s text: a badge leads where the link does', () => {
    expect(drawn('[![build passing](https://badges.example/b.svg)](https://ci.example/1)')).toBe(
      '<a href="https://ci.example/1" target="_blank" rel="noreferrer">build passing</a>',
    );
  });

  test('is its alt text alone when its address is one that no link may have', () => {
    expect(drawn('![the trace](data:image/png;base64,AAAA)')).toBe('the trace');
    expect(drawn('![the trace](javascript:alert(1))')).toBe('the trace');
    expect(drawn('![](data:image/png;base64,AAAA)')).toBe('image');
  });
});

describe('a link in markdown', () => {
  test('opens beside the app, and tells the other site nothing', () => {
    expect(drawn('[the run](https://ci.example/1)')).toBe(
      '<a href="https://ci.example/1" target="_blank" rel="noreferrer">the run</a>',
    );
  });
});
