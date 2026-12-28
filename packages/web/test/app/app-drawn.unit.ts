import type { Attachment } from '@t-flow/contract';
import { enableStaticRendering } from 'mobx-react-lite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { App } from '../../src/app/app';
import { AppStores } from '../../src/app/app-stores';
import { githubIssue } from '../fakes/flows';
import { FakeServices } from '../fakes/services';
import { workAt } from '../fakes/works';
import { World } from '../fakes/world';

enableStaticRendering(true);

/** The words of a page as a reader of its text gets them: tags gone, nothing put in their place. */
function wordsOf(html: string): string {
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" };
  return html
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#x27);/g, (_, name: string) => entities[name] ?? '')
    .replace(/\s+/g, ' ');
}

/** Opens the app at an address over a world, lets it load, and draws it once. */
async function open(
  address: string,
  world = new World(),
  prepare: (app: { stores: AppStores; services: FakeServices }) => void = () => {},
) {
  const services = new FakeServices(world.answers, address);
  const stores = new AppStores(services);
  stores.mount();
  await new Promise((resolve) => setTimeout(resolve, 0));
  prepare({ stores, services });
  await new Promise((resolve) => setTimeout(resolve, 0));
  const html = renderToString(createElement(App, { stores }));
  return { html, words: wordsOf(html), stores, services, world };
}

describe('the board, drawn', () => {
  test('counts each section in its heading, and names each row for its work', async () => {
    const { html, words } = await open('/');

    expect(words).toContain('Needs you 03');
    expect(words).toContain('In flight 02');
    expect(words).toContain('Done today 01');
    expect(html).toMatch(/<article class="tf-row is-you" aria-labelledby/);
    expect(html).toContain('aria-label="Waiting on you at a gate"');
    expect(html).toContain(
      'aria-label="GitHub issue flow: stage 1 of 5, Plan. Waiting on you: Approve the plan."',
    );
  });

  test('says what each row needs, in the words the human acts on', async () => {
    const { words } = await open('/');

    expect(words).toContain('Question · Implement');
    expect(words).toContain('#1 in queue');
    expect(words).toContain('Starts when an agent is free. 2 of 2 are running.');
    expect(words).toContain('Bash pnpm vitest run src/dlq');
    expect(words).toMatch(/\d\d:\d\d stopped/);
  });

  test('the frame says the meter, the pill, the repository and the link', async () => {
    const { html, words, services } = await open('/');

    expect(html).toContain('role="status" aria-label="Agents"');
    expect(words).toContain('2/2 +1 queued');
    expect(words).toContain('3 need you');
    expect(words).toContain('quietloop/switchyard');
    expect(words).toContain('LINKED localhost:4317');
    expect(words).toContain('5h 28% resets in 3h 00m');
    expect(words).toContain('week 40%');
    expect(words).toContain('T-FLOW 1000');
    expect(services.tab.title).toBe(
      '(3) Failed · Write the plan · Flaky delivery-worker test — T-Flow',
    );
    expect(services.tab.icon).toBe('/favicon-attn.svg');
  });

  test('with no work says how to begin, and draws the default flow', async () => {
    const world = new World();
    world.works.length = 0;

    const { html, words, services } = await open('/', world);

    expect(words).toContain('The line is clear.');
    expect(words).toContain('GitHub issue5 stages · 4 gates');
    expect(words).toContain('Flows live in .t-flow/flows.yaml');
    expect(html).toContain('aria-label="Checks at start-up"');
    expect(services.tab.title).toBe('T-Flow');
  });
});

describe('a piece of work at a gate, drawn', () => {
  test('heads the handoff with its gate, and says where each choice leads', async () => {
    const world = new World();
    const { html, words } = await open(`/work/${world.atGate.id}`, world);

    expect(words).toContain('Your turn');
    expect(words).toContain('Handoff · Plan · Approve the plan');
    expect(words).toContain('Agent handed off');
    expect(words).toContain('Approve starts TDD · Write the tests first.');
    expect(words).toContain('Request changes returns to Plan, as cycle 2.');
    expect(html).toContain('aria-label="The agent&#x27;s summary"');
    expect(html).toContain('<strong>600 requests a minute</strong>');
    expect(html).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>(<i[^>]*><\/i>)?Handoff/);
  });

  test('the rail folds the board beside it, and marks the work that is open', async () => {
    const world = new World();
    const { html, words } = await open(`/work/${world.atGate.id}`, world);

    expect(words).toContain('Needs you 03');
    expect(words).toContain('Answer a question');
    expect(html).toMatch(/class="tf-rail__item is-you is-open"[^>]*aria-current="page"/);
  });
});

describe('a piece of work the agent has, drawn', () => {
  test('opens on Details, with its facts and the agent’s todo list', async () => {
    const world = new World();
    const { html, words } = await open(`/work/${world.working.id}`, world);

    expect(words).toContain('Develop · Implement');
    expect(words).toContain('FlowGitHub issue 5 stages · 4 gates');
    expect(words).toContain('1.84M in · 96k out about $7.42');
    expect(words).toContain('Pull requestnone yet');
    expect(words).toContain('Attachments 2');
    expect(html).toContain('aria-label="The agent&#x27;s todo list: 1 of 3 done"');
    expect(html).toContain('aria-label="Todo 1/3: Cap a replay"');
  });

  test('draws every kind of line of its session', async () => {
    const world = new World();
    const { html, words } = await open(`/work/${world.working.id}`, world);

    expect(words).toContain('working · Implement');
    expect(words).toContain('Develop · Implement');
    expect(html).toContain('aria-label="What the agent was told: Develop · Implement"');
    expect(html).toContain('<strong>after authentication</strong>');
    expect(html).toContain('aria-label="Thought for 12s"');
    expect(html).toContain('aria-label="Bash pnpm lint"');
    expect(words).toContain('Bash pnpm lint exit 0');
    expect(words).not.toContain('Checked 212 files.');
    expect(words).toContain('You answered: Per key');
    expect(words).toContain('Paused by you');
    expect(words).toContain('Bash pnpm vitest run src/dlq running');
    expect(html).toContain('aria-label="Queued messages"');
    expect(words).toContain('goes in after this tool call');
    expect(html).toContain(
      'placeholder="Message the agent. It is working, so your message will queue."',
    );
  });

  test('says on the Handoff tab that nothing waits, and what the next gate is', async () => {
    const world = new World();
    const { words } = await open(`/work/${world.working.id}?tab=handoff`, world);

    expect(words).toContain('Nothing here is waiting on you. The agent is on Develop · Implement.');
    expect(words).toContain('Its next gate is Review · Approve the code.');
    expect(words).toContain('Last handoff · Plan · Write the plan');
    expect(words).toContain('You approved');
  });

  test('tells its history, each decision with the human’s note', async () => {
    const world = new World();
    const { html, words } = await open(`/work/${world.working.id}?tab=history`, world);

    expect(html).toContain('<section class="tf-lap" aria-label="Cycle 1">');
    expect(words).toContain('You approved: Approve the plan');
    expect(words).toContain('Good. Keep it per API key.');
    expect(words).toContain('You added the work');
  });
});

describe('a question from the agent, drawn', () => {
  test('is a card with its answers as buttons, and turns the composer into the place to answer', async () => {
    const world = new World();

    const { html, words } = await open(`/work/${world.asking.id}`, world);

    expect(html).toContain('role="group" aria-label="The agent asks"');
    expect(words).toContain('Or answer in your own words below.');
    expect(html).toContain('placeholder="Answer in your own words."');
    expect(words).toContain('asking you');
  });
});

describe('the Flows view, drawn', () => {
  test('sums up each flow and tables its steps', async () => {
    const { html, words, services } = await open('/flows');

    expect(words).toContain('5 stages · 8 steps · 4 gates · 4 on the board now');
    expect(words).toContain('3 stages · 4 steps · 2 gates · 1 on the board now');
    expect(words).toContain('Changes requested at any gate go back to Plan');
    expect(words).toContain('back to Plan');
    expect(words).toContain('cannot go back');
    expect(html).toContain('aria-label="GitHub issue flow: 5 stages."');
    expect(services.tab.title).toBe(
      '(3) Failed · Write the plan · Flaky delivery-worker test — T-Flow',
    );
  });
});

describe('the Add work form, drawn', () => {
  test('offers each flow with its shape, and says when the work would start', async () => {
    const { html, words } = await open('/', new World(), ({ stores }) => stores.addWork.open());

    expect(html).toContain('role="radiogroup" aria-label="Flow"');
    expect(html).toMatch(/role="radio" aria-checked="true"[^>]*>.*?GitHub issue/);
    expect(words).toContain(
      '2 of 2 agents are running. This starts as #2 in the queue, when one is free.',
    );
    expect(words).toContain('from main, in a worktree of its own');
  });
});

describe('what is true of the whole app, drawn', () => {
  test('a lost link says so, and how to bring the server back', async () => {
    const { html, words } = await open('/', new World(), ({ services }) => services.events.drop());

    expect(html).toContain('role="alert"');
    expect(words).toContain("Link lostCan't reach the T-Flow server at localhost:4317.");
    expect(words).toContain(
      'start it again with t-flow start: every agent picks up where it left off.',
    );
    expect(words).toContain('LINK LOST localhost:4317');
    expect(html).toMatch(/<button class="tf-btn tf-btn--chrome" type="button" disabled="">/);
  });

  test('restored work is told, each count in its own words', async () => {
    const world = new World();
    world.project.restored = { resumed: 1, waitingOnYou: 1, gatesOpen: 2 };

    const { words } = await open('/', world);

    expect(words).toContain('Nothing was lost.');
    expect(words).toContain('1 agent resumed from its last saved step.');
    expect(words).toContain('2 gates are still open.');
    expect(words).toContain('1 agent waits for you: it was in the middle of a command.');
  });

  test('nobody is told that nothing was lost, once a worktree is gone', async () => {
    const world = new World();
    world.project.restored = { resumed: 1, waitingOnYou: 0, gatesOpen: 0, lost: 2 };

    const { words } = await open('/', world);

    expect(words).not.toContain('Nothing was lost.');
    expect(words).toContain('2 agents cannot go on: their worktrees are gone.');
    expect(words).toContain('1 agent resumed from its last saved step.');
  });
});

describe('a step that is the human’s alone, drawn', () => {
  test('shows the flow’s guidance and one thing to do', async () => {
    const world = new World();
    const flow = structuredClone(githubIssue);
    const lastStep = flow.stages.at(-1)?.steps[0];
    if (lastStep) lastStep.guidance = 'You merge the pull request, then mark the work done.';
    const merge = workAt({
      title: 'Show the next retry time',
      flow,
      at: 'Merge',
      state: 'waiting',
    });
    world.works.push(merge);

    const { html, words } = await open(`/work/${merge.id}`, world);

    expect(words).toContain('Your step · Merge');
    expect(html).toContain('role="note" aria-label="From the flow"');
    expect(words).toContain('You merge the pull request, then mark the work done.');
    expect(words).toContain('Mark as done finishes the work.');
    expect(words).not.toContain('Request changes');
  });
});

describe('the files of a piece of work, drawn', () => {
  test('are counted by who added them, each saying who and at which stage', async () => {
    const world = new World();
    const sketch: Attachment = {
      id: 'a1',
      name: 'sketch.png',
      mediaType: 'image/png',
      size: 70,
      by: 'you',
      stage: null,
      cycle: 1,
      caption: null,
      url: '/files/a1',
    };
    const log: Attachment = {
      ...sketch,
      id: 'a2',
      name: 'vitest.log',
      mediaType: 'text/plain',
      by: 'agent',
      stage: 'Develop',
      caption: 'All passing.',
    };
    world.files.set(world.working.id, [sketch, log]);

    const { html, words } = await open(`/work/${world.working.id}?tab=attachments`, world);

    expect(words).toContain('All 2');
    expect(words).toContain('From the agent 1');
    expect(words).toContain('From you 1');
    expect(words).toContain('You when adding the work');
    expect(words).toContain('Agent Develop · cycle 1');
    expect(words).toContain('All passing.');
    expect(html).toContain('download="vitest.log"');
    expect(html).toContain('<ul class="tf-thumbs" aria-label="Files">');
  });
});
