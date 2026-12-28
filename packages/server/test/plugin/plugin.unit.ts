import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

/** The repository's root, which is the plugin's folder. */
const PLUGIN = join(import.meta.dirname, '..', '..', '..', '..');

describe('T-Flow as a Claude Code plugin', () => {
  test('gives Claude Code one skill, the one that starts T-Flow', () => {
    expect(readdirSync(join(PLUGIN, 'skills'))).toEqual(['flow-state']);
  });

  test('gives it no agent: whether work is reviewed, and by what, is for the developer’s flows to say', () => {
    expect(existsSync(join(PLUGIN, 'agents'))).toBe(false);
  });
});

/**
 * Claude Code tells one version of an installed plugin from the next by the `version` its
 * manifest names, and by the commit when it names none. A version written in a manifest keeps
 * everyone who installed T-Flow on the copy they have, whatever is merged, until somebody changes
 * the text: `claude plugin update` answers that they are at the latest version.
 */
describe('The version of T-Flow as a Claude Code plugin', () => {
  const manifest = (file: string): unknown =>
    JSON.parse(readFileSync(join(PLUGIN, '.claude-plugin', file), 'utf8'));

  test('is named by neither manifest, so every commit reaches those who installed it', () => {
    expect(manifest('plugin.json')).not.toHaveProperty('version');
    expect(manifest('marketplace.json')).toMatchObject({
      plugins: [expect.not.objectContaining({ version: expect.anything() })],
    });
  });
});
