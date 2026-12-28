import type { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import type { TFlowServer } from '../../testers/server/t-flow-server.js';

// Every answer of the server tells the browser what may be done with it. No other site may put it
// in a frame and lay a page of its own over Approve, and a page may load only what the server
// itself serves. A file that an agent attached is trusted less still: opened by itself, it may
// load nothing at all.

/** How an address is asked for: with the key unless a test says otherwise. */
interface Asked {
  headers?: Record<string, string>;
  withKey?: boolean;
}

/** The headers of the answer to a GET of this address. */
async function headersOf(
  server: TFlowServer,
  path: string,
  { headers = {}, withKey = true }: Asked = {},
): Promise<Headers> {
  const { name, value } = server.cookie;
  const key: Record<string, string> = withKey ? { cookie: `${name}=${value}` } : {};
  const response = await fetch(new URL(path, server.url), { headers: { ...key, ...headers } });
  await response.body?.cancel();
  return response.headers;
}

/** What the answer's policy allows, by directive: `img-src` may load `'self' data:`. */
function policyOf(headers: Headers): Record<string, string> {
  const directives = (headers.get('content-security-policy') ?? '').split(';');
  return Object.fromEntries(
    directives.map((directive) => {
      const [name = '', ...allowed] = directive.trim().split(' ');
      return [name, allowed.join(' ')];
    }),
  );
}

/** The app's one script, by the address its page gives. */
async function builtScript(api: ApiClient): Promise<string> {
  const { body } = await api.page();
  const script = /src="(\/assets\/[^"]+\.js)"/.exec(body)?.[1];
  if (!script) throw new Error('The page names no built script.');
  return script;
}

const ANSWERS: ({ answer: string; path: string } & Asked)[] = [
  { answer: 'the page', path: '/' },
  { answer: 'the page at the address of a view', path: '/work/w1' },
  { answer: 'what the API says', path: '/api/project' },
  { answer: 'what the API refuses', path: '/api/work/no-such-work' },
  { answer: 'an address the API does not have', path: '/api/no-such-thing' },
  { answer: 'an address that cannot be read', path: '/%zz' },
  { answer: 'the stream of events', path: '/api/events' },
  {
    answer: 'the refusal of a caller without the key',
    path: '/api/project',
    withKey: false,
  },
  {
    answer: 'the refusal of another site’s request',
    path: '/api/project',
    headers: { origin: 'https://elsewhere.example' },
  },
];

test.describe('no other site may frame, and the browser may not guess or tell', () => {
  for (const { answer, path, ...asked } of ANSWERS) {
    test(answer, async ({ server }) => {
      const answered = await headersOf(server, path, asked);

      expect(Object.fromEntries(answered)).toMatchObject({
        'x-frame-options': 'DENY',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'same-origin',
        'x-dns-prefetch-control': 'off',
      });
      expect(policyOf(answered)).toMatchObject({
        'default-src': "'self'",
        'frame-ancestors': "'none'",
      });
    });
  }

  test('a built file of the app', async ({ server, api }) => {
    const answered = await headersOf(server, await builtScript(api));

    expect(answered.get('x-frame-options')).toBe('DENY');
    expect(answered.get('x-content-type-options')).toBe('nosniff');
    expect(policyOf(answered)).toMatchObject({ 'default-src': "'self'" });
  });
});

test('an address that cannot be read is refused as any bad input is', async ({ api }) => {
  await expect(api.get('/%zz')).rejects.toMatchObject({ status: 400, code: 'invalid_input' });
});

test.describe('the policy of the app', () => {
  test('allows what the server serves and icons kept as data, and nothing else', async ({
    server,
  }) => {
    const policy = policyOf(await headersOf(server, '/'));

    expect(policy).toEqual({
      'default-src': "'self'",
      'img-src': "'self' data:",
      'object-src': "'none'",
      'base-uri': "'none'",
      'form-action': "'none'",
      'frame-ancestors': "'none'",
    });
  });
});

test.describe('an attachment', () => {
  test('has a policy of its own: no script, and nothing loaded from anywhere', async ({
    server,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).writes('report.html', '<h1>Report</h1>');
    const report = await agents.of(work).attaches('report.html');

    const answered = await headersOf(server, report.url);

    expect(policyOf(answered)).toEqual({
      sandbox: '',
      'default-src': "'none'",
      'style-src': "'unsafe-inline'",
      'img-src': 'data:',
      'frame-ancestors': "'none'",
    });
    expect(answered.get('content-type')).toContain('text/html');
  });

  test('carries the headers of every other answer, whole or in part', async ({
    server,
    api,
    works,
    samples,
  }) => {
    const work = await works.addAt('Implement');
    const { url } = await api.attach(work.id, samples.recording);

    const ranges: Record<string, string>[] = [
      {},
      { range: 'bytes=0-9' },
      { range: 'bytes=999999-' },
    ];
    for (const headers of ranges) {
      const answered = await headersOf(server, url, { headers });

      expect(answered.get('x-frame-options')).toBe('DENY');
      expect(answered.get('x-content-type-options')).toBe('nosniff');
      expect(answered.get('referrer-policy')).toBe('same-origin');
      expect(policyOf(answered)).toMatchObject({ sandbox: '', 'frame-ancestors': "'none'" });
    }
  });
});
