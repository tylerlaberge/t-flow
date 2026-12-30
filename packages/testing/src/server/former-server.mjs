// A stand-in for the server of an earlier version of T-Flow, one that a developer left running when
// they updated: `former-server.mjs <the repository's folder>`. It answers the one question by which
// the `t-flow` command knows a server for the repository's own, and ends when it is told to.

import { createServer } from 'node:http';

const [directory] = process.argv.slice(2);

const server = createServer((request, response) => {
  const isAsked = new URL(request.url ?? '/', 'http://localhost').pathname === '/api/project';
  response.writeHead(isAsked ? 200 : 404, { 'content-type': 'application/json' });
  response.end(JSON.stringify(isAsked ? { directory, checks: [] } : {}));
});

server.listen(0, 'localhost', () => {
  process.stdout.write(`http://localhost:${server.address().port}\n`);
});
process.once('SIGTERM', () => process.exit(0));
