import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { Attachment } from '../../api/types.js';
import { SampleFiles } from '../../project/sample-files.js';
import { AttachedFiles } from '../attached-files.js';
import type { TFlowWorld } from '../t-flow-world.js';

// The files of a piece of work: those of its agent's worktree, and those that are attached. A file of the
// human's is one of `fixtures/files`, by its name.

const samples = new SampleFiles();

async function agentAttaches(world: TFlowWorld, path: string, caption?: string): Promise<void> {
  const { agents } = await world.tFlow();
  world.its(AttachedFiles).add(await agents.of(world.work).attaches(path, caption));
}

Given(
  'its agent wrote/writes {string} into the file {string} of its worktree',
  async (world: TFlowWorld, text: string, path: string) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).writes(path, text);
  },
);

/** The bytes of a real recording, of 6,000 bytes. */
Given(
  'its agent made the recording {string} in its worktree',
  async (world: TFlowWorld, path: string) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).writes(path, await samples.bytes(samples.recording));
  },
);

Given('its agent attached/attaches the file {string}', (world: TFlowWorld, path: string) =>
  agentAttaches(world, path),
);

Given(
  'its agent attached/attaches the file {string}, with the caption {string}',
  (world: TFlowWorld, path: string, caption: string) => agentAttaches(world, path, caption),
);

Given('the human attached/attaches the file {string}', async (world: TFlowWorld, name: string) => {
  const { api } = await world.tFlow();
  world.its(AttachedFiles).add(await api.attach(world.work.id, samples.path(name)));
});

Given(
  'work {string} that was added with the file {string}',
  async (world: TFlowWorld, description: string, name: string) => {
    const { api } = await world.tFlow();
    const { id } = await api.upload(samples.path(name));
    const work = await api.addWork({ description, attachments: [id] });
    expect(work).toMatchObject({ title: description, attachments: 1 });
    const files: Attachment[] = await api.attachments(work.id);
    for (const file of files) world.its(AttachedFiles).add(file);
    world.work.add(work);
  },
);
