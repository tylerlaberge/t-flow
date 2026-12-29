import { readFile } from 'node:fs/promises';
import { type Download, expect } from '@playwright/test';
import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, Then, When } from 'quickpickle';

// The Attachments tab: the files of a piece of work, and the one of them that is shown large.

const attachmentsOf = async (world: TFlowWorld) => (await world.app()).work.attachments;

const samples = new SampleFiles();

/** The last file that the browser saved. */
class Downloaded {
  saved: Download | null = null;
}

// The list

/** In the order of the table. */
Then('these files are listed, and no other:', async (world: TFlowWorld, table: DataTable) => {
  const { files } = await attachmentsOf(world);
  const rows = table.rows();
  await expect(files).toHaveCount(rows.length);
  for (const [at, words] of rows.entries()) {
    for (const each of words) await expect(files.nth(at)).toContainText(each);
  }
});

const CHOICES = ['All', 'From the agent', 'From you'] as const;

function choiceCalled(name: string): (typeof CHOICES)[number] {
  const choice = CHOICES.find((one) => one === name);
  if (choice === undefined) throw new Error(`The list has no choice "${name}".`);
  return choice;
}

/** Each with how many files it has. */
Then('over the list are these choices:', async (world: TFlowWorld, table: DataTable) => {
  const { panel } = (await world.app()).work;
  const buttons = panel.getByRole('group', { name: 'Show' }).getByRole('button');
  const choices = buttons.filter({ hasText: /\d$/ });
  await expect(choices).toHaveText(table.raw().flat());
});

When('the human picks the choice {string}', async (world: TFlowWorld, choice: string) => {
  await (await attachmentsOf(world)).filter(choiceCalled(choice)).click();
});

Then('the choice {string} is the one that is picked', async (world: TFlowWorld, picked: string) => {
  const attachments = await attachmentsOf(world);
  for (const choice of CHOICES) {
    const pressed = String(choice === choiceCalled(picked));
    await expect(attachments.filter(choice)).toHaveAttribute('aria-pressed', pressed);
  }
});

When('the human adds the file {string} there', async (world: TFlowWorld, name: string) => {
  await (await attachmentsOf(world)).fileInput.setInputFiles(samples.path(name));
});

Then(
  'T-Flow has these files of the work, and no other:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api } = await world.tFlow();
    const files = async () =>
      (await api.attachments(world.work.id)).map(({ name, by }) => ({
        name,
        'added by': by === 'you' ? 'the human' : 'the agent',
      }));
    await expect.poll(files).toEqual(table.hashes());
  },
);

// The one that is shown large

Then('the file that is shown large is {string}', async (world: TFlowWorld, name: string) => {
  const { picked } = await attachmentsOf(world);
  await expect(picked).toHaveCount(1);
  await expect(picked).toContainText(name);
});

Then('it says each of these:', async (world: TFlowWorld, table: DataTable) => {
  const { picked } = await attachmentsOf(world);
  for (const [words = ''] of table.raw()) await expect(picked).toContainText(words);
});

Then(
  'it is a player of the recording, with buttons to play and to stop it',
  async (world: TFlowWorld) => {
    const { player } = await attachmentsOf(world);
    const { url } = world.its(AttachedFiles).called('dlq-replay-selected.webm');
    await expect(player).toHaveAttribute('src', url);
    await expect(player).toHaveAttribute('controls', '');
  },
);

Then('it is the picture {string}', async (world: TFlowWorld, name: string) => {
  const { image } = await attachmentsOf(world);
  await expect(image).toHaveAttribute('src', world.its(AttachedFiles).called(name).url);
  await expect(image).toHaveAccessibleName(name);
});

When('the human picks the file {string} from the list', async (world: TFlowWorld, name: string) => {
  await (await attachmentsOf(world)).file(name).getByRole('button').click();
});

When('the human downloads the file that is shown large', async (world: TFlowWorld) => {
  const { page } = await world.app();
  const downloading = page.waitForEvent('download');
  await (await attachmentsOf(world)).download.click();
  world.its(Downloaded).saved = await downloading;
});

Then(
  'the browser saves it as {string}, just as it was attached',
  async (world: TFlowWorld, name: string) => {
    const { saved } = world.its(Downloaded);
    if (saved === null) throw new Error('No step before this one downloads a file.');
    expect(saved.suggestedFilename()).toBe(name);
    const bytes = await readFile(await saved.path());
    expect(bytes.equals(await samples.bytes(samples.path(name)))).toBe(true);
  },
);
