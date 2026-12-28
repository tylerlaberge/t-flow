import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { PluginRoot } from '../../../src/agents/claude/plugin-root.js';

/**
 * Claude Code tells one version of an installed plugin from the next by the `version` its
 * manifest names, and by the commit when it names none. A version written in a manifest keeps
 * everyone who installed T-Flow on the copy they have, whatever is merged, until somebody changes
 * the text: `claude plugin update` answers that they are at the latest version.
 */
describe('The version of T-Flow as a Claude Code plugin', () => {
  const root = new PluginRoot(import.meta.dirname).find() ?? '';
  const manifest = (file: string): unknown =>
    JSON.parse(readFileSync(join(root, '.claude-plugin', file), 'utf8'));

  test('is named by neither manifest, so every commit reaches those who installed it', () => {
    expect(manifest('plugin.json')).not.toHaveProperty('version');
    expect(manifest('marketplace.json')).toMatchObject({
      plugins: [expect.not.objectContaining({ version: expect.anything() })],
    });
  });
});
