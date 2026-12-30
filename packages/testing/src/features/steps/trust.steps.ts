import { type DocString, Given } from 'quickpickle';
import { FilesOfTheRepository } from '../files-of-the-repository.js';
import type { TFlowWorld } from '../t-flow-world.js';

// A repository that the human has yet to judge, and what it brings for that.

/** T-Flow asks about it once it is started there. Said before a step that needs the repository. */
Given('the human does not trust the repository yet', (world: TFlowWorld) => {
  world.startsWith({ trusts: false });
});

Given(
  'the repository has the file {string}:',
  async (world: TFlowWorld, file: string, text: DocString) => {
    await world.its(FilesOfTheRepository).write(file, `${text}\n`);
  },
);

/** It is all that the file says, with no line end after it. */
Given(
  'the repository has the file {string}, which says {string}',
  async (world: TFlowWorld, file: string, text: string) => {
    await world.its(FilesOfTheRepository).write(file, text);
  },
);
