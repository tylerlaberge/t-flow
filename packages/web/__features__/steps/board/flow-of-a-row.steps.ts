import { expect, type Page } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import {
  areAllThere,
  dragOver,
  isAllThere,
  isReadAs,
  press,
  pressForAnotherTab,
  pressInTheMiddle,
  saysWhenPointedAt,
} from '../flows/flow-of-work';
import { colorCalled } from './colors';

// The flow that a row of the board names, which its work follows or followed.

const boardOf = async (world: TFlowWorld) => (await world.app()).board;

/** There may be other rows. Of these, the name can be seen, and is all that the flow says in words. */
Then(
  'these rows are on the board, each with the name of its flow:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    for (const { section = '', title = '', flow: name = '' } of table.hashes()) {
      const { flow } = board.rowIn(section, title);
      await expect(flow).toBeVisible();
      await expect(flow).toHaveText(name);
    }
  },
);

Then(
  'the flow on each of these rows, when pointed at, says:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    for (const { title = '', says = '' } of table.hashes())
      await saysWhenPointedAt(board.row(title).flow, says);
  },
);

Then(
  'a screen reader reads the flow on each of these rows as:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    for (const { title = '', icon = '', name = '' } of table.hashes())
      await isReadAs(board.row(title).flow, icon, name);
  },
);

/** The colors of its words, of what these stand on, and of its icon. */
Then(
  'the flow has the same colors on each of these rows, and none of them is the cyan, the amber or the red of a turn:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    const looks: string[][] = [];
    for (const [title = ''] of table.raw()) {
      const { flow } = board.row(title);
      await expect(flow).toBeVisible();
      const { color, backgroundColor } = await flow.evaluate((mark) => {
        const style = getComputedStyle(mark);
        return { color: style.color, backgroundColor: style.backgroundColor };
      });
      const icon = await flow.getByRole('img').evaluate((mark) => getComputedStyle(mark).color);
      looks.push([color, backgroundColor, icon]);
    }
    const [first = []] = looks;
    expect(looks).toEqual(looks.map(() => first));
    const ofTurns = ['the cyan of the agents', 'the amber of the human'];
    for (const name of [...ofTurns, 'the red of what went wrong'])
      expect(first).not.toContain(colorCalled(name));
  },
);

Then(
  "no part of the flow's name is cut off on the row {string}",
  async (world: TFlowWorld, title: string) => {
    await isAllThere((await boardOf(world)).row(title).flow);
  },
);

When('the human presses the flow on the row {string}', async (world: TFlowWorld, title: string) => {
  await press((await boardOf(world)).row(title).flow);
});

/** The tab that a press on a flow opened. */
class OtherTab {
  page: Page | null = null;
}

When(
  'the human presses the flow on the row {string}, with ⌘ or Ctrl held',
  async (world: TFlowWorld, title: string) => {
    world.its(OtherTab).page = await pressForAnotherTab((await boardOf(world)).row(title).flow);
  },
);

When(
  'the human presses the flow on the row {string} with the middle button',
  async (world: TFlowWorld, title: string) => {
    world.its(OtherTab).page = await pressInTheMiddle((await boardOf(world)).row(title).flow);
  },
);

/** "The work" is the one that was spoken of last. */
Then(
  'the page of the work is open in another tab, and the board is still open in this one',
  async (world: TFlowWorld) => {
    const other = world.its(OtherTab).page;
    if (other === null) throw new Error('No step before this one opens another tab.');
    const { title } = await world.workNow();
    await expect(other.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect((await boardOf(world)).row(title).row).toBeVisible();
  },
);

When(
  'the human drags the pointer over the flow on the row {string}, and has not let go',
  async (world: TFlowWorld, title: string) => {
    await dragOver((await boardOf(world)).row(title).flow);
  },
);

Then('no words of the board are marked', async (world: TFlowWorld) => {
  const { page } = await world.app();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('');
});

// Beside what else is on the row

Then(
  'on the row {string} no part of {string} is cut off in the name of the repository, {string}',
  async (world: TFlowWorld, title: string, words: string, name: string) => {
    const { repository } = (await boardOf(world)).row(title);
    await expect(repository).toHaveText(name);
    await areAllThere(repository, words);
  },
);

/** Every mark is there, and each begins where the one before it ends, or after that. */
Then(
  'no two of the {int} marks on the timeline of each of these rows lie over one another:',
  async (world: TFlowWorld, count: number, table: DataTable) => {
    const board = await boardOf(world);
    for (const title of table.raw().flat()) {
      const { nodes } = board.row(title).timeline;
      await expect(nodes).toHaveCount(count);
      const sides = await nodes.evaluateAll((marks) =>
        marks.map((mark) => {
          const { left, right } = mark.getBoundingClientRect();
          return { left, right };
        }),
      );
      const lapped = sides.filter(({ left }, at) => left < (sides[at - 1]?.right ?? 0) - 0.5);
      expect(lapped).toEqual([]);
    }
  },
);

Then(
  'the timeline of the row {string} is under its title, its flow and its repository',
  async (world: TFlowWorld, title: string) => {
    const row = (await boardOf(world)).row(title);
    const timeline = await row.timeline.all.boundingBox();
    expect(timeline).not.toBeNull();
    for (const part of [row.title, row.flow, row.repository]) {
      await expect(part).toBeVisible();
      const box = await part.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(timeline?.y ?? 0);
    }
  },
);

// What is drawn again

/** The titles of the rows of which something was changed while the human looked on. */
class ChangedRows {
  titles: string[] = [];
}

When(
  'the clock of the row {string} goes on {int} times',
  async (world: TFlowWorld, title: string, times: number) => {
    const { row } = (await boardOf(world)).row(title);
    await expect(row).toBeVisible();
    world.its(ChangedRows).titles = await row.evaluate(changedUntilTheClockGoesOn, times);
  },
);

Then(
  'nothing of the row {string} was changed meanwhile',
  async (world: TFlowWorld, title: string) => {
    await expect((await boardOf(world)).row(title).row).toBeVisible();
    const { titles } = world.its(ChangedRows);
    expect(titles).not.toEqual([]);
    expect(titles).not.toContain(title);
  },
);

/** Looks at every row until the clock of this one has shown so many other times. Runs in the page. */
function changedUntilTheClockGoesOn(row: Element, times: number): Promise<string[]> {
  const timeOn = () => row.textContent?.match(/\d\d:\d\d/)?.[0];
  const changed = new Set<string>();
  const seen = new Set([timeOn()]);
  return new Promise((done) => {
    const observer = new MutationObserver((changes) => {
      for (const { target } of changes) {
        const at = target instanceof Element ? target : target.parentElement;
        const title = at?.closest('article')?.querySelector('h3')?.textContent;
        if (title) changed.add(title);
      }
      seen.add(timeOn());
      if (seen.size <= times) return;
      observer.disconnect();
      done([...changed]);
    });
    const all = { attributes: true, characterData: true, childList: true, subtree: true };
    observer.observe(document.body, all);
  });
}
