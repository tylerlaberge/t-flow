import type { Page } from '@playwright/test';
import { expect, test } from '../../testers/fixtures.js';

// A page asks the server for several things as it opens, and they arrive in any order. Until one is there,
// what needs it is off, and nothing is said that is not known yet.

/** Holds back an answer of the server's until the test lets it go. */
async function holdBack(page: Page, path: string): Promise<{ letGo: () => void }> {
  let letGo: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    letGo = resolve;
  });
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      await held;
      await route.continue();
    },
  );
  return { letGo };
}

test.describe('while the project is still on its way', () => {
  test('Copy path is off, and copies the path once that is known', async ({
    app,
    page,
    project,
  }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const answer = await holdBack(page, '/api/project');
    await app.openFlows();
    await expect(app.flows.names).toHaveCount(3);

    await expect(app.flows.copyPath).toBeDisabled();

    answer.letGo();
    await app.flows.copyPath.click();
    await expect.poll(() => app.clipboard()).toBe(project.flowsPath);
  });
});

test.describe('while the repositories are still on their way', () => {
  test('work cannot be started: where it goes is not known. Then it goes to the one you opened', async ({
    app,
    api,
    page,
    ledger,
  }) => {
    const answer = await holdBack(page, '/api/repositories');
    await app.openBoardIn('ledger');
    await app.addWorkButton.click();
    await app.addWork.description.fill('Round half to even');

    await expect(app.addWork.start).toBeDisabled();

    answer.letGo();
    await app.addWork.start.click();
    await expect
      .poll(async () => (await api.listWork()).map((work) => work.repository))
      .toEqual([ledger.project.id]);
  });

  test('everything else that the page needs has been asked for: nothing waits for them', async ({
    app,
    page,
    ledger: _,
  }) => {
    const answer = await holdBack(page, '/api/repositories');
    const asked: string[] = [];
    page.on('request', (request) => {
      const { pathname, search } = new URL(request.url());
      if (pathname === '/api/project') asked.push(search);
    });

    await app.openBoardIn('ledger');

    await expect.poll(() => asked).toEqual(['?in=ledger']);
    answer.letGo();
    await expect(page.getByRole('banner')).toContainText('quietloop/ledger');
    // It is asked for once: what was read stays right when the repositories are known.
    expect(asked).toEqual(['?in=ledger']);
  });
});

test.describe('while the flows are still on their way', () => {
  test('nothing is said of how many there are, and no work can follow one', async ({
    app,
    page,
  }) => {
    const answer = await holdBack(page, '/api/flows');
    await app.openFlows();
    await expect(app.flows.file).toBeVisible();

    await expect(app.flows.file).not.toContainText('no flows');
    await app.addWorkButton.click();
    await app.addWork.description.fill('CSV export');
    await expect(app.addWork.start).toBeDisabled();

    answer.letGo();
    await expect(app.addWork.start).toBeEnabled();
    await expect(app.flows.file).toContainText('3 flows');
  });
});

test.describe('while the work is still on its way', () => {
  test('it is not said that all is clear', async ({ app, page, works }) => {
    await works.addAt('Approve the plan');
    const answer = await holdBack(page, '/api/work');
    await app.openBoard();
    await expect(app.addWorkButton).toBeVisible();

    await expect(page.getByRole('banner')).not.toContainText('All clear');

    answer.letGo();
    await expect(page.getByRole('banner')).toContainText('needs you');
  });
});
