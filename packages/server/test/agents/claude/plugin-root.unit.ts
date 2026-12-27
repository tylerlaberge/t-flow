import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { PluginRoot } from '../../../src/agents/claude/plugin-root.js';

describe('T-Flow as a Claude Code plugin', () => {
  test('is the nearest folder above the server’s code that holds a plugin manifest', () => {
    const root = new PluginRoot(import.meta.dirname).find();

    expect(root).not.toBeNull();
    expect(existsSync(join(root ?? '', '.claude-plugin', 'plugin.json'))).toBe(true);
    expect(existsSync(join(root ?? '', 'skills', 'tdd', 'SKILL.md'))).toBe(true);
  });

  test('is nowhere when no folder above holds one: T-Flow installed without its repository', () => {
    expect(new PluginRoot(tmpdir()).find()).toBeNull();
  });
});
