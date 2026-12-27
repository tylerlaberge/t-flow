import { expect, test } from '../../testers/fixtures.js';

// The app can be driven from the keyboard, and it is built for a desktop window: drawn at 1440
// wide, sound at 1280, and still usable at about 1000.

test.describe('keys', () => {
  test('G then F goes to Flows, and G then B to the board', async ({ app }) => {
    await app.openBoard();

    await app.page.keyboard.press('g');
    await app.page.keyboard.press('f');
    await expect(app.flows.heading).toBeVisible();
    await app.page.keyboard.press('g');
    await app.page.keyboard.press('b');

    await expect(app.board.emptyHeading).toBeVisible();
  });

  test('J and K move along the rows of the board, and Enter opens the one in focus', async ({
    app,
    works,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await app.openBoard();
    await expect(app.board.row(second.title).row).toBeVisible();

    await app.page.keyboard.press('j');
    await expect(app.board.row(first.title).title).toBeFocused();
    await app.page.keyboard.press('j');
    await expect(app.board.row(second.title).title).toBeFocused();
    await app.page.keyboard.press('k');
    await app.page.keyboard.press('Enter');

    await expect(app.work.title).toHaveText(first.title);
  });

  test('1 to 4 pick the tabs of a piece of work', async ({ app, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);
    await expect(app.work.tab('Details')).toHaveAttribute('aria-selected', 'true');

    await app.page.keyboard.press('2');
    await expect(app.work.tab('Attachments')).toHaveAttribute('aria-selected', 'true');
    await app.page.keyboard.press('4');
    await expect(app.work.tab('History')).toHaveAttribute('aria-selected', 'true');
    await app.page.keyboard.press('1');

    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
  });

  test('a key typed into a box is only a letter', async ({ app, works }) => {
    const work = await works.addAt('Implement');
    await works.addAt('Approve the plan', { description: 'CSV export for the delivery log' });
    await app.openWork(work);

    await app.work.session.composer.pressSequentially('a note with g, f, n and 2 in it');

    await expect(app.work.session.composer).toHaveValue('a note with g, f, n and 2 in it');
    await expect(app.work.title).toHaveText(work.title);
    await expect(app.addWork.dialog).toBeHidden();
  });

  test('the tabs of a piece of work are a tab list: arrows move between them', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.tab('Details').focus();
    await app.page.keyboard.press('ArrowRight');

    await expect(app.work.tab('History')).toBeFocused();
    await expect(app.work.tab('History')).toHaveAttribute('aria-selected', 'true');
  });

  test('the question mark lists the keys', async ({ app }) => {
    await app.openBoard();

    await app.page.keyboard.press('?');

    await expect(app.keys).toContainText('Next thing waiting');
    await expect(app.keys).toContainText('Add work');
    await expect(app.keys).toContainText('Interrupt the agent');
    await app.page.keyboard.press('Escape');
    await expect(app.keys).toBeHidden();
  });

  test('a control reached with Tab shows that it has the focus', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await app.openBoard();

    await app.page.keyboard.press('Tab');

    const outline = await app.page.evaluate(
      () => getComputedStyle(document.activeElement ?? document.body).outlineStyle,
    );
    expect(outline).not.toBe('none');
  });
});

test.describe('at 1280 wide', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the board fits without scrolling sideways', async ({ app, works }) => {
    await works.add('Move signing secrets to envelope encryption', { flow: 'hardened-change' });
    await works.addAt('Review the tests');

    await app.openBoard();
    await expect(app.board.section('Needs you')).toBeVisible();

    expect(await app.scrollsSideways()).toBe(false);
  });

  test('a piece of work shows its session and its side pane side by side', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');

    await app.openWork(work);

    await expect(app.work.session.log).toBeInViewport();
    await expect(app.work.handoff.approve).toBeInViewport();
    expect(await app.scrollsSideways()).toBe(false);
  });
});

test.describe('at 1000 wide', () => {
  test.use({ viewport: { width: 1000, height: 800 } });

  test('the board still fits, each row’s timeline on a line of its own', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');

    await app.openBoard();

    const row = app.board.row(work.title);
    await expect(row.timeline.nodes).toHaveCount(8);
    await expect(row.open('Review')).toBeInViewport();
    expect(await app.scrollsSideways()).toBe(false);
  });

  test('a piece of work gives up its rail, and keeps the way back to the board', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');

    await app.openWork(work);

    await expect(app.work.rail).toBeHidden();
    await expect(app.viewLink('Board')).toBeVisible();
    await expect(app.attention).toBeVisible();
    await expect(app.work.handoff.approve).toBeInViewport();
    expect(await app.scrollsSideways()).toBe(false);
  });
});

test.describe('for someone who asks for less motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing on the board moves by itself', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    await expect(app.board.section('In flight')).toBeVisible();

    const moving = await app.page.evaluate(
      () =>
        document.getAnimations().filter((animation) => animation.playState === 'running').length,
    );

    expect(moving).toBe(0);
  });
});
