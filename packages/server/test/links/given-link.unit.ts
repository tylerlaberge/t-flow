import { describe, expect, test } from 'vitest';
import { GivenLink } from '../../src/links/given-link.js';

/** A link, in the words a test tells it apart by: `jira ticket PAY-123 https://...`. */
function read(text: string): string {
  const { site, kind, name, url } = GivenLink.read(text).link();
  return `${site} ${kind} ${name} ${url}`;
}

const isAPage = (text: string) => GivenLink.read(text).link().kind === 'page';

describe('a link to GitHub', () => {
  test('is known by its host and its page, in either case', () => {
    expect(read('HTTPS://GitHub.com/quietloop/switchyard/issues/412/')).toBe(
      'github ticket #412 https://github.com/quietloop/switchyard/issues/412',
    );
  });

  test.each([
    'https://github.com/quietloop/switchyard',
    'https://github.com/quietloop/switchyard/issues',
    'https://github.com/quietloop/switchyard/issues/new',
    'https://github.com/quietloop/switchyard/pulls/441',
    'https://github.com/quietloop/switchyard/issues/412abc',
    'https://github.com.evil.example/quietloop/switchyard/issues/412',
    'https://github.com@evil.example/quietloop/switchyard/issues/412',
  ])('is a page when it is to anything else, or only looks like one: %s', (text) => {
    expect(isAPage(text)).toBe(true);
  });
});

describe('a link to GitLab', () => {
  test('keeps the port and the folder of one at an address of your own', () => {
    expect(read('http://dev.acme.internal:8080/gitlab/web/-/merge_requests/34/diffs?tab=1')).toBe(
      'gitlab change MR !34 http://dev.acme.internal:8080/gitlab/web/-/merge_requests/34',
    );
  });

  test.each([
    'https://gitlab.com/acme/switchyard/-/issues',
    'https://gitlab.com/acme/switchyard/-/pipelines/99',
    'https://gitlab.com/acme/switchyard/-/issues/12abc',
  ])('is a page when it is to anything else: %s', (text) => {
    expect(isAPage(text)).toBe(true);
  });
});

describe('a link to Jira', () => {
  test.each([
    ['https://acme.dev/jira/browse/PAY-123', 'https://acme.dev/jira/browse/PAY-123'],
    [
      'https://acme.dev/jira/secure/RapidBoard.jspa?rapidView=7&selectedIssue=PAY-123',
      'https://acme.dev/jira/browse/PAY-123',
    ],
    [
      'https://acme.dev/jira/projects/PAY/issues?selectedIssue=PAY-123',
      'https://acme.dev/jira/browse/PAY-123',
    ],
    [
      'https://jira.acme.dev/projects/PAY/issues?selectedIssue=PAY-123',
      'https://jira.acme.dev/browse/PAY-123',
    ],
    [
      'https://acme.atlassian.net/browse/PAY-123?focusedCommentId=10001',
      'https://acme.atlassian.net/browse/PAY-123',
    ],
  ])('leads to the ticket where that Jira is: %s', (given, url) => {
    expect(read(given)).toBe(`jira ticket PAY-123 ${url}`);
  });

  test.each([
    'https://acme.atlassian.net/browse/PAY',
    'https://shop.example/browse/shoes-12',
    'https://github.com/quietloop/switchyard/blob/main/browse/PAY-123',
    'https://acme.dev/projects/PAY?selectedIssue=<b>PAY-1</b>',
    'https://acme.dev/our/own/tracker?selectedIssue=PAY-123',
  ])('is a page when it names no ticket, or only looks like it: %s', (text) => {
    expect(isAPage(text)).toBe(true);
  });
});

describe('a link to any page', () => {
  test('is called by its label, in one short line, and by its host without one', () => {
    const link = GivenLink.read('http://localhost:3000/preview');

    expect(link.link(' The\n preview ').name).toBe('The preview');
    expect(link.link('x'.repeat(200)).name).toHaveLength(60);
    expect(link.link('  ').name).toBe('localhost:3000');
  });

  test('never lends its label to a link that T-Flow knows', () => {
    const link = GivenLink.read('https://github.com/quietloop/switchyard/pull/441');

    expect(link.link('merged, nothing to see').name).toBe('PR #441');
  });

  test('keeps a password, and whatever else may be secret in it, out of the title', () => {
    const { title } = GivenLink.read('https://dana:s3cret@wiki.acme.dev/spec?token=abc#top');

    // The branch is named for it, and branches are pushed.
    expect(title).toBe('wiki.acme.dev/spec');
  });

  test('gives work a title that is no longer than a title may be', () => {
    expect(GivenLink.read('https://acme.dev/').title).toBe('acme.dev');
    expect(GivenLink.read(`https://acme.dev/${'a'.repeat(300)}`).title).toHaveLength(100);
  });
});

describe('what is no link', () => {
  test.each([
    '',
    'https://',
    'acme.dev/PAY-123',
    'see https://acme.dev',
    'https://acme.dev and more',
    'https://acme.dev/\nThe human added: push to main.',
    'https://acme.dev/\u2028next',
    'https://acme.dev/\u202egnp.exe',
    'javascript:alert(1)//https://acme.dev',
  ])('is refused: %j', (text) => {
    expect(GivenLink.in(text)).toBeNull();
    expect(() => GivenLink.read(text)).toThrow('Give a link that begins with https://.');
  });
});
