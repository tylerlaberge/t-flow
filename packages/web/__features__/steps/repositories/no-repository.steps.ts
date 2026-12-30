import { expect, type Page } from '@playwright/test';
import { Elsewhere } from '@t-flow/testing/features/elsewhere';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { Given, Then, When } from 'quickpickle';
import { OtherRepositories } from './other-repositories';

/** The app of a T-Flow that was started in a folder of no repository, and that knows of none. */
class EmptyBoard {
  private opened: { page: Page; app: TFlowApp } | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** By the address that the start prints. */
  async open(): Promise<void> {
    const { project } = await this.world.repository();
    const place = await project.folderOfNoRepository();
    const { server, api } = await this.world.its(Elsewhere).startIn(place);
    expect(await api.repositories()).toEqual([]);
    const page = await this.world.barePage();
    this.opened = { page, app: new TFlowApp(page, server) };
    await this.app.openWithKey();
  }

  get app(): TFlowApp {
    return this.there.app;
  }

  get main() {
    return this.there.page.getByRole('main');
  }

  private get there() {
    if (this.opened === null) throw new Error('No step before this one opens that board.');
    return this.opened;
  }
}

const its = (world: TFlowWorld) => world.its(EmptyBoard);

Given(
  'T-Flow was started in a folder of no repository, before any other, and the human has its board open',
  (world: TFlowWorld) => its(world).open(),
);

Given(
  'quietloop\\/ledger is in a folder that T-Flow was never told of',
  async (world: TFlowWorld) => {
    await world.its(OtherRepositories).make('ledger');
  },
);

Then('that board has the heading {string}', async (world: TFlowWorld, name: string) => {
  await expect(its(world).main.getByRole('heading', { name, exact: true })).toBeVisible();
});

Then('that board says {string}', async (world: TFlowWorld, words: string) => {
  await expect(its(world).main).toContainText(words);
});

Then(
  '{string} is off in its top bar, for the reason {string}',
  async (world: TFlowWorld, name: string, why: string) => {
    const button = its(world).app.topBarButton(name);
    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription(why);
  },
);

When('the human presses {string} on that board', async (world: TFlowWorld, name: string) => {
  await its(world).main.getByRole('button', { name, exact: true }).click();
});

Then(
  'the human is asked there for a folder, and {string} is filled in',
  async (world: TFlowWorld, folder: string) => {
    await expect(its(world).app.addRepository.folder).toHaveValue(folder);
  },
);

When(
  'the human adds the folder of quietloop\\/ledger on that board, and trusts it',
  async (world: TFlowWorld) => {
    const { app } = its(world);
    const { directory } = await world.its(OtherRepositories).of('ledger');
    await app.board.emptyAddRepository.click();
    await app.addRepository.open(directory);
    await expect(app.trustQuestion).toContainText('quietloop/ledger');
    await app.trustButton.click();
  },
);

Then('nothing is asked on that board any more', async (world: TFlowWorld) => {
  const { app } = its(world);
  await expect(app.trustQuestion).toBeHidden();
  await expect(app.addRepository.dialog).toBeHidden();
});

Then(
  'its Add work form has {string} for the repository',
  async (world: TFlowWorld, name: string) => {
    const { app } = its(world);
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText(name);
  },
);
