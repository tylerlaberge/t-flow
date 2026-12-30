import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/** The sample files a test attaches: a screenshot, a recording, a log, a query. */
export class SampleFiles {
  readonly screenshot = this.path('degraded-badge-sketch.png');
  readonly recording = this.path('dlq-replay-selected.webm');
  readonly log = this.path('vitest-dlq.log');
  readonly query = this.path('failure-streak-query.sql');

  path(name: string): string {
    return fileURLToPath(new URL(`../../fixtures/files/${name}`, import.meta.url));
  }

  bytes(path: string): Promise<Buffer> {
    return readFile(path);
  }
}
