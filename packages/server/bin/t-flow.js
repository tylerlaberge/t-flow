#!/usr/bin/env node
// The `t-flow` command. The server is TypeScript, compiled to `dist`: this file loads it.

import { stat } from 'node:fs/promises';

// Node reads files with four threads, unless told otherwise before it reads the first. A disk that does
// not answer, as a network drive that is gone, keeps the thread that asked it. One server reads in
// every repository, so a few such disks would leave it none. What T-Flow runs is not told of this.
const given = process.env.UV_THREADPOOL_SIZE;
process.env.UV_THREADPOOL_SIZE = given ?? '32';
await stat(import.meta.dirname);
if (given === undefined) delete process.env.UV_THREADPOOL_SIZE;

await import('../dist/main.js');
