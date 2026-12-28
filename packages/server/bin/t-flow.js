#!/usr/bin/env node
// The `t-flow` command. The server is TypeScript, compiled to `dist`: this file only loads it, once
// there are threads enough for it.
import './threads.js';

await import('../dist/main.js');
