import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { pathExists } from '@t-flow/testing/project/temp-project';
import { Then } from 'quickpickle';
import { expect } from 'vitest';
import { z } from 'zod';

// The plugin of Claude Code, which is this repository itself. It is read here, and never started.

const PLUGIN = join(import.meta.dirname, '..', '..', '..', '..', '..');

const fileOf = (...path: string[]) => readFile(join(PLUGIN, ...path), 'utf8');

/** The skill that a scenario found last. */
class Skill {
  name = '';
}

Then('the only skill of the plugin is {string}', async (world: TFlowWorld, name: string) => {
  expect(await readdir(join(PLUGIN, 'skills'))).toEqual([name]);
  world.its(Skill).name = name;
});

/** It is allowed the command that does it, and that command is there. */
Then('that skill has Claude Code start T-Flow', async (world: TFlowWorld) => {
  const skill = await fileOf('skills', world.its(Skill).name, 'SKILL.md');
  const allowed = skill.split('\n').find((line) => line.startsWith('allowed-tools: '));
  expect(allowed).toMatch(/Bash\(node \$\{CLAUDE_PLUGIN_ROOT\}\/bin\/t-flow start\)/);
  await access(join(PLUGIN, 'bin', 't-flow'));
});

/** Neither in the folder where Claude Code looks for them nor by a name in its manifest. */
Then('the plugin has no agents', async () => {
  expect(await pathExists(join(PLUGIN, 'agents'))).toBe(false);
  expect(JSON.parse(await fileOf('.claude-plugin', 'plugin.json'))).not.toHaveProperty('agents');
});

const Marketplace = z.object({ plugins: z.array(z.looseObject({ name: z.string() })) });

Then('neither "plugin.json" nor "marketplace.json" names a version of the plugin', async () => {
  const plugin: unknown = JSON.parse(await fileOf('.claude-plugin', 'plugin.json'));
  const { plugins } = Marketplace.parse(
    JSON.parse(await fileOf('.claude-plugin', 'marketplace.json')),
  );
  expect(plugin).toMatchObject({ name: 't-flow' });
  expect(plugin).not.toHaveProperty('version');
  expect(plugins.map(({ name }) => name)).toEqual(['t-flow']);
  for (const listed of plugins) expect(listed).not.toHaveProperty('version');
});
