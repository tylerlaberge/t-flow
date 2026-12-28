/** A policy as its header writes it, from what each directive allows. */
function policy(directives: Record<string, string>): string {
  return Object.entries(directives)
    .map(([name, allowed]) => `${name} ${allowed}`.trim())
    .join('; ');
}

/**
 * What a page of the app may load: what this server serves, and the icons its styles hold as data.
 * No other site, and no script written into a page. What the app comes to need is added here.
 */
const POLICY_OF_THE_APP = policy({
  'default-src': "'self'",
  'img-src': "'self' data:",
  'object-src': "'none'",
  'base-uri': "'none'",
  'form-action': "'none'",
  'frame-ancestors': "'none'",
});

/**
 * What every answer tells the browser. No page may show it in a frame, where a page laid over it
 * could collect a click on Approve. The browser takes it for the kind of file it says it is, and
 * tells the sites it links to neither where the person came from nor that a link was drawn.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'content-security-policy': POLICY_OF_THE_APP,
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  // Not `no-referrer`: a browser may then send some of the app's own requests with no origin, which
  // the own-address guard refuses. Its own requests keep their referrer; another site gets none.
  'referrer-policy': 'same-origin',
  'x-dns-prefetch-control': 'off',
};

/**
 * What an attached file may do when it is opened by itself. An agent may have made it, so it is
 * never trusted as a page of the app: it runs no script, and shows only what it holds itself, since
 * even a picture loaded from elsewhere could carry something out.
 */
export const POLICY_OF_AN_ATTACHMENT = policy({
  sandbox: '',
  'default-src': "'none'",
  'style-src': "'unsafe-inline'",
  'img-src': 'data:',
  'frame-ancestors': "'none'",
});
