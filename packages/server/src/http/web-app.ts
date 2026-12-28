import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ErrorReplies } from './error-replies.js';

const PAGE = 'index.html';

const NOT_BUILT = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>T-Flow</title>
  </head>
  <body>
    <h1>T-Flow</h1>
    <p>The server is running, but the app is not built. Build it with <code>npm run build</code>, then start T-Flow again.</p>
  </body>
</html>
`;

const OF_THE_API = /^\/(api|puppet)(\/|\?|$)/;

/** A built file with its content's hash in its name never changes: a browser may keep it. */
const KEEP_FOR_GOOD = 'public, max-age=31536000, immutable';
/** The page names the files of the build it belongs to: a browser asks for it every time. */
const ASK_EVERY_TIME = 'no-cache';

/**
 * The app itself: the built files of the `@t-flow/web` package, served at `/`. Any address
 * that is no file and no API route gets the app's page, which routes by itself. Without a
 * build there is a page that says so, and the server runs all the same.
 */
export class WebApp {
  constructor(private readonly errors: ErrorReplies) {}

  /** True for an address that belongs to the API, and never to a page of the app. */
  static isOfTheApi(address: string): boolean {
    return OF_THE_API.test(address);
  }

  /** `checkKey` refuses who has no key: they are not told which addresses the API has. */
  register(app: FastifyInstance, checkKey: (request: FastifyRequest) => void): void {
    const built = this.builtFiles();
    if (built) {
      const hashed = join(built, 'assets') + sep;
      app.register(fastifyStatic, {
        root: built,
        index: PAGE,
        cacheControl: false,
        setHeaders: (reply, file) => {
          reply.header('cache-control', file.startsWith(hashed) ? KEEP_FOR_GOOD : ASK_EVERY_TIME);
        },
      });
    }
    app.setNotFoundHandler((request, reply) => {
      if (request.method !== 'GET' || WebApp.isOfTheApi(request.url)) {
        checkKey(request);
        const { status, body } = this.errors.notFound(request.url.split('?')[0] ?? request.url);
        return reply.status(status).send(body);
      }
      // The build may be remade while the server runs: the page is looked for each time.
      if (built && existsSync(join(built, PAGE))) return reply.sendFile(PAGE);
      return reply
        .header('cache-control', ASK_EVERY_TIME)
        .type('text/html; charset=utf-8')
        .send(NOT_BUILT);
    });
  }

  /** The folder of the built app, found through the package and not by a path of our own. */
  private builtFiles(): string | null {
    try {
      const manifest = createRequire(import.meta.url).resolve('@t-flow/web/package.json');
      const built = join(dirname(manifest), 'dist');
      return existsSync(join(built, PAGE)) ? built : null;
    } catch {
      return null;
    }
  }
}
