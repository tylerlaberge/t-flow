import type { Attachment } from '@t-flow/testing/api/types';
import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// Attaching a file, where it may be refused, and what the work has after it.

When('the human attaches a file to work that does not exist', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.attach('no-such-work', new SampleFiles().log));
});

When('its agent tries to attach the file {string}', async (world: TFlowWorld, path: string) => {
  const { agents } = await world.tFlow();
  await world.request.send(agents.of(world.work).attaches(path));
});

When(
  'its agent tries to attach the README of the repository that its worktree is of',
  async (world: TFlowWorld) => {
    const { agents } = await world.tFlow();
    await world.request.send(agents.of(world.work).attaches('../../switchyard/README.md'));
  },
);

/** What a file says in the columns that a table has. A cell is empty where it says nothing. */
function asIn(table: DataTable, file: Attachment): Record<string, string> {
  const told: Record<string, string> = {
    name: file.name,
    kind: file.mediaType,
    bytes: `${file.size}`,
    'added by': file.by === 'you' ? 'the human' : 'the agent',
    stage: file.stage ?? '',
    cycle: `${file.cycle}`,
    caption: file.caption ?? '',
  };
  const [columns = []] = table.raw();
  return Object.fromEntries(columns.map((column) => [column, told[column] ?? 'no such column']));
}

/** All of them, the oldest first. The work itself says how many there are. */
Then('the files of the work are:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  const files = await api.attachments(world.work.id);
  expect(files.map((file) => asIn(table, file))).toEqual(table.hashes());
  expect((await world.workNow()).attachments).toBe(files.length);
});

Then('the work has no files', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.attachments(world.work.id)).toEqual([]);
  expect((await world.workNow()).attachments).toBe(0);
});

Then('the answer to the human says the same of the file', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const [file] = await api.attachments(world.work.id);
  expect(file).toBeDefined();
  expect(world.its(AttachedFiles).called(file?.name ?? '')).toEqual(file);
});

Then('that handoff shows these files:', async (world: TFlowWorld, table: DataTable) => {
  const { handoff } = await world.workNow();
  expect(handoff?.attachments.map((file) => file.name)).toEqual(table.raw().flat());
});
